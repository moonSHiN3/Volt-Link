package seed

import (
	"fmt"
	"log"
	"time"

	"gorm.io/gorm"

	"voltlink-backend/models"
)

func Run(db *gorm.DB) {
	fmt.Println("Checking database seeding...")

	var userCount int64
	db.Model(&models.User{}).Count(&userCount)
	if userCount == 0 {
		seedUsers(db)
	}

	var energySourceCount int64
	db.Model(&models.EnergySource{}).Count(&energySourceCount)
	if energySourceCount == 0 {
		seedEnergySources(db)
	}

	var fleetCount int64
	db.Model(&models.Fleet{}).Count(&fleetCount)
	if fleetCount == 0 {
		seedFleets(db)
	}

	var vehicleCount int64
	db.Model(&models.Vehicle{}).Count(&vehicleCount)
	if vehicleCount == 0 {
		seedVehicles(db)
	}

	var alertCount int64
	db.Model(&models.Alert{}).Count(&alertCount)
	if alertCount == 0 {
		seedAlerts(db)
	}

	var costCount int64
	db.Model(&models.CostDataPoint{}).Count(&costCount)
	if costCount == 0 {
		seedCostData(db)
	}

	var usageCount int64
	db.Model(&models.UsageDataPoint{}).Count(&usageCount)
	if usageCount == 0 {
		seedUsageData(db)
	}

	// For existing vehicles, we might want to update them with new fields if they are missing
	// but for now, we'll stick to basic seeding of new tables.

	seedGridLocations(db)
	seedGridTariffs(db)
	seedCPOLocations(db)
	seedCPOTariffs(db)
	seedEVSEs(db)
	seedConnectors(db)
	seedBookings(db)
	seedSessions(db)
	seedAIRecommendations(db)
	seedDriverComplianceLogs(db)
	seedEnergyCreditAccounts(db)
	seedCPOConsumption(db)

	var discomPowerGenerationCount int64
	db.Model(&models.DiscomPowerGeneration{}).Count(&discomPowerGenerationCount)
	if discomPowerGenerationCount == 0 {
		seedDiscomPowerGeneration(db)
	}

	var discomDemandForecastCount int64
	db.Model(&models.DiscomDemandForecast{}).Count(&discomDemandForecastCount)
	if discomDemandForecastCount == 0 {
		seedDiscomDemandForecast(db)
	}

	var discomHourlyLoadCount int64
	db.Model(&models.DiscomHourlyLoad{}).Count(&discomHourlyLoadCount)
	if discomHourlyLoadCount == 0 {
		seedDiscomHourlyLoad(db)
	}

	fmt.Println("Database check/seeding completed!")
}

func seedUsers(db *gorm.DB) {
	users := []models.User{
		{ID: 1, Name: "Rajesh Kumar", Email: "rajesh@voltlink.io", Role: "FLEET_MGR", IsActive: true},
		{ID: 2, Name: "Priya Sharma", Email: "priya@voltlink.io", Role: "CPO_MGR", IsActive: true},
		{ID: 3, Name: "Amit Patel", Email: "amit@voltlink.io", Role: "DISCOM_MGR", IsActive: true},
		{ID: 4, Name: "Suresh Reddy", Email: "suresh@voltlink.io", Role: "DRIVER", IsActive: true},
		{ID: 5, Name: "Deepa Nair", Email: "deepa@voltlink.io", Role: "DRIVER", IsActive: true},
		{ID: 6, Name: "Vikram Singh", Email: "vikram@voltlink.io", Role: "DRIVER", IsActive: true},
		{ID: 7, Name: "Anita Desai", Email: "anita@voltlink.io", Role: "DRIVER", IsActive: true},
		{ID: 8, Name: "Kiran Joshi", Email: "kiran@voltlink.io", Role: "DRIVER", IsActive: true},
		{ID: 9, Name: "Meera Gupta", Email: "meera@voltlink.io", Role: "CPO_MGR", IsActive: true},
		{ID: 10, Name: "Arjun Menon", Email: "arjun@voltlink.io", Role: "FLEET_MGR", IsActive: true},
	}
	if err := db.Create(&users).Error; err != nil {
		log.Printf("Error seeding users: %v", err)
	}
}

func seedEnergySources(db *gorm.DB) {
	sources := []models.EnergySource{
		{ID: "ES001", Name: "Solar", Category: "renewable", CarbonIntensity: 0.05, IsActive: true},
		{ID: "ES002", Name: "Wind", Category: "renewable", CarbonIntensity: 0.03, IsActive: true},
		{ID: "ES003", Name: "Grid (Coal)", Category: "fossil", CarbonIntensity: 0.95, IsActive: true},
		{ID: "ES004", Name: "Grid (Natural Gas)", Category: "fossil", CarbonIntensity: 0.55, IsActive: true},
		{ID: "ES005", Name: "Hydro", Category: "renewable", CarbonIntensity: 0.02, IsActive: true},
	}
	if err := db.Create(&sources).Error; err != nil {
		log.Printf("Error seeding energy sources: %v", err)
	}
}

