package helpers

import (
	"net/http"
	"testing"

	"github.com/gin-gonic/gin"
	"voltlink-backend/database"
)

func TestNewGinTestContext(t *testing.T) {
	method := http.MethodPost
	path := "/api/v1/test"
	body := []byte(`{"foo":"bar"}`)

	c, w := NewGinTestContext(method, path, body)

	if c.Request == nil {
		t.Fatalf("expected non-nil request on context")
	}
	if got := c.Request.Method; got != method {
		t.Fatalf("expected method %q, got %q", method, got)
	}
	if got := c.Request.URL.Path; got != path {
		t.Fatalf("expected path %q, got %q", path, got)
	}
	if ct := c.Request.Header.Get("Content-Type"); ct != "application/json" {
		t.Fatalf("expected Content-Type application/json, got %q", ct)
	}
	if w == nil {
		t.Fatalf("expected non-nil ResponseRecorder")
	}
}

func TestNewGinTestContextWithQuery(t *testing.T) {
	method := http.MethodGet
	path := "/api/v1/query"
	query := map[string]string{
		"page":      "2",
		"page_size": "10",
	}

	c, _ := NewGinTestContextWithQuery(method, path, query)

	if c.Request == nil {
		t.Fatalf("expected non-nil request on context")
	}
	if got := c.Request.Method; got != method {
		t.Fatalf("expected method %q, got %q", method, got)
	}
	if got := c.Request.URL.Path; got != path {
		t.Fatalf("expected path %q, got %q", path, got)
	}
	values := c.Request.URL.Query()
	for k, v := range query {
		if got := values.Get(k); got != v {
			t.Fatalf("expected query %s=%q, got %q", k, v, got)
		}
	}
}

func TestNewGinTestContextWithParams(t *testing.T) {
	method := http.MethodGet
	path := "/api/v1/resource/123"
	params := gin.Params{{Key: "id", Value: "123"}}

	c, _ := NewGinTestContextWithParams(method, path, params, nil)

	if c.Request == nil {
		t.Fatalf("expected non-nil request on context")
	}
	if got := c.Request.Method; got != method {
		t.Fatalf("expected method %q, got %q", method, got)
	}
	if got := c.Request.URL.Path; got != path {
		t.Fatalf("expected path %q, got %q", path, got)
	}
	if c.Params == nil {
		t.Fatalf("expected non-nil params on context")
	}
	if got := c.Param("id"); got != "123" {
		t.Fatalf("expected param id=123, got %q", got)
	}
}

func TestNewGinTestContext_NoBody(t *testing.T) {
	method := http.MethodGet
	path := "/api/v1/test-nobody"

	c, w := NewGinTestContext(method, path, nil)

	if c.Request == nil {
		t.Fatalf("expected non-nil request on context")
	}
	if got := c.Request.Method; got != method {
		t.Fatalf("expected method %q, got %q", method, got)
	}
	if got := c.Request.URL.Path; got != path {
		t.Fatalf("expected path %q, got %q", path, got)
	}
	if w == nil {
		t.Fatalf("expected non-nil ResponseRecorder")
	}
}

func TestNewGinTestContextWithQuery_NilQuery(t *testing.T) {
	method := http.MethodGet
	path := "/api/v1/query-nil"

	c, _ := NewGinTestContextWithQuery(method, path, nil)

	if c.Request == nil {
		t.Fatalf("expected non-nil request on context")
	}
	if got := c.Request.Method; got != method {
		t.Fatalf("expected method %q, got %q", method, got)
	}
	if got := c.Request.URL.Path; got != path {
		t.Fatalf("expected path %q, got %q", path, got)
	}
	if raw := c.Request.URL.RawQuery; raw != "" {
		t.Fatalf("expected empty RawQuery when query is nil, got %q", raw)
	}
}

func TestNewGinTestContextWithParams_WithBody(t *testing.T) {
	method := http.MethodPost
	path := "/api/v1/resource/456"
	params := gin.Params{{Key: "id", Value: "456"}}
	body := []byte(`{"id":"456"}`)

	c, _ := NewGinTestContextWithParams(method, path, params, body)

	if c.Request == nil {
		t.Fatalf("expected non-nil request on context")
	}
	if got := c.Request.Method; got != method {
		t.Fatalf("expected method %q, got %q", method, got)
	}
	if got := c.Request.URL.Path; got != path {
		t.Fatalf("expected path %q, got %q", path, got)
	}
	if got := c.Param("id"); got != "456" {
		t.Fatalf("expected param id=456, got %q", got)
	}
}

func TestSetupTestDB_SetsGlobalDB(t *testing.T) {
	db := SetupTestDB(t)
	if db == nil {
		t.Fatal("expected non-nil DB from SetupTestDB")
	}
	if database.DB == nil {
		t.Fatal("expected global database.DB to be set")
	}
	if database.DB != db {
		t.Fatal("expected returned DB to be same instance as database.DB")
	}
}

