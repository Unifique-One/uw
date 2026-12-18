package drive

import (
	"context"
	"testing"
	"time"
)

func TestImport(t *testing.T) {
	c := catalog{}
	objs := []FileInfo{{Key: "x/data", Name: "data", Size: 12}, {Key: "data", Name: "data", Size: 9}}
	c.importFiles(objs)
	c.importFiles(objs)
	if len(c) != 2 || c.used() != 21 || resolve(c, "x/data") == nil {
		t.Fatal("migration")
	}
	f := resolve(c, "data")
	f.push(revision{"new", 5, time.Now()})
	c.importFiles(objs)
	if len(c) != 2 || c.used() != 26 {
		t.Fatal("historical versions counted twice")
	}
	if err := c.change(context.Background(), nil, "", command{Action: "version", IDs: []string{f.Key}, Version: "data"}); err != nil || f.Size != 9 || c.used() != 26 {
		t.Fatal("restore")
	}
}
func TestTree(t *testing.T) {
	c := catalog{}
	a := c.add("a", "", true)
	b := c.add("b", a.Key, true)
	f := c.add("file", b.Key, false)
	if !c.inside(f.Key, a.Key) || c.inside(a.Key, b.Key) {
		t.Fatal("inheritance")
	}
	cmd := command{Action: "move", IDs: []string{a.Key}, Parent: b.Key}
	if c.change(context.Background(), nil, "", cmd) == nil {
		t.Fatal("cycle")
	}
	if c.destination(f.Key) || c.destination("unknown") {
		t.Fatal("bad destination")
	}
	a.Trash = true
	if c.active(f.Key) || c.destination(b.Key) {
		t.Fatal("trash escaped")
	}
	c.add("a", "", true)
	if err := c.change(context.Background(), nil, "", command{Action: "restore", IDs: []string{a.Key}}); err != nil || a.Name != "a (2)" || !c.active(f.Key) {
		t.Fatal("restore conflict")
	}
}
func TestNames(t *testing.T) {
	for _, name := range []string{"..", ".", "a/b", "x\\y", "x\n", ""} {
		if validName(name) {
			t.Fatal(name)
		}
	}
	c := catalog{}
	c.add("Resumo.PDF", "", false)
	if c.available("", "resumo.pdf") != "resumo (2).pdf" {
		t.Fatal("collision")
	}
	if previewTypes[".html"] != "" || previewTypes[".svg"] != "" {
		t.Fatal("active content")
	}
}