func seedFleets(db *gorm.DB) {
	fleets := []models.Fleet{
		{ID: "FLEET001", FleetManagerID: 1, Name: "Bangalore Urban Fleet", Description: "Primary urban delivery fleet covering Bangalore metro area"},
		{ID: "FLEET002", FleetManagerID: 10, Name: "Chennai Express Fleet", Description: "Express delivery fleet for Chennai operations"},
	}
	if err := db.Create(&fleets).Error; err != nil {
		log.Printf("Error seeding fleets: %v", err)
	}
}

func seedVehicles(db *gorm.DB) {
	now := time.Now()
	driver1 := int64(4)
	driver2 := int64(5)
	driver3 := int64(6)
	driver4 := int64(7)

	vehicles := []models.Vehicle{
		{ID: "VH001", FleetID: "FLEET001", VehicleIdentifier: "VEH-B159", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 12, Status: "active", IsAvailable: true, Type: "standard", DriverID: &driver1, Latitude: 12.9716, Longitude: 77.5946, Zone: "Zone A-12", LastLocationUpdate: timePtr(now.Add(-2 * time.Hour))},
		{ID: "VH002", FleetID: "FLEET001", VehicleIdentifier: "VEH-D523", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 15, Status: "active", IsAvailable: true, Type: "compact", DriverID: &driver2, Latitude: 12.9352, Longitude: 77.6245, Zone: "Zone B-04", LastLocationUpdate: timePtr(now.Add(-4 * time.Hour))},
		{ID: "VH003", FleetID: "FLEET001", VehicleIdentifier: "VEH-C992", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 18, Status: "active", IsAvailable: true, Type: "standard", DriverID: &driver3, Latitude: 12.9100, Longitude: 77.6400, Zone: "Zone C-01", LastLocationUpdate: timePtr(now.Add(-1 * time.Hour))},
		{ID: "VH004", FleetID: "FLEET001", VehicleIdentifier: "VEH-F789", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 32, Status: "active", IsAvailable: true, Type: "compact", DriverID: &driver4, Latitude: 12.9000, Longitude: 77.6000, Zone: "Zone D-08", LastLocationUpdate: timePtr(now.Add(-3 * time.Hour))},
		{ID: "VH005", FleetID: "FLEET001", VehicleIdentifier: "VEH-G456", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 45, Status: "active", IsAvailable: true, Type: "long-range", DriverID: &driver3, Latitude: 12.9650, Longitude: 77.5950, Zone: "Zone G-09", LastLocationUpdate: timePtr(now.Add(-45 * time.Minute))},
		{ID: "VH006", FleetID: "FLEET001", VehicleIdentifier: "VEH-H234", BatteryCapacityKwh: 40.0, EfficiencyKmPerKwh: 7.12, CurrentSoc: 38, Status: "active", IsAvailable: true, Type: "standard", DriverID: &driver1, Latitude: 12.9500, Longitude: 77.6200, Zone: "Zone H-02", LastLocationUpdate: timePtr(now.Add(-6 * time.Hour))},
		{ID: "VH007", FleetID: "FLEET001", VehicleIdentifier: "VEH-J567", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 42, Status: "active", IsAvailable: true, Type: "compact", DriverID: &driver2, Latitude: 12.9800, Longitude: 77.6300, Zone: "Zone J-01", LastLocationUpdate: timePtr(now.Add(-5 * time.Hour))},
		{ID: "VH008", FleetID: "FLEET001", VehicleIdentifier: "VEH-K890", BatteryCapacityKwh: 40.0, EfficiencyKmPerKwh: 7.12, CurrentSoc: 48, Status: "active", IsAvailable: true, Type: "long-range", DriverID: &driver4, Latitude: 12.9400, Longitude: 77.6700, Zone: "Zone K-05", LastLocationUpdate: timePtr(now.Add(-8 * time.Hour))},
		{ID: "VH009", FleetID: "FLEET001", VehicleIdentifier: "VEH-A112", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 85, Status: "charging", IsAvailable: true, Type: "standard", DriverID: &driver1, Latitude: 12.9200, Longitude: 77.5800, Zone: "Zone A-03", LastLocationUpdate: timePtr(now.Add(-30 * time.Minute))},
		{ID: "VH010", FleetID: "FLEET001", VehicleIdentifier: "VEH-B334", BatteryCapacityKwh: 40.0, EfficiencyKmPerKwh: 7.12, CurrentSoc: 62, Status: "charging", IsAvailable: true, Type: "long-range", DriverID: &driver2, Latitude: 12.9900, Longitude: 77.6000, Zone: "Zone B-02", LastLocationUpdate: timePtr(now.Add(-20 * time.Minute))},
		{ID: "VH011", FleetID: "FLEET001", VehicleIdentifier: "VEH-C556", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 45, Status: "charging", IsAvailable: true, Type: "compact", DriverID: &driver3, Latitude: 12.9300, Longitude: 77.6100, Zone: "Zone C-10", LastLocationUpdate: timePtr(now.Add(-15 * time.Minute))},
		{ID: "VH012", FleetID: "FLEET001", VehicleIdentifier: "VEH-D778", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 78, Status: "active", IsAvailable: true, Type: "standard", DriverID: &driver4, Latitude: 12.9600, Longitude: 77.6500, Zone: "Zone D-12", LastLocationUpdate: timePtr(now.Add(-12 * time.Hour))},
		{ID: "VH013", FleetID: "FLEET001", VehicleIdentifier: "VEH-E991", BatteryCapacityKwh: 40.0, EfficiencyKmPerKwh: 7.12, CurrentSoc: 92, Status: "active", IsAvailable: true, Type: "long-range", DriverID: &driver1, Latitude: 12.9100, Longitude: 77.6200, Zone: "Zone E-04", LastLocationUpdate: timePtr(now.Add(-10 * time.Hour))},
		{ID: "VH014", FleetID: "FLEET001", VehicleIdentifier: "VEH-F223", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 67, Status: "active", IsAvailable: true, Type: "compact", DriverID: &driver3, Latitude: 12.9500, Longitude: 77.5700, Zone: "Zone F-08", LastLocationUpdate: timePtr(now.Add(-7 * time.Hour))},
		{ID: "VH015", FleetID: "FLEET001", VehicleIdentifier: "VEH-G445", BatteryCapacityKwh: 40.0, EfficiencyKmPerKwh: 7.12, CurrentSoc: 88, Status: "active", IsAvailable: true, Type: "standard", DriverID: &driver2, Latitude: 12.9700, Longitude: 77.6000, Zone: "Zone G-01", LastLocationUpdate: timePtr(now.Add(-9 * time.Hour))},
		{ID: "VH016", FleetID: "FLEET001", VehicleIdentifier: "VEH-H667", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 55, Status: "active", IsAvailable: true, Type: "compact", DriverID: &driver4, Latitude: 12.9400, Longitude: 77.5900, Zone: "Zone H-06", LastLocationUpdate: timePtr(now.Add(-4 * time.Hour))},
		{ID: "VH017", FleetID: "FLEET001", VehicleIdentifier: "VEH-J889", BatteryCapacityKwh: 40.0, EfficiencyKmPerKwh: 7.12, CurrentSoc: 73, Status: "active", IsAvailable: true, Type: "long-range", DriverID: &driver1, Latitude: 12.9800, Longitude: 77.6600, Zone: "Zone J-09", LastLocationUpdate: timePtr(now.Add(-3 * time.Hour))},
		{ID: "VH018", FleetID: "FLEET001", VehicleIdentifier: "VEH-K112", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 60, Status: "idle", IsAvailable: true, Type: "standard", DriverID: &driver3, Latitude: 12.9200, Longitude: 77.6400, Zone: "Zone K-02", LastLocationUpdate: timePtr(now.Add(-24 * time.Hour))},
		{ID: "VH019", FleetID: "FLEET001", VehicleIdentifier: "VEH-L334", BatteryCapacityKwh: 40.0, EfficiencyKmPerKwh: 7.12, CurrentSoc: 82, Status: "idle", IsAvailable: true, Type: "long-range", Latitude: 12.9000, Longitude: 77.6100, Zone: "Zone L-04", LastLocationUpdate: timePtr(now.Add(-36 * time.Hour))},
		{ID: "VH020", FleetID: "FLEET001", VehicleIdentifier: "VEH-M556", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 70, Status: "idle", IsAvailable: true, Type: "compact", Latitude: 12.9300, Longitude: 77.5600, Zone: "Zone M-01", LastLocationUpdate: timePtr(now.Add(-48 * time.Hour))},
		{ID: "VH021", FleetID: "FLEET001", VehicleIdentifier: "VEH-N778", BatteryCapacityKwh: 40.0, EfficiencyKmPerKwh: 7.12, CurrentSoc: 95, Status: "idle", IsAvailable: true, Type: "standard", DriverID: &driver2, Latitude: 12.9600, Longitude: 77.6300, Zone: "Zone N-08", LastLocationUpdate: timePtr(now.Add(-18 * time.Hour))},
		{ID: "VH022", FleetID: "FLEET001", VehicleIdentifier: "VEH-P991", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 50, Status: "maintenance", IsAvailable: false, Type: "compact", Latitude: 12.9400, Longitude: 77.6200, Zone: "Zone P-03", LastLocationUpdate: timePtr(now.Add(-72 * time.Hour))},
		{ID: "VH023", FleetID: "FLEET001", VehicleIdentifier: "VEH-Q223", BatteryCapacityKwh: 40.0, EfficiencyKmPerKwh: 7.12, CurrentSoc: 35, Status: "maintenance", IsAvailable: false, Type: "long-range", Latitude: 12.9900, Longitude: 77.6800, Zone: "Zone Q-12", LastLocationUpdate: timePtr(now.Add(-96 * time.Hour))},
		{ID: "VH024", FleetID: "FLEET001", VehicleIdentifier: "VEH-R445", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 40, Status: "maintenance", IsAvailable: false, Type: "standard", Latitude: 12.9200, Longitude: 77.6500, Zone: "Zone R-05", LastLocationUpdate: timePtr(now.Add(-120 * time.Hour))},
	}

	for _, v := range vehicles {
		// Try to find by ID, if exists, update it with coordinates/zone if they are missing
		var existing models.Vehicle
		if err := db.First(&existing, "id = ?", v.ID).Error; err == nil {
			if existing.Latitude == 0 {
				db.Model(&existing).Updates(map[string]interface{}{
					"latitude":  v.Latitude,
					"longitude": v.Longitude,
					"zone":      v.Zone,
					"type":      v.Type,
					"driver_id": v.DriverID,
				})
			}
		} else {
			db.Create(&v)
		}
	}
}

