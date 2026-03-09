package utils_test

import (
	"fmt"
	"math"
	"net/http"
	"testing"

	"voltlink-backend/database"
	"voltlink-backend/handlers"
	"voltlink-backend/models"
	"voltlink-backend/tests/helpers"
)

func TestParsePagination_Defaults(t *testing.T) {
	helpers.SetupTestDB(t)
	c, _ := helpers.NewGinTestContextWithQuery(http.MethodGet, "/list", nil) // no query params

	params := handlers.ParsePagination(c)

	if params.Page != 1 {
		t.Fatalf("expected page=1, got %d", params.Page)
	}
	if params.PageSize != 20 {
		t.Fatalf("expected page_size=20, got %d", params.PageSize)
	}
}

func TestParsePagination_ValidParams(t *testing.T) {
	helpers.SetupTestDB(t)
	c, _ := helpers.NewGinTestContextWithQuery(http.MethodGet, "/list", map[string]string{"page": "3", "page_size": "50"})

	params := handlers.ParsePagination(c)

	if params.Page != 3 {
		t.Fatalf("expected page=3, got %d", params.Page)
	}
	if params.PageSize != 50 {
		t.Fatalf("expected page_size=50, got %d", params.PageSize)
	}
}

func TestParsePagination_InvalidPageIgnored(t *testing.T) {
	helpers.SetupTestDB(t)
	c, _ := helpers.NewGinTestContextWithQuery(http.MethodGet, "/list", map[string]string{"page": "x", "page_size": "10"})

	params := handlers.ParsePagination(c)

	if params.Page != 1 {
		t.Fatalf("expected default page=1 for invalid page, got %d", params.Page)
	}
	if params.PageSize != 10 {
		t.Fatalf("expected page_size=10, got %d", params.PageSize)
	}
}

func TestParsePagination_InvalidPageSizeIgnored(t *testing.T) {
	helpers.SetupTestDB(t)
	c, _ := helpers.NewGinTestContextWithQuery(http.MethodGet, "/list", map[string]string{"page": "2", "page_size": "abc"})

	params := handlers.ParsePagination(c)

	if params.Page != 2 {
		t.Fatalf("expected page=2, got %d", params.Page)
	}
	if params.PageSize != 20 {
		t.Fatalf("expected default page_size=20 for invalid page_size, got %d", params.PageSize)
	}
}

func TestParsePagination_ZeroPageIgnored(t *testing.T) {
	helpers.SetupTestDB(t)
	c, _ := helpers.NewGinTestContextWithQuery(http.MethodGet, "/list", map[string]string{"page": "0", "page_size": "5"})

	params := handlers.ParsePagination(c)

	if params.Page != 1 {
		t.Fatalf("expected default page=1 for 0, got %d", params.Page)
	}
	if params.PageSize != 5 {
		t.Fatalf("expected page_size=5, got %d", params.PageSize)
	}
}

func TestParsePagination_MaxPageSizeClamped(t *testing.T) {
	helpers.SetupTestDB(t)
	c, _ := helpers.NewGinTestContextWithQuery(http.MethodGet, "/list", map[string]string{"page_size": "5000"})

	params := handlers.ParsePagination(c)

	if params.PageSize != 2000 {
		t.Fatalf("expected page_size clamped to 2000, got %d", params.PageSize)
	}
}

func TestPaginate_EmptyResult(t *testing.T) {
	helpers.SetupTestDB(t)
	query := database.DB.Model(&models.Booking{})
	params := handlers.PaginationParams{Page: 1, PageSize: 10}
	var dest []models.Booking

	resp, err := handlers.Paginate(query, params, &dest)

	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if resp.Pagination.Total != 0 {
		t.Fatalf("expected total=0, got %d", resp.Pagination.Total)
	}
	if resp.Pagination.TotalPages != 0 {
		t.Fatalf("expected total_pages=0, got %d", resp.Pagination.TotalPages)
	}
	if resp.Pagination.Page != 1 || resp.Pagination.PageSize != 10 {
		t.Fatalf("expected page=1 page_size=10, got %d %d", resp.Pagination.Page, resp.Pagination.PageSize)
	}
	if len(dest) != 0 {
		t.Fatalf("expected empty slice, got len %d", len(dest))
	}
}

func TestPaginate_TotalPages(t *testing.T) {
	helpers.SetupTestDB(t)
	user := models.User{Name: "p", Email: "p@pag.test", Role: "driver"}
	database.DB.Create(&user)
	fleet := models.Fleet{ID: "fp", FleetManagerID: user.ID, Name: "fp"}
	database.DB.Create(&fleet)
	vehicle := models.Vehicle{FleetID: "fp", LicensePlate: "LP", CurrentSoc: 50}
	database.DB.Create(&vehicle)
	database.DB.Create(&models.EVSE{ID: "evp", LocationID: "locp"})
	database.DB.Create(&models.Connector{ID: "cp0", EVSEID: "evp", ConnectorType: "CCS"})
	for i := 0; i < 25; i++ {
		b := models.Booking{
			ID: fmt.Sprintf("bp-%d", i), UserID: user.ID, VehicleID: vehicle.ID, ConnectorID: "cp0",
			Status: "pending",
		}
		database.DB.Create(&b)
	}

	query := database.DB.Model(&models.Booking{})
	params := handlers.PaginationParams{Page: 2, PageSize: 10}
	var dest []models.Booking

	resp, err := handlers.Paginate(query, params, &dest)

	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if resp.Pagination.Total != 25 {
		t.Fatalf("expected total=25, got %d", resp.Pagination.Total)
	}
	expectedPages := int(math.Ceil(25.0 / 10.0))
	if resp.Pagination.TotalPages != expectedPages {
		t.Fatalf("expected total_pages=%d, got %d", expectedPages, resp.Pagination.TotalPages)
	}
	if len(dest) != 10 {
		t.Fatalf("expected 10 records on page 2, got %d", len(dest))
	}
}
