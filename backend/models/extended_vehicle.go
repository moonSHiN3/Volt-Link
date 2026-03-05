package models

type ExtendedVehicle struct {
	ID           string  `json:"id"`
	FleetID      string  `json:"fleet_id"`
	Type         string  `json:"type"`
	LicensePlate string  `json:"license_plate"`
	Make         string  `json:"make"`
	Model        string  `json:"model"`
	CapacityKwh  float64 `json:"battery_capacity_kwh"`
	Efficiency   float64 `json:"efficiency_km_per_kwh"`
	Battery      struct {
		Percentage  int    `json:"percentage"`
		Status      string `json:"status"`
		LastCharged string `json:"lastCharged"`
	} `json:"battery"`
	Range struct {
		Estimated int    `json:"estimated"`
		Unit      string `json:"unit"`
	} `json:"range"`
	Location struct {
		Zone        string `json:"zone"`
		Coordinates struct {
			Lat float64 `json:"lat"`
			Lng float64 `json:"lng"`
		} `json:"coordinates"`
	} `json:"location"`
	Driver *struct {
		ID   int64  `json:"id"`
		Name string `json:"name"`
	} `json:"driver,omitempty"`
	Status     string `json:"status"`
	LastUpdate string `json:"lastUpdate"`
}