func seedGridLocations(db *gorm.DB) {
	locations := []models.GridLocation{
		{ID: "GRID001", DiscomManagerUserID: 3, OperatorID: "BESCOM", Name: "BESCOM Bangalore Central", City: "Bangalore", Country: "India", Latitude: 12.9716, Longitude: 77.5946},
		{ID: "GRID002", DiscomManagerUserID: 3, OperatorID: "BESCOM", Name: "BESCOM Bangalore South", City: "Bangalore", Country: "India", Latitude: 12.9100, Longitude: 77.6400},
	}
	if err := db.Create(&locations).Error; err != nil {
		log.Printf("Error seeding grid locations: %v", err)
	}
}

func seedGridTariffs(db *gorm.DB) {
	now := time.Now()
	endDate := now.AddDate(1, 0, 0)
	tariffs := []models.GridTariff{
		{ID: "GT001", LocationID: "GRID001", EnergySourceID: "ES003", BasePricePerKwh: 6.50, Currency: "INR", StartDate: &now, EndDate: &endDate, CreatedBy: 3, PeakPricePerKwh: 8.50, PeakStartTime: "18:00", PeakEndTime: "22:00"},
		{ID: "GT002", LocationID: "GRID001", EnergySourceID: "ES001", BasePricePerKwh: 4.20, Currency: "INR", StartDate: &now, EndDate: &endDate, CreatedBy: 3, PeakPricePerKwh: 5.50, PeakStartTime: "18:00", PeakEndTime: "22:00"},
		{ID: "GT003", LocationID: "GRID002", EnergySourceID: "ES003", BasePricePerKwh: 7.00, Currency: "INR", StartDate: &now, EndDate: &endDate, CreatedBy: 3, PeakPricePerKwh: 9.00, PeakStartTime: "17:00", PeakEndTime: "21:00"},
	}
	if err := db.Create(&tariffs).Error; err != nil {
		log.Printf("Error seeding grid tariffs: %v", err)
	}
}

