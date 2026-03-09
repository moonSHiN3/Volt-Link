package helpers

import (
	"bytes"
	"io"
	"net/http"
	"net/http/httptest"

	"github.com/gin-gonic/gin"
)

// NewGinTestContext creates a Gin context and ResponseRecorder for handler tests.
// Method and path are used for the request; body is optional (nil for GET/empty body).
func NewGinTestContext(method, path string, body []byte) (*gin.Context, *httptest.ResponseRecorder) {
	gin.SetMode(gin.TestMode)
	w := httptest.NewRecorder()
	var bodyReader io.Reader
	if body != nil {
		bodyReader = bytes.NewBuffer(body)
	}
	req, _ := http.NewRequest(method, path, bodyReader)
	req.Header.Set("Content-Type", "application/json")
	c, _ := gin.CreateTestContext(w)
	c.Request = req
	return c, w
}

// NewGinTestContextWithQuery creates a Gin context with query parameters.
func NewGinTestContextWithQuery(method, path string, query map[string]string) (*gin.Context, *httptest.ResponseRecorder) {
	gin.SetMode(gin.TestMode)
	w := httptest.NewRecorder()
	req, _ := http.NewRequest(method, path, nil)
	if query != nil {
		q := req.URL.Query()
		for k, v := range query {
			q.Set(k, v)
		}
		req.URL.RawQuery = q.Encode()
	}
	c, _ := gin.CreateTestContext(w)
	c.Request = req
	return c, w
}

// NewGinTestContextWithParams creates a Gin context with path params (e.g. id).
func NewGinTestContextWithParams(method, path string, params gin.Params, body []byte) (*gin.Context, *httptest.ResponseRecorder) {
	c, w := NewGinTestContext(method, path, body)
	c.Params = params
	return c, w
}
