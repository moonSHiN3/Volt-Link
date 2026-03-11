package handlers_test

import (
	"encoding/json"
	"net/http"
	"strconv"
	"testing"

	"github.com/gin-gonic/gin"

	"voltlink-backend/database"
	"voltlink-backend/handlers"
	"voltlink-backend/models"
	"voltlink-backend/tests/helpers"
)

func TestGetUsers_WithPagination(t *testing.T) {
	helpers.SetupTestDB(t)

	database.DB.Create(&models.User{Name: "user1", Email: "user1@test.com", Role: "driver"})
	database.DB.Create(&models.User{Name: "user2", Email: "user2@test.com", Role: "admin"})

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users", map[string]string{"page": "1", "page_size": "20"})

	handlers.GetUsers(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var resp handlers.PaginatedResponse
	json.Unmarshal(w.Body.Bytes(), &resp)
	if resp.Pagination.Total != 2 {
		t.Fatalf("expected total 2, got %d", resp.Pagination.Total)
	}
}

func TestGetUsers_WithRoleFilter(t *testing.T) {
	helpers.SetupTestDB(t)

	database.DB.Create(&models.User{Name: "driver-filter", Email: "driver-filter@test.com", Role: "driver"})
	database.DB.Create(&models.User{Name: "admin-filter", Email: "admin-filter@test.com", Role: "admin"})

	c, w := helpers.NewGinTestContextWithQuery(http.MethodGet, "/api/v1/users", map[string]string{"role": "driver", "page": "1"})

	handlers.GetUsers(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var resp handlers.PaginatedResponse
	json.Unmarshal(w.Body.Bytes(), &resp)
	if resp.Pagination.Total != 1 {
		t.Fatalf("expected total 1 driver, got %d", resp.Pagination.Total)
	}
}

func TestGetUser_ById(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "test-user", Email: "test-user@test.com", Role: "driver"}
	database.DB.Create(&user)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/"+strconv.FormatInt(user.ID, 10), nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.GetUser(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var resp models.User
	json.Unmarshal(w.Body.Bytes(), &resp)
	if resp.Name != "test-user" {
		t.Fatalf("expected name 'test-user', got '%s'", resp.Name)
	}
}

func TestGetUser_BadID(t *testing.T) {
	helpers.SetupTestDB(t)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/invalid", nil)
	c.Params = gin.Params{{Key: "id", Value: "invalid"}}

	handlers.GetUser(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestGetUser_Missing(t *testing.T) {
	helpers.SetupTestDB(t)

	c, w := helpers.NewGinTestContext(http.MethodGet, "/api/v1/users/99999", nil)
	c.Params = gin.Params{{Key: "id", Value: "99999"}}

	handlers.GetUser(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestCreateUser_NewUser(t *testing.T) {
	helpers.SetupTestDB(t)

	body := []byte(`{"name": "New User", "email": "new-user@test.com", "role": "driver"}`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users", body)

	handlers.CreateUser(c)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d body=%s", w.Code, w.Body.String())
	}

	var resp models.User
	json.Unmarshal(w.Body.Bytes(), &resp)
	if resp.Name != "New User" {
		t.Fatalf("expected name 'New User', got '%s'", resp.Name)
	}
	if resp.ID == 0 {
		t.Fatal("expected auto-generated ID")
	}
}

func TestCreateUser_BadRequest(t *testing.T) {
	helpers.SetupTestDB(t)

	body := []byte(`{invalid json`)
	c, w := helpers.NewGinTestContext(http.MethodPost, "/api/v1/users", body)

	handlers.CreateUser(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateUser_WithData(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "old-name", Email: "old-email@test.com", Role: "driver"}
	database.DB.Create(&user)

	body := []byte(`{"name": "Updated Name", "email": "updated@test.com", "role": "driver"}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/users/"+strconv.FormatInt(user.ID, 10), body)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.UpdateUser(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateUser_InvalidID(t *testing.T) {
	helpers.SetupTestDB(t)

	body := []byte(`{"name": "Updated Name"}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/users/invalid", body)
	c.Params = gin.Params{{Key: "id", Value: "invalid"}}

	handlers.UpdateUser(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateUser_NotFound(t *testing.T) {
	helpers.SetupTestDB(t)

	body := []byte(`{"name": "Updated Name"}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/users/99999", body)
	c.Params = gin.Params{{Key: "id", Value: "99999"}}

	handlers.UpdateUser(c)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateUser_BadRequest(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "upd-bad", Email: "upd-bad@test.com", Role: "driver"}
	database.DB.Create(&user)

	body := []byte(`{invalid json`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/users/"+strconv.FormatInt(user.ID, 10), body)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.UpdateUser(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}

func TestUpdateUser_AllFields(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "full-upd", Email: "full-upd@test.com", Role: "driver", Phone: "1234567890", IsActive: true}
	database.DB.Create(&user)

	body := []byte(`{"name": "Full Updated", "email": "full-updated@test.com", "phone": "9876543210", "role": "admin", "is_active": false}`)
	c, w := helpers.NewGinTestContext(http.MethodPut, "/api/v1/users/"+strconv.FormatInt(user.ID, 10), body)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.UpdateUser(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var updated models.User
	database.DB.First(&updated, user.ID)
	if updated.Phone != "9876543210" {
		t.Fatalf("expected phone '9876543210', got '%s'", updated.Phone)
	}
	if updated.Role != "admin" {
		t.Fatalf("expected role 'admin', got '%s'", updated.Role)
	}
}

func TestDeleteUser_ById(t *testing.T) {
	helpers.SetupTestDB(t)

	user := models.User{Name: "to-delete", Email: "to-delete@test.com", Role: "driver"}
	database.DB.Create(&user)

	c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/users/"+strconv.FormatInt(user.ID, 10), nil)
	c.Params = gin.Params{{Key: "id", Value: strconv.FormatInt(user.ID, 10)}}

	handlers.DeleteUser(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", w.Code, w.Body.String())
	}

	var count int64
	database.DB.Model(&models.User{}).Where("id = ?", user.ID).Count(&count)
	if count != 0 {
		t.Fatalf("expected user to be deleted, but found %d", count)
	}
}

func TestDeleteUser_InvalidID(t *testing.T) {
	helpers.SetupTestDB(t)

	c, w := helpers.NewGinTestContext(http.MethodDelete, "/api/v1/users/invalid", nil)
	c.Params = gin.Params{{Key: "id", Value: "invalid"}}

	handlers.DeleteUser(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d body=%s", w.Code, w.Body.String())
	}
}