func seedCPOLocations(db *gorm.DB) {
	locations := []models.CPOLocation{
		{ID: 1, CPOManagerUserID: 2, GridLocationID: "GRID001", OperatorID: "STATIQ", Name: "Statiq Koramangala Hub", City: "Bangalore", Country: "India", Latitude: 12.9352, Longitude: 77.6191},
		{ID: 2, CPOManagerUserID: 2, GridLocationID: "GRID002", OperatorID: "TATAPOWER", Name: "Tata Power HSR Layout", City: "Bangalore", Country: "India", Latitude: 12.9121, Longitude: 77.6446},
		{ID: 3, CPOManagerUserID: 9, GridLocationID: "GRID001", OperatorID: "ATHER", Name: "Ather Grid Indiranagar", City: "Bangalore", Country: "India", Latitude: 12.9784, Longitude: 77.6408},
		{ID: 4, CPOManagerUserID: 9, GridLocationID: "GRID002", OperatorID: "CHARGEZONE", Name: "ChargeZone Whitefield", City: "Bangalore", Country: "India", Latitude: 12.9698, Longitude: 77.7500},
	}
	if err := db.Create(&locations).Error; err != nil {
		log.Printf("Error seeding CPO locations: %v", err)
	}
}

func seedCPOTariffs(db *gorm.DB) {
	now := time.Now()
	endDate := now.AddDate(1, 0, 0)
	tariffs := []models.CPOTariff{
		{ID: "CT001", LocationID: "1", EnergySourceID: "ES003", BasePricePerKwh: 12.00, Currency: "INR", StartDate: &now, EndDate: &endDate, CreatedBy: 2},
		{ID: "CT002", LocationID: "2", EnergySourceID: "ES001", BasePricePerKwh: 8.00, Currency: "INR", StartDate: &now, EndDate: &endDate, CreatedBy: 2},
		{ID: "CT003", LocationID: "3", EnergySourceID: "ES002", BasePricePerKwh: 10.00, Currency: "INR", StartDate: &now, EndDate: &endDate, CreatedBy: 9},
		{ID: "CT004", LocationID: "4", EnergySourceID: "ES003", BasePricePerKwh: 14.00, Currency: "INR", StartDate: &now, EndDate: &endDate, CreatedBy: 9},
	}
	if err := db.Create(&tariffs).Error; err != nil {
		log.Printf("Error seeding CPO tariffs: %v", err)
	}
}

