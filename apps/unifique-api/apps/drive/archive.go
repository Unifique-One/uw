package drive

import (
	"archive/zip"
	"github.com/jackc/pgx/v5"
	"io"
	"net/http"
	"sort"
	"strings"
)

// Stream the archive without buffering the selected files in RAM or on disk.
func archive(w http.ResponseWriter, r *http.Request, tx pgx.Tx, email string) error {
	ctx := r.Context()
	ids := strings.Split(r.URL.Query().Get("ids"), ",")
	if len(ids) > 200 {
		return invalid
	}
	c, err := load(ctx, tx, email, false)
	if err != nil {
		return err
	}
	incoming, err := shared(ctx, tx, email)
	if err != nil {
		return err
	}
	for k, v := range incoming {
		c[k] = v
	}
	if err = tx.Commit(ctx); err != nil {
		return err
	}
	roots := catalog{}
	aliases := catalog{}
	for _, id := range ids {
		if id == "" || !c.active(id) {
			return invalid
		}
		f := c[id]
		if roots[id] != nil {
			continue
		}
		roots[id] = f
		aliases[id] = &item{Key: id, Name: aliases.available("", f.Name)}
	}
	paths := map[string]*item{}
	for id, f := range c {
		if !c.active(id) {
			continue
		}
		name := ""
		for k := id; k != ""; k = c[k].Parent {
			if aliases[k] != nil {
				paths[aliases[k].Name+name] = f
				break
			}
			name = "/" + c[k].Name + name
			if len(name) > 8192 {
				return invalid
			}
		}
	}
	names := make([]string, 0, len(paths))
	for n := range paths {
		names = append(names, n)
	}
	sort.Strings(names)
	w.Header().Set("Content-Type", "application/zip")
	w.Header().Set("Content-Disposition", "attachment; filename=UW-Drive.zip")
	zw := zip.NewWriter(w)
	for _, n := range names {
		f := paths[n]
		if f.Folder {
			n += "/"
		}
		dst, e := zw.CreateHeader(&zip.FileHeader{Name: n, Method: zip.Store, Modified: f.LastModified})
		if e != nil {
			panic(http.ErrAbortHandler)
		}
		if f.Folder {
			continue
		}
		owner := email
		if f.Owner != "" {
			owner = f.Owner
		}
		obj, _, _, e := Download(ctx, owner, f.Versions[0].Object)
		if e != nil {
			panic(http.ErrAbortHandler)
		}
		_, e = io.Copy(dst, obj)
		_ = obj.Close()
		if e != nil {
			panic(http.ErrAbortHandler)
		}
	}
	if zw.Close() != nil {
		panic(http.ErrAbortHandler)
	}
	return nil
}
