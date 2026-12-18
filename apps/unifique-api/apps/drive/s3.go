package drive

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"

	"os"
	"strings"
	"time"

	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
)

// Cota de armazenamento por conta (bucket próprio por conta):
//   - Contas @redeunifique.com.br: 10 GB (uso indeterminado).
//   - Demais contas: 5 GB.
const (
	QuotaBaseBytes int64 = 5 << 30  // 5 GB
	QuotaFullBytes int64 = 10 << 30 // 10 GB
)

const fullAccessDomain = "redeunifique.com.br"

// QuotaFor retorna a cota de armazenamento (em bytes) da conta, pelo e-mail.
func QuotaFor(email string) int64 {
	if strings.HasSuffix(strings.ToLower(strings.TrimSpace(email)), "@"+fullAccessDomain) {
		return QuotaFullBytes
	}
	return QuotaBaseBytes
}

var (
	s3Client *minio.Client
	s3Init   bool
	s3Err    error
)

// InitS3 conecta ao storage S3 a partir do ambiente (secret unifique-drive):
// S3_ENDPOINT, S3_ACCESS_KEY, S3_SECRET_KEY, S3_REGION, S3_USE_SSL.
func InitS3() {
	endpoint := os.Getenv("S3_ENDPOINT")
	accessKey := os.Getenv("S3_ACCESS_KEY")
	secretKey := os.Getenv("S3_SECRET_KEY")
	if endpoint == "" || accessKey == "" || secretKey == "" {
		s3Err = errors.New("S3 não configurado (defina S3_ENDPOINT/S3_ACCESS_KEY/S3_SECRET_KEY)")
		return
	}
	useSSL := os.Getenv("S3_USE_SSL") != "false"
	region := os.Getenv("S3_REGION")
	if region == "" {
		region = "us-east-1"
	}
	c, err := minio.New(endpoint, &minio.Options{
		Creds:  credentials.NewStaticV4(accessKey, secretKey, ""),
		Secure: useSSL,
		Region: region,
	})
	if err != nil {
		s3Err = err
		return
	}
	s3Client = c
	s3Init = true
}

func client() (*minio.Client, error) {
	if s3Err != nil {
		return nil, s3Err
	}
	if !s3Init || s3Client == nil {
		return nil, errors.New("S3 não inicializado")
	}
	return s3Client, nil
}

// bucketFor deriva de forma determinística o bucket da conta a partir do e-mail.
// Nomes de bucket S3: minúsculas, sem underscore; usamos um hash estável.
func bucketFor(email string) string {
	h := sha256.Sum256([]byte(strings.ToLower(strings.TrimSpace(email))))
	return "uwdrive-" + hex.EncodeToString(h[:])[:24]
}

// EnsureBucket garante que o bucket da conta existe (provisiona sob demanda).
func EnsureBucket(ctx context.Context, email string) (string, error) {
	c, err := client()
	if err != nil {
		return "", err
	}
	bucket := bucketFor(email)
	ok, err := c.BucketExists(ctx, bucket)
	if err != nil {
		return "", err
	}
	if !ok {
		region := os.Getenv("S3_REGION")
		if region == "" {
			region = "us-east-1"
		}
		if err := c.MakeBucket(ctx, bucket, minio.MakeBucketOptions{Region: region}); err != nil {
			return "", err
		}
	}
	return bucket, nil
}

// FileInfo descreve um arquivo do Drive para a API.
type FileInfo struct {
	Key          string    `json:"key"`
	Name         string    `json:"name"`
	Size         int64     `json:"size"`
	LastModified time.Time `json:"lastModified"`
}

// ListFiles lista os arquivos do bucket da conta.
func ListFiles(ctx context.Context, email string) ([]FileInfo, error) {
	c, err := client()
	if err != nil {
		return nil, err
	}
	bucket, err := EnsureBucket(ctx, email)
	if err != nil {
		return nil, err
	}
	out := []FileInfo{}
	for obj := range c.ListObjects(ctx, bucket, minio.ListObjectsOptions{Recursive: true}) {
		if obj.Err != nil {
			return nil, obj.Err
		}
		if strings.HasSuffix(obj.Key, "/") { // "pastas" (prefixos) não são arquivos
			continue
		}
		name := obj.Key
		if i := strings.LastIndex(name, "/"); i >= 0 {
			name = name[i+1:]
		}
		out = append(out, FileInfo{Key: obj.Key, Name: name, Size: obj.Size, LastModified: obj.LastModified})
	}
	return out, nil
}

// Download retorna o conteúdo de um arquivo (stream) + metadados.
func Download(ctx context.Context, email, key string) (*minio.Object, string, int64, error) {
	c, err := client()
	if err != nil {
		return nil, "", 0, err
	}
	bucket, err := EnsureBucket(ctx, email)
	if err != nil {
		return nil, "", 0, err
	}
	obj, err := c.GetObject(ctx, bucket, key, minio.GetObjectOptions{})
	if err != nil {
		return nil, "", 0, err
	}
	st, err := obj.Stat()
	if err != nil {
		_ = obj.Close()
		return nil, "", 0, err
	}
	return obj, st.ContentType, st.Size, nil
}

// Delete remove um arquivo do bucket da conta.
func Delete(ctx context.Context, email, key string) error {
	c, err := client()
	if err != nil {
		return err
	}
	bucket, err := EnsureBucket(ctx, email)
	if err != nil {
		return err
	}
	return c.RemoveObject(ctx, bucket, key, minio.RemoveObjectOptions{})
}