func seedEVSEs(db *gorm.DB) {
	evses := []models.EVSE{
		{ID: "EVSE001", LocationID: "1", EnergySourceID: "ES003", Status: "available"},
		{ID: "EVSE002", LocationID: "1", EnergySourceID: "ES003", Status: "available"},
		{ID: "EVSE003", LocationID: "1", EnergySourceID: "ES001", Status: "occupied"},
		{ID: "EVSE004", LocationID: "2", EnergySourceID: "ES001", Status: "available"},
		{ID: "EVSE005", LocationID: "2", EnergySourceID: "ES003", Status: "available"},
		{ID: "EVSE006", LocationID: "3", EnergySourceID: "ES002", Status: "available"},
		{ID: "EVSE007", LocationID: "3", EnergySourceID: "ES002", Status: "available"},
		{ID: "EVSE008", LocationID: "3", EnergySourceID: "ES001", Status: "occupied"},
		{ID: "EVSE009", LocationID: "4", EnergySourceID: "ES003", Status: "available"},
		{ID: "EVSE010", LocationID: "4", EnergySourceID: "ES003", Status: "out_of_service"},
	}
	if err := db.Create(&evses).Error; err != nil {
		log.Printf("Error seeding EVSEs: %v", err)
	}
}

func seedConnectors(db *gorm.DB) {
	connectors := []models.Connector{
		{ID: "CON001", EVSEID: "EVSE001", ConnectorType: "CCS2", PowerKw: 50.0, Status: "available", TariffID: "CT001"},
		{ID: "CON002", EVSEID: "EVSE001", ConnectorType: "CHAdeMO", PowerKw: 50.0, Status: "available", TariffID: "CT001"},
		{ID: "CON003", EVSEID: "EVSE002", ConnectorType: "Type2", PowerKw: 22.0, Status: "available", TariffID: "CT001"},
		{ID: "CON004", EVSEID: "EVSE003", ConnectorType: "CCS2", PowerKw: 50.0, Status: "occupied", TariffID: "CT001"},
		{ID: "CON005", EVSEID: "EVSE003", ConnectorType: "Type2", PowerKw: 7.4, Status: "available", TariffID: "CT001"},
		{ID: "CON006", EVSEID: "EVSE004", ConnectorType: "CCS2", PowerKw: 60.0, Status: "available", TariffID: "CT002"},
		{ID: "CON007", EVSEID: "EVSE005", ConnectorType: "Type2", PowerKw: 22.0, Status: "available", TariffID: "CT002"},
		{ID: "CON008", EVSEID: "EVSE005", ConnectorType: "CCS2", PowerKw: 50.0, Status: "occupied", TariffID: "CT002"},
		{ID: "CON009", EVSEID: "EVSE006", ConnectorType: "CCS2", PowerKw: 50.0, Status: "available", TariffID: "CT003"},
		{ID: "CON010", EVSEID: "EVSE007", ConnectorType: "Type2", PowerKw: 22.0, Status: "available", TariffID: "CT003"},
		{ID: "CON011", EVSEID: "EVSE008", ConnectorType: "CCS2", PowerKw: 50.0, Status: "occupied", TariffID: "CT003"},
		{ID: "CON012", EVSEID: "EVSE008", ConnectorType: "CHAdeMO", PowerKw: 50.0, Status: "available", TariffID: "CT003"},
		{ID: "CON013", EVSEID: "EVSE009", ConnectorType: "CCS2", PowerKw: 50.0, Status: "available", TariffID: "CT004"},
		{ID: "CON014", EVSEID: "EVSE010", ConnectorType: "Type2", PowerKw: 22.0, Status: "out_of_service", TariffID: "CT004"},
	}
	if err := db.Create(&connectors).Error; err != nil {
		log.Printf("Error seeding connectors: %v", err)
	}
}

func seedBookings(db *gorm.DB) {
	bookings := []models.Booking{
		{ID: "BK001", UserID: 4, VehicleID: "VH009", ConnectorID: "CON004", BookingTime: time.Now().Add(-2 * time.Hour), Status: "active"},
		{ID: "BK002", UserID: 5, VehicleID: "VH010", ConnectorID: "CON008", BookingTime: time.Now().Add(-1 * time.Hour), Status: "active"},
		{ID: "BK003", UserID: 6, VehicleID: "VH011", ConnectorID: "CON011", BookingTime: time.Now().Add(-30 * time.Minute), Status: "active"},
		{ID: "BK004", UserID: 7, VehicleID: "VH001", ConnectorID: "CON001", BookingTime: time.Now().Add(1 * time.Hour), Status: "pending"},
	}
	if err := db.Create(&bookings).Error; err != nil {
		log.Printf("Error seeding bookings: %v", err)
	}
}

func seedSessions(db *gorm.DB) {
	sessions := []models.Session{
		{ID: "SES001", BookingID: "BK001", ConnectorID: "CON004", UserID: 4, FleetID: "FLEET001", VehicleID: "VH002", StartSoc: 42, CurrentSoc: 85, ChargingRateKw: 7.4, EstimatedCompletion: "25 min", StationName: "Statiq Koramangala Hub", StartTime: time.Now().Add(-1 * time.Hour), Kwh: 18.5, TotalCost: 180.0, SessionType: "CHARGING", Status: "active"},
		{ID: "SES002", BookingID: "BK002", ConnectorID: "CON008", UserID: 5, FleetID: "FLEET001", VehicleID: "VH004", StartSoc: 30, CurrentSoc: 95, ChargingRateKw: 0, EstimatedCompletion: "Complete", StationName: "Tata Power HSR Layout", StartTime: time.Now().Add(-2 * time.Hour), EndTime: timePtr(time.Now().Add(-15 * time.Minute)), Kwh: 42.0, TotalCost: 420.0, SessionType: "CHARGING", Status: "completed"},
		{ID: "SES003", BookingID: "BK003", ConnectorID: "CON011", UserID: 6, FleetID: "FLEET001", VehicleID: "VH003", StartSoc: 45, CurrentSoc: 55, ChargingRateKw: 22.0, EstimatedCompletion: "45 min", StationName: "Ather Grid Indiranagar", StartTime: time.Now().Add(-30 * time.Minute), Kwh: 5.2, TotalCost: 85.0, SessionType: "CHARGING", Status: "active"},
		{ID: "SES004", ConnectorID: "CON006", UserID: 4, FleetID: "FLEET001", VehicleID: "VH001", StartSoc: 10, CurrentSoc: 100, ChargingRateKw: 0, EstimatedCompletion: "Finished", StationName: "Statiq Koramangala Hub", StartTime: time.Now().Add(-48 * time.Hour), EndTime: timePtr(time.Now().Add(-46 * time.Hour)), Kwh: 25.0, TotalCost: 200.0, SessionType: "CHARGING", Status: "completed"},
	}

	for _, s := range sessions {
		var existing models.Session
		if err := db.First(&existing, "id = ?", s.ID).Error; err == nil {
			db.Model(&existing).Updates(s)
		} else {
			db.Create(&s)
		}
	}
}

func seedAIRecommendations(db *gorm.DB) {
	recs := []models.AIRecommendation{
		{ID: "REC001", UserID: 4, VehicleID: "VH001", EVSEID: "EVSE001", ReasonSummary: "Charge now at peak pricing", Type: "CHARGE NOW", Status: "WAITING", PredictedCost: 450, PredictedWaitTime: 0, PredictedRevenueLoss: 120},
		{ID: "REC002", UserID: 4, VehicleID: "VH001", EVSEID: "EVSE004", ReasonSummary: "Wait 2 hours for off-peak pricing and save Rs.170", Type: "CHARGE LATER", Status: "WAITING", PredictedCost: 280, PredictedWaitTime: 120, PredictedRevenueLoss: 50},
		{ID: "REC003", UserID: 5, VehicleID: "VH002", EVSEID: "EVSE006", ReasonSummary: "Critical battery - charge immediately at nearest station", Type: "CHARGE NOW", Status: "WAITING", PredictedCost: 320, PredictedWaitTime: 5, PredictedRevenueLoss: 200},
		{ID: "REC004", UserID: 6, VehicleID: "VH005", EVSEID: "EVSE009", ReasonSummary: "Off-peak window available - optimal charging time", Type: "CHARGE NOW", Status: "ACCEPTED", PredictedCost: 180, PredictedWaitTime: 0, PredictedRevenueLoss: 0},
	}
	if err := db.Create(&recs).Error; err != nil {
		log.Printf("Error seeding AI recommendations: %v", err)
	}
}

func seedDriverComplianceLogs(db *gorm.DB) {
	logs := []models.DriverComplianceLog{
		{UserID: 4, VehicleID: "VH001", RecommendationID: "REC001", CostDifference: 170, ComplianceStatus: "non_compliant", Reason: "Driver chose peak charging despite off-peak recommendation"},
		{UserID: 6, VehicleID: "VH005", RecommendationID: "REC004", CostDifference: 0, ComplianceStatus: "compliant", Reason: "Driver followed AI recommendation for off-peak charging"},
	}
	if err := db.Create(&logs).Error; err != nil {
		log.Printf("Error seeding driver compliance logs: %v", err)
	}
}

func seedEnergyCreditAccounts(db *gorm.DB) {
	accounts := []models.EnergyCreditAccount{
		{ID: "ECA001", UserID: 4, CurrentBalance: 1250.50},
		{ID: "ECA002", UserID: 5, CurrentBalance: 890.00},
		{ID: "ECA003", UserID: 6, CurrentBalance: 2100.75},
	}
	if err := db.Create(&accounts).Error; err != nil {
		log.Printf("Error seeding energy credit accounts: %v", err)
	}

	transactions := []models.EnergyCreditTransaction{
		{AccountID: "ECA001", ReferenceSessionID: "SES004", CreditAmount: 50.0, TransactionType: "v2g_credit"},
		{AccountID: "ECA002", ReferenceSessionID: "SES005", CreditAmount: 75.0, TransactionType: "ondc_credit"},
		{AccountID: "ECA001", ReferenceSessionID: "SES006", CreditAmount: -30.0, TransactionType: "ondc_credit", CounterpartyAccountID: "ECA002"},
		{AccountID: "ECA003", ReferenceSessionID: "SES002", CreditAmount: 25.0, TransactionType: "battery_credit"},
		{AccountID: "ECA003", ReferenceSessionID: "SES003", CreditAmount: 15.0, TransactionType: "green_credit"},
	}
	if err := db.Create(&transactions).Error; err != nil {
		log.Printf("Error seeding energy credit transactions: %v", err)
	}
}

func seedCPOConsumption(db *gorm.DB) {
	now := time.Now()
	consumption := []models.CPOConsumption{
		{CPOLocationID: 1, Date: now.AddDate(0, 0, -6), ConsumptionRate: 85.5, NetConsumption: 420.0, ACConsumption: 180.0, DCConsumption: 240.0},
		{CPOLocationID: 1, Date: now.AddDate(0, 0, -5), ConsumptionRate: 72.3, NetConsumption: 380.0, ACConsumption: 160.0, DCConsumption: 220.0},
		{CPOLocationID: 1, Date: now.AddDate(0, 0, -4), ConsumptionRate: 90.1, NetConsumption: 450.0, ACConsumption: 200.0, DCConsumption: 250.0},
		{CPOLocationID: 1, Date: now.AddDate(0, 0, -3), ConsumptionRate: 68.7, NetConsumption: 350.0, ACConsumption: 150.0, DCConsumption: 200.0},
		{CPOLocationID: 1, Date: now.AddDate(0, 0, -2), ConsumptionRate: 95.2, NetConsumption: 480.0, ACConsumption: 210.0, DCConsumption: 270.0},
		{CPOLocationID: 1, Date: now.AddDate(0, 0, -1), ConsumptionRate: 82.0, NetConsumption: 410.0, ACConsumption: 175.0, DCConsumption: 235.0},
		{CPOLocationID: 1, Date: now, ConsumptionRate: 78.5, NetConsumption: 395.0, ACConsumption: 170.0, DCConsumption: 225.0},
		{CPOLocationID: 2, Date: now.AddDate(0, 0, -6), ConsumptionRate: 60.2, NetConsumption: 310.0, ACConsumption: 130.0, DCConsumption: 180.0},
		{CPOLocationID: 2, Date: now.AddDate(0, 0, -5), ConsumptionRate: 55.8, NetConsumption: 280.0, ACConsumption: 120.0, DCConsumption: 160.0},
		{CPOLocationID: 2, Date: now, ConsumptionRate: 65.3, NetConsumption: 330.0, ACConsumption: 140.0, DCConsumption: 190.0},
	}
	if err := db.Create(&consumption).Error; err != nil {
		log.Printf("Error seeding CPO consumption: %v", err)
	}
}

func seedAlerts(db *gorm.DB) {
	now := time.Now()
	alerts := []models.Alert{
		{ID: "ALT001", Type: "critical", Title: "Critical Battery Level", Message: "Vehicle VEH-B159 battery at 12% - immediate charging recommended", VehicleID: "VH001", Timestamp: now, IsRead: false},
		{ID: "ALT002", Type: "critical", Title: "Critical Battery Level", Message: "Vehicle VEH-D523 battery at 15% - immediate charging required", VehicleID: "VH002", Timestamp: now, IsRead: false},
		{ID: "ALT003", Type: "warning", Title: "Peak Pricing Alert", Message: "Grid pricing entering peak window - consider delaying non-urgent charging", Timestamp: now.Add(-30 * time.Minute), IsRead: false},
		{ID: "ALT004", Type: "info", Title: "Cost Optimization", Message: "Off-peak window starting in 2 hours - 3 vehicles queued for optimal charging", Timestamp: now.Add(-60 * time.Minute), IsRead: true},
	}
	if err := db.Create(&alerts).Error; err != nil {
		log.Printf("Error seeding alerts: %v", err)
	}
}

func seedCostData(db *gorm.DB) {
	costs := []models.CostDataPoint{
		{Date: "Mon", Actual: 1800, Predicted: 2200, Savings: 400},
		{Date: "Tue", Actual: 2100, Predicted: 2600, Savings: 500},
		{Date: "Wed", Actual: 1650, Predicted: 2100, Savings: 450},
		{Date: "Thu", Actual: 1900, Predicted: 2400, Savings: 500},
		{Date: "Fri", Actual: 2300, Predicted: 2800, Savings: 500},
		{Date: "Sat", Actual: 1200, Predicted: 1500, Savings: 300},
		{Date: "Sun", Actual: 980, Predicted: 1200, Savings: 220},
	}
	if err := db.Create(&costs).Error; err != nil {
		log.Printf("Error seeding cost data: %v", err)
	}
}

func seedUsageData(db *gorm.DB) {
	usage := []models.UsageDataPoint{
		{Hour: "6AM", Kwh: 45, Vehicles: 3},
		{Hour: "8AM", Kwh: 120, Vehicles: 8},
		{Hour: "10AM", Kwh: 85, Vehicles: 5},
		{Hour: "12PM", Kwh: 65, Vehicles: 4},
		{Hour: "2PM", Kwh: 95, Vehicles: 6},
		{Hour: "4PM", Kwh: 140, Vehicles: 9},
		{Hour: "6PM", Kwh: 180, Vehicles: 12},
		{Hour: "8PM", Kwh: 110, Vehicles: 7},
		{Hour: "10PM", Kwh: 55, Vehicles: 3},
	}
	if err := db.Create(&usage).Error; err != nil {
		log.Printf("Error seeding usage data: %v", err)
	}
}

func timePtr(t time.Time) *time.Time {
	return &t
}

func seedDiscomPowerGeneration(db *gorm.DB) {
	now := time.Now()
	generations := []models.DiscomPowerGeneration{
		{Date: now, EnergySourceID: "ES001", GenerationKw: 45000, TimeToGridMins: 5},
		{Date: now, EnergySourceID: "ES002", GenerationKw: 22000, TimeToGridMins: 10},
		{Date: now, EnergySourceID: "ES003", GenerationKw: 115000, TimeToGridMins: 60},
		{Date: now, EnergySourceID: "ES004", GenerationKw: 65000, TimeToGridMins: 30},
		{Date: now, EnergySourceID: "ES005", GenerationKw: 35000, TimeToGridMins: 15},

		{Date: now.AddDate(0, 0, -1), EnergySourceID: "ES001", GenerationKw: 42000, TimeToGridMins: 5},
		{Date: now.AddDate(0, 0, -1), EnergySourceID: "ES002", GenerationKw: 25000, TimeToGridMins: 10},
		{Date: now.AddDate(0, 0, -1), EnergySourceID: "ES003", GenerationKw: 110000, TimeToGridMins: 60},
	}
	if err := db.Create(&generations).Error; err != nil {
		log.Printf("Error seeding power generation: %v", err)
	}
}

func seedDiscomDemandForecast(db *gorm.DB) {
	now := time.Now()
	forecasts := []models.DiscomDemandForecast{
		{Date: now.AddDate(0, 0, 1), GridLocationID: "GRID001", ForecastKw: 145000},
		{Date: now.AddDate(0, 0, 2), GridLocationID: "GRID001", ForecastKw: 148000},
		{Date: now.AddDate(0, 0, 3), GridLocationID: "GRID001", ForecastKw: 152000},
		{Date: now.AddDate(0, 0, 4), GridLocationID: "GRID001", ForecastKw: 146000},
		{Date: now.AddDate(0, 0, 5), GridLocationID: "GRID001", ForecastKw: 139000},
		{Date: now.AddDate(0, 0, 6), GridLocationID: "GRID001", ForecastKw: 130000},
		{Date: now.AddDate(0, 0, 7), GridLocationID: "GRID001", ForecastKw: 125000},
	}
	if err := db.Create(&forecasts).Error; err != nil {
		log.Printf("Error seeding demand forecast: %v", err)
	}
}

func seedDiscomHourlyLoad(db *gorm.DB) {
	now := time.Now()
	loads := []models.DiscomHourlyLoad{
		{Date: now, Hour: 0, GridLocationID: "GRID001", TotalLoadKw: 65000},
		{Date: now, Hour: 4, GridLocationID: "GRID001", TotalLoadKw: 58000},
		{Date: now, Hour: 8, GridLocationID: "GRID001", TotalLoadKw: 95000},
		{Date: now, Hour: 12, GridLocationID: "GRID001", TotalLoadKw: 110000},
		{Date: now, Hour: 16, GridLocationID: "GRID001", TotalLoadKw: 125000},
		{Date: now, Hour: 20, GridLocationID: "GRID001", TotalLoadKw: 105000},

		{Date: now.AddDate(0, 0, -1), Hour: 8, GridLocationID: "GRID001", TotalLoadKw: 90000},
		{Date: now.AddDate(0, 0, -1), Hour: 12, GridLocationID: "GRID001", TotalLoadKw: 105000},
		{Date: now.AddDate(0, 0, -1), Hour: 16, GridLocationID: "GRID001", TotalLoadKw: 120000},
	}
	if err := db.Create(&loads).Error; err != nil {
		log.Printf("Error seeding hourly load: %v", err)
	}
}
