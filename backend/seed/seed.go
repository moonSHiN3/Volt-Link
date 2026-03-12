package seed

// Package seed initializes a fresh VoltLink database with demo data.
// It is primarily intended for new development/test databases but is
// reasonably safe to re-run thanks to basic idempotency checks.

import (
        "fmt"
        "log"
        "time"

        "gorm.io/gorm"
        "gorm.io/gorm/logger"

        "voltlink-backend/models"
)

// Fixed user-to-vehicle mappings to ensure consistency across all seed functions.
// This maps license plates to their designated driver/owner user IDs.
var userVehicleMap = map[string]int64{
        // Fleet vehicles (drivers)
        "KA04MS2045": 4,  // Suresh Reddy (DRIVER)
        "KA03DL1523": 6,  // Deepa Nair (DRIVER)
        "KA01HS2992": 7,  // Vikram Singh (DRIVER)
        "KA02BT4789": 8,  // Anita Desai (DRIVER)
        "KA05MG3456": 9,  // Kiran Joshi (DRIVER)
        "KA06DM1234": 14, // Ravi Shankar (DRIVER)
        "KA07IN3567": 15, // Lakshmi Iyer (DRIVER)
        "KA08BL7890": 16, // Manoj Tiwari (DRIVER)
        "KA09JN2112": 17, // Priyanka Chopra (DRIVER)
        "KA10RJ2334": 18, // Sanjay Gupta (DRIVER)
        "KA11KR2556": 19, // Kavitha Rao (DRIVER)
        "KA12ZN2778": 20, // Naveen Kumar (DRIVER)
        "DL01ZE2991": 21, // Pooja Verma (DRIVER)
        "DL02GF2223": 22, // Rahul Dravid (DRIVER)
        "DL03GH2445": 23, // Sunita Pillai (DRIVER)
        "DL04HH2667": 24, // Gopal Krishnan (DRIVER)
        "DL05KP3891": 25, // Nisha Agarwal (DRIVER)
        "DL06RS4012": 26, // Ajay Bhatt (DRIVER)
        "DL07VK4523": 27, // Divya Menon (DRIVER)
        "MH01JJ2889": 28, // Harish Nambiar (DRIVER)
        // B2C personal vehicles (customers)
        "KA04TN2045": 5,  // Rohit Mehta (B2C_CUSTOMER)
        "DE02MG3344": 12, // Sneha Iyer (B2C_CUSTOMER)
        "WB05HI7788": 13, // Arun Krishnan (B2C_CUSTOMER)
}

// vehicleCodeToPlate maps legacy VHxxx codes to license plates for seed data.
var vehicleCodeToPlate = map[string]string{
        "VH001": "KA04MS2045",
        "VH002": "KA03DL1523",
        "VH003": "KA01HS2992",
        "VH004": "KA02BT4789",
        "VH005": "DL01ZE2991",
        "VH006": "DL02GF2223",
        "VH007": "DL03GH2445",
        "VH008": "DL04HH2667",
        "VH009": "KA13PP2991",
        "VH010": "KA14QQ2223",
        "VH011": "KA15RR2445",
        "VH012": "KA05MG3456",
        "VH013": "KA06DM1234",
        "VH014": "KA07IN3567",
        "VH015": "KA08BL7890",
        "VH016": "KA09JN2112",
        "VH017": "KA10RJ2334",
        "VH018": "KA11KR2556",
        "VH019": "KA12ZN2778",
        "VH020": "MH01JJ2889",
        "VH021": "MH02KK2112",
        "VH029": "KA04TN2045",
}

func cleanupDuplicateVehicles(db *gorm.DB) {
        dupeIDs := []uint{}
        db.Raw(`
                SELECT id FROM vehicles
                WHERE id NOT IN (
                        SELECT MIN(id)
                        FROM vehicles
                        GROUP BY license_plate
                )
        `).Scan(&dupeIDs)

        if len(dupeIDs) == 0 {
                return
        }

        db.Exec("DELETE FROM sessions WHERE vehicle_id IN ?", dupeIDs)
        db.Exec("DELETE FROM bookings WHERE vehicle_id IN ?", dupeIDs)
        db.Exec("DELETE FROM ai_recommendations WHERE vehicle_id IN ?", dupeIDs)
        db.Exec("DELETE FROM driver_compliance_logs WHERE vehicle_id IN ?", dupeIDs)

        result := db.Exec("DELETE FROM vehicles WHERE id IN ?", dupeIDs)
        if result.Error != nil {
                log.Printf("Error cleaning up duplicate vehicles: %v", result.Error)
        } else if result.RowsAffected > 0 {
                fmt.Printf("Cleaned up %d duplicate vehicle records\n", result.RowsAffected)
        }
}

func silentDB(db *gorm.DB) *gorm.DB {
        return db.Session(&gorm.Session{Logger: logger.Default.LogMode(logger.Silent)})
}

func Run(db *gorm.DB) {
        fmt.Println("Starting database seeding for fresh setup...")

        cleanupDuplicateVehicles(db)
        seedCoreDomain(db)
        seedChargingInfra(db)
        seedOperationalData(db)
        seedForecastsAndAnalytics(db)
        seedB2CFeatures(db)
        seedEnergyCreditAccounts(db)

        fmt.Println("Database seeding completed!")
}

// seedCoreDomain seeds core entities like users, energy sources, fleets and vehicles.
func seedCoreDomain(db *gorm.DB) {
        var count int64

        seedUsers(db)

        db.Model(&models.EnergySource{}).Count(&count)
        if count == 0 {
                seedEnergySources(db)
        }

        db.Model(&models.Fleet{}).Count(&count)
        if count == 0 {
                seedFleets(db)
        }

        seedVehicles(db)
}

// seedChargingInfra seeds grid locations/tariffs and CPO infrastructure.
func seedChargingInfra(db *gorm.DB) {
        var count int64

        db.Model(&models.GridLocation{}).Count(&count)
        if count == 0 {
                seedGridLocations(db)
        }

        db.Model(&models.GridTariff{}).Count(&count)
        if count == 0 {
                seedGridTariffs(db)
        }

        db.Model(&models.CPOLocation{}).Count(&count)
        if count == 0 {
                seedCPOLocations(db)
        }

        db.Model(&models.CPOTariff{}).Count(&count)
        if count == 0 {
                seedCPOTariffs(db)
        }

        db.Model(&models.EVSE{}).Count(&count)
        if count == 0 {
                seedEVSEs(db)
        }

        db.Model(&models.Connector{}).Count(&count)
        if count == 0 {
                seedConnectors(db)
        }
}

// seedOperationalData seeds alerts, usage/cost data, bookings, sessions, and AI insights.
func seedOperationalData(db *gorm.DB) {
        var count int64

        db.Model(&models.Alert{}).Count(&count)
        if count == 0 {
                seedAlerts(db)
        }

        db.Model(&models.CostDataPoint{}).Count(&count)
        if count == 0 {
                seedCostData(db)
        }

        db.Model(&models.UsageDataPoint{}).Count(&count)
        if count == 0 {
                seedUsageData(db)
        }

        db.Model(&models.Booking{}).Count(&count)
        if count == 0 {
                seedBookings(db)
        }

        seedSessions(db)

        seedAIRecommendations(db)
        seedDriverComplianceLogs(db)

        db.Model(&models.CPOConsumption{}).Count(&count)
        if count == 0 {
                seedCPOConsumption(db)
        }
}

// seedForecastsAndAnalytics seeds power generation and demand forecasts.
func seedForecastsAndAnalytics(db *gorm.DB) {
        var count int64

        db.Model(&models.DiscomPowerGeneration{}).Count(&count)
        if count == 0 {
                seedDiscomPowerGeneration(db)
        }

        db.Model(&models.DiscomDemandForecast{}).Count(&count)
        if count == 0 {
                seedDiscomDemandForecast(db)
        }

        db.Model(&models.CPODemandForecast{}).Count(&count)
        if count == 0 {
                seedCPODemandForecast(db)
        }
}

// seedB2CFeatures seeds B2C-specific entities and demo data.
func seedB2CFeatures(db *gorm.DB) {
        seedB2CFamilyMembers(db)
        seedB2CStationRatings(db)
        seedB2CSustainabilityScores(db)
        seedB2CSessions(db)
        seedB2CStationIssueReports(db)
        seedB2CCancelledBookings(db)
}

func seedUsers(db *gorm.DB) {
        users := []models.User{
                // Primary users (IDs 1-5): one per role
                {ID: 1, Name: "Rajesh Kumar", Email: "rajesh@voltlink.io", Role: "FLEET_MGR", IsActive: true},
                {ID: 2, Name: "Priya Sharma", Email: "priya@voltlink.io", Role: "CPO_MGR", IsActive: true},
                {ID: 3, Name: "Amit Patel", Email: "amit@voltlink.io", Role: "DISCOM_MGR", IsActive: true},
                {ID: 4, Name: "Suresh Reddy", Email: "suresh@voltlink.io", Role: "DRIVER", IsActive: true},
                {ID: 5, Name: "Rohit Mehta", Email: "rohit@gmail.com", Phone: "+91-9876543210", Role: "B2C_CUSTOMER", IsActive: true},
                // Additional drivers
                {ID: 6, Name: "Deepa Nair", Email: "deepa@voltlink.io", Role: "DRIVER", IsActive: true},
                {ID: 7, Name: "Vikram Singh", Email: "vikram@voltlink.io", Role: "DRIVER", IsActive: true},
                {ID: 8, Name: "Anita Desai", Email: "anita@voltlink.io", Role: "DRIVER", IsActive: true},
                {ID: 9, Name: "Kiran Joshi", Email: "kiran@voltlink.io", Role: "DRIVER", IsActive: true},
                // Additional managers
                {ID: 10, Name: "Meera Gupta", Email: "meera@voltlink.io", Role: "CPO_MGR", IsActive: true},
                {ID: 11, Name: "Arjun Menon", Email: "arjun@voltlink.io", Role: "FLEET_MGR", IsActive: true},
                // Additional B2C Customers
                {ID: 12, Name: "Sneha Iyer", Email: "sneha@gmail.com", Phone: "+91-9876543211", Role: "B2C_CUSTOMER", IsActive: true},
                {ID: 13, Name: "Arun Krishnan", Email: "arun@gmail.com", Phone: "+91-9876543212", Role: "B2C_CUSTOMER", IsActive: true},
                // More drivers
                {ID: 14, Name: "Ravi Shankar", Email: "ravi@voltlink.io", Role: "DRIVER", IsActive: true},
                {ID: 15, Name: "Lakshmi Iyer", Email: "lakshmi@voltlink.io", Role: "DRIVER", IsActive: true},
                {ID: 16, Name: "Manoj Tiwari", Email: "manoj@voltlink.io", Role: "DRIVER", IsActive: true},
                {ID: 17, Name: "Priyanka Chopra", Email: "priyanka@voltlink.io", Role: "DRIVER", IsActive: true},
                {ID: 18, Name: "Sanjay Gupta", Email: "sanjay@voltlink.io", Role: "DRIVER", IsActive: true},
                {ID: 19, Name: "Kavitha Rao", Email: "kavitha@voltlink.io", Role: "DRIVER", IsActive: true},
                {ID: 20, Name: "Naveen Kumar", Email: "naveen@voltlink.io", Role: "DRIVER", IsActive: true},
                {ID: 21, Name: "Pooja Verma", Email: "pooja@voltlink.io", Role: "DRIVER", IsActive: true},
                {ID: 22, Name: "Rahul Dravid", Email: "rahul.d@voltlink.io", Role: "DRIVER", IsActive: true},
                {ID: 23, Name: "Sunita Pillai", Email: "sunita@voltlink.io", Role: "DRIVER", IsActive: true},
                {ID: 24, Name: "Gopal Krishnan", Email: "gopal@voltlink.io", Role: "DRIVER", IsActive: true},
                {ID: 25, Name: "Nisha Agarwal", Email: "nisha@voltlink.io", Role: "DRIVER", IsActive: true},
                {ID: 26, Name: "Ajay Bhatt", Email: "ajay@voltlink.io", Role: "DRIVER", IsActive: true},
                {ID: 27, Name: "Divya Menon", Email: "divya@voltlink.io", Role: "DRIVER", IsActive: true},
                {ID: 28, Name: "Harish Nambiar", Email: "harish@voltlink.io", Role: "DRIVER", IsActive: true},
        }
        for _, u := range users {
                db.FirstOrCreate(&models.User{}, u)
        }
}

func seedEnergySources(db *gorm.DB) {
        sources := []models.EnergySource{
                {ID: "ES001", Name: "Solar", Category: "renewable", CarbonIntensity: 0.05, IsActive: true},
                {ID: "ES002", Name: "Wind", Category: "renewable", CarbonIntensity: 0.03, IsActive: true},
                {ID: "ES003", Name: "Grid (Coal)", Category: "non-renewable", CarbonIntensity: 0.95, IsActive: true},
                {ID: "ES004", Name: "Grid (Natural Gas)", Category: "non-renewable", CarbonIntensity: 0.55, IsActive: true},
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

        // Define unique driver IDs for 1-1 vehicle mapping
        // Drivers: IDs 4, 6-9, 14-28 (20 drivers total for fleet vehicles)
        driver4 := int64(4)
        driver6 := int64(6)
        driver7 := int64(7)
        driver8 := int64(8)
        driver9 := int64(9)
        driver14 := int64(14)
        driver15 := int64(15)
        driver16 := int64(16)
        driver17 := int64(17)
        driver18 := int64(18)
        driver19 := int64(19)
        driver20 := int64(20)
        driver21 := int64(21)
        driver22 := int64(22)
        driver23 := int64(23)
        driver24 := int64(24)
        driver25 := int64(25)
        driver26 := int64(26)
        driver27 := int64(27)
        driver28 := int64(28)

        db.Model(&models.Vehicle{}).Where("city = '' OR city IS NULL").Update("city", "Bangalore")

        vehicles := []models.Vehicle{
                // Bangalore vehicles (12 with drivers, 3 in maintenance without drivers)
                {FleetID: "FLEET001", LicensePlate: "KA04MS2045", Make: "Tata", Model: "Nexon EV Max", BatteryCapacityKwh: 75.0, EfficiencyKmPerKwh: 4.8, CurrentSoc: 64, Status: "active", IsAvailable: true, Type: "long-range", DriverID: &driver4, Latitude: 12.9716, Longitude: 77.5946, City: "Bangalore", Zone: "Indiranagar HQ", LastLocationUpdate: timePtr(now.Add(-45 * time.Minute)), LastServiceDate: timePtr(now.AddDate(0, -2, -15)), NextServiceDue: timePtr(now.AddDate(0, 3, 15))},
                {FleetID: "FLEET001", LicensePlate: "KA03DL1523", Make: "MG", Model: "ZS EV", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 8.4, CurrentSoc: 15, Status: "active", IsAvailable: true, Type: "compact", DriverID: &driver6, Latitude: 12.9352, Longitude: 77.6245, City: "Bangalore", Zone: "Koramangala South", LastLocationUpdate: timePtr(now.Add(-4 * time.Hour))},
                {FleetID: "FLEET001", LicensePlate: "KA01HS2992", Make: "Tata", Model: "Tigor EV", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 7.8, CurrentSoc: 18, Status: "active", IsAvailable: true, Type: "standard", DriverID: &driver7, Latitude: 12.9100, Longitude: 77.6400, City: "Bangalore", Zone: "HSR Sector 2", LastLocationUpdate: timePtr(now.Add(-1 * time.Hour))},
                {FleetID: "FLEET001", LicensePlate: "KA02BT4789", Make: "Hyundai", Model: "Kona Electric", BatteryCapacityKwh: 45.0, EfficiencyKmPerKwh: 6.5, CurrentSoc: 32, Status: "active", IsAvailable: true, Type: "pro", DriverID: &driver8, Latitude: 12.9000, Longitude: 77.6000, City: "Bangalore", Zone: "BTM Layout", LastLocationUpdate: timePtr(now.Add(-3 * time.Hour))},
                {FleetID: "FLEET001", LicensePlate: "KA05MG3456", Make: "Tata", Model: "Nexon EV Max", BatteryCapacityKwh: 75.0, EfficiencyKmPerKwh: 6.2, CurrentSoc: 88, Status: "active", IsAvailable: true, Type: "long-range", DriverID: &driver9, Latitude: 12.9650, Longitude: 77.5950, City: "Bangalore", Zone: "MG Road Central", LastLocationUpdate: timePtr(now.Add(-45 * time.Minute))},
                {FleetID: "FLEET001", LicensePlate: "KA06DM1234", Make: "Mahindra", Model: "XUV400", BatteryCapacityKwh: 40.0, EfficiencyKmPerKwh: 7.12, CurrentSoc: 38, Status: "active", IsAvailable: true, Type: "standard", DriverID: &driver14, Latitude: 12.9500, Longitude: 77.6200, City: "Bangalore", Zone: "Domlur Flyover", LastLocationUpdate: timePtr(now.Add(-6 * time.Hour))},
                {FleetID: "FLEET001", LicensePlate: "KA07IN3567", Make: "MG", Model: "ZS EV", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 42, Status: "active", IsAvailable: true, Type: "compact", DriverID: &driver15, Latitude: 12.9800, Longitude: 77.6300, City: "Bangalore", Zone: "Indiranagar 100ft Rd", LastLocationUpdate: timePtr(now.Add(-5 * time.Hour))},
                {FleetID: "FLEET001", LicensePlate: "KA08BL7890", Make: "BYD", Model: "e6", BatteryCapacityKwh: 82.0, EfficiencyKmPerKwh: 5.8, CurrentSoc: 48, Status: "active", IsAvailable: true, Type: "performance", DriverID: &driver16, Latitude: 12.9400, Longitude: 77.6700, City: "Bangalore", Zone: "Bellandur Outer Ring", LastLocationUpdate: timePtr(now.Add(-8 * time.Hour))},
                {FleetID: "FLEET001", LicensePlate: "KA09JN2112", Make: "Hyundai", Model: "Ioniq 5", BatteryCapacityKwh: 60.0, EfficiencyKmPerKwh: 6.8, CurrentSoc: 92, Status: "charging", IsAvailable: true, Type: "standard", DriverID: &driver17, Latitude: 12.9200, Longitude: 77.5800, City: "Bangalore", Zone: "Jayanagar 4th Block", LastLocationUpdate: timePtr(now.Add(-30 * time.Minute))},
                {FleetID: "FLEET001", LicensePlate: "KA10RJ2334", Make: "Tata", Model: "Nexon EV Max", BatteryCapacityKwh: 75.0, EfficiencyKmPerKwh: 6.2, CurrentSoc: 15, Status: "charging", IsAvailable: true, Type: "long-range", DriverID: &driver18, Latitude: 12.9900, Longitude: 77.6000, City: "Bangalore", Zone: "Rajajinagar Metro", LastLocationUpdate: timePtr(now.Add(-20 * time.Minute))},
                {FleetID: "FLEET001", LicensePlate: "KA11KR2556", Make: "MG", Model: "Comet EV", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 45, Status: "charging", IsAvailable: true, Type: "compact", DriverID: &driver19, Latitude: 12.9300, Longitude: 77.6100, City: "Bangalore", Zone: "Koramangala 5th Block", LastLocationUpdate: timePtr(now.Add(-15 * time.Minute))},
                {FleetID: "FLEET001", LicensePlate: "KA12ZN2778", Make: "Tata", Model: "Tigor EV", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 78, Status: "active", IsAvailable: true, Type: "standard", DriverID: &driver20, Latitude: 12.9600, Longitude: 77.6500, City: "Bangalore", Zone: "Whitefield Tech Park", LastLocationUpdate: timePtr(now.Add(-12 * time.Hour))},
                {FleetID: "FLEET001", LicensePlate: "KA13PP2991", Make: "MG", Model: "Comet EV", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 50, Status: "maintenance", IsAvailable: false, Type: "compact", Latitude: 12.9400, Longitude: 77.6200, City: "Bangalore", Zone: "Electronic City", LastLocationUpdate: timePtr(now.Add(-72 * time.Hour))},
                {FleetID: "FLEET001", LicensePlate: "KA14QQ2223", Make: "Mahindra", Model: "XUV400", BatteryCapacityKwh: 40.0, EfficiencyKmPerKwh: 7.12, CurrentSoc: 35, Status: "maintenance", IsAvailable: false, Type: "long-range", Latitude: 12.9900, Longitude: 77.6800, City: "Bangalore", Zone: "Marathahalli Bridge", LastLocationUpdate: timePtr(now.Add(-96 * time.Hour))},
                {FleetID: "FLEET001", LicensePlate: "KA15RR2445", Make: "BYD", Model: "Atto 3", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 40, Status: "maintenance", IsAvailable: false, Type: "standard", Latitude: 12.9200, Longitude: 77.6500, City: "Bangalore", Zone: "Sarjapur Road", LastLocationUpdate: timePtr(now.Add(-120 * time.Hour))},

                // Delhi vehicles (7 with unique drivers)
                {FleetID: "FLEET001", LicensePlate: "DL01ZE2991", Make: "Mahindra", Model: "XUV400", BatteryCapacityKwh: 40.0, EfficiencyKmPerKwh: 4.2, CurrentSoc: 92, Status: "active", IsAvailable: true, Type: "long-range", DriverID: &driver21, Latitude: 28.6139, Longitude: 77.2090, City: "Delhi", Zone: "Connaught Place", LastLocationUpdate: timePtr(now.Add(-10 * time.Hour))},
                {FleetID: "FLEET001", LicensePlate: "DL02GF2223", Make: "BYD", Model: "Atto 3", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 5.1, CurrentSoc: 67, Status: "active", IsAvailable: true, Type: "compact", DriverID: &driver22, Latitude: 28.5535, Longitude: 77.2588, City: "Delhi", Zone: "Nehru Place", LastLocationUpdate: timePtr(now.Add(-7 * time.Hour))},
                {FleetID: "FLEET001", LicensePlate: "DL03GH2445", Make: "Hyundai", Model: "Kona Electric", BatteryCapacityKwh: 40.0, EfficiencyKmPerKwh: 8.8, CurrentSoc: 88, Status: "active", IsAvailable: true, Type: "standard", DriverID: &driver23, Latitude: 28.6304, Longitude: 77.2177, City: "Delhi", Zone: "Karol Bagh", LastLocationUpdate: timePtr(now.Add(-9 * time.Hour))},
                {FleetID: "FLEET001", LicensePlate: "DL04HH2667", Make: "Tata", Model: "Punch EV", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 3.9, CurrentSoc: 55, Status: "active", IsAvailable: true, Type: "compact", DriverID: &driver24, Latitude: 28.6692, Longitude: 77.4538, City: "Delhi", Zone: "Noida Sec 62", LastLocationUpdate: timePtr(now.Add(-4 * time.Hour))},
                {FleetID: "FLEET001", LicensePlate: "DL05KP3891", Make: "Tata", Model: "Nexon EV Max", BatteryCapacityKwh: 75.0, EfficiencyKmPerKwh: 6.2, CurrentSoc: 12, Status: "charging", IsAvailable: true, Type: "long-range", DriverID: &driver25, Latitude: 28.5921, Longitude: 77.0460, City: "Delhi", Zone: "Dwarka Sec 21", LastLocationUpdate: timePtr(now.Add(-25 * time.Minute))},
                {FleetID: "FLEET001", LicensePlate: "DL06RS4012", Make: "MG", Model: "ZS EV", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 78, Status: "active", IsAvailable: true, Type: "compact", DriverID: &driver26, Latitude: 28.6353, Longitude: 77.2250, City: "Delhi", Zone: "Rajiv Chowk", LastLocationUpdate: timePtr(now.Add(-2 * time.Hour))},
                {FleetID: "FLEET001", LicensePlate: "DL07VK4523", Make: "Hyundai", Model: "Ioniq 5", BatteryCapacityKwh: 60.0, EfficiencyKmPerKwh: 6.8, CurrentSoc: 41, Status: "active", IsAvailable: true, Type: "standard", DriverID: &driver27, Latitude: 28.5672, Longitude: 77.3211, City: "Delhi", Zone: "Sarita Vihar", LastLocationUpdate: timePtr(now.Add(-6 * time.Hour))},

                // Mumbai vehicles (2 with drivers, 4 idle without drivers)
                {FleetID: "FLEET001", LicensePlate: "MH01JJ2889", Make: "Mahindra", Model: "XUV400", BatteryCapacityKwh: 40.0, EfficiencyKmPerKwh: 7.12, CurrentSoc: 73, Status: "active", IsAvailable: true, Type: "long-range", DriverID: &driver28, Latitude: 19.0760, Longitude: 72.8777, City: "Mumbai", Zone: "Bandra West", LastLocationUpdate: timePtr(now.Add(-3 * time.Hour))},
                {FleetID: "FLEET001", LicensePlate: "MH02KK2112", Make: "BYD", Model: "e6", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 60, Status: "idle", IsAvailable: true, Type: "standard", Latitude: 19.0178, Longitude: 72.8478, City: "Mumbai", Zone: "Worli Sea Face", LastLocationUpdate: timePtr(now.Add(-24 * time.Hour))},
                {FleetID: "FLEET001", LicensePlate: "MH03LL2334", Make: "Hyundai", Model: "Ioniq 5", BatteryCapacityKwh: 40.0, EfficiencyKmPerKwh: 7.12, CurrentSoc: 82, Status: "idle", IsAvailable: true, Type: "long-range", Latitude: 19.1136, Longitude: 72.8697, City: "Mumbai", Zone: "Andheri East", LastLocationUpdate: timePtr(now.Add(-36 * time.Hour))},
                {FleetID: "FLEET001", LicensePlate: "MH04MM2556", Make: "MG", Model: "ZS EV", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 70, Status: "idle", IsAvailable: true, Type: "compact", Latitude: 18.9388, Longitude: 72.8354, City: "Mumbai", Zone: "Colaba", LastLocationUpdate: timePtr(now.Add(-48 * time.Hour))},
                {FleetID: "FLEET001", LicensePlate: "MH05NN2778", Make: "Tata", Model: "Nexon EV", BatteryCapacityKwh: 40.0, EfficiencyKmPerKwh: 7.12, CurrentSoc: 95, Status: "idle", IsAvailable: true, Type: "standard", Latitude: 19.0596, Longitude: 72.8295, City: "Mumbai", Zone: "Dadar West", LastLocationUpdate: timePtr(now.Add(-18 * time.Hour))},
                {FleetID: "FLEET001", LicensePlate: "MH06PP3445", Make: "Tata", Model: "Tigor EV", BatteryCapacityKwh: 30.2, EfficiencyKmPerKwh: 6.59, CurrentSoc: 19, Status: "idle", IsAvailable: true, Type: "standard", Latitude: 19.1255, Longitude: 72.8362, City: "Mumbai", Zone: "Goregaon", LastLocationUpdate: timePtr(now.Add(-35 * time.Minute))},

                // B2C personal vehicles - seeded early so AI recommendations can reference them
                {FleetID: "FLEET001", LicensePlate: "KA04TN2045", Make: "Tata", Model: "Nexon EV Max", BatteryCapacityKwh: 40.5, EfficiencyKmPerKwh: 7.5, CurrentSoc: 72, Status: "active", IsAvailable: true, Type: "personal", DriverID: int64Ptr(5), Latitude: 12.9350, Longitude: 77.6200, City: "Bangalore", Zone: "Koramangala", LastLocationUpdate: timePtr(now)},
                {FleetID: "FLEET001", LicensePlate: "DE02MG3344", Make: "MG", Model: "ZS EV", BatteryCapacityKwh: 50.3, EfficiencyKmPerKwh: 8.1, CurrentSoc: 55, Status: "active", IsAvailable: true, Type: "personal", DriverID: int64Ptr(12), Latitude: 12.9780, Longitude: 77.6410, City: "Bangalore", Zone: "Indiranagar", LastLocationUpdate: timePtr(now)},
                {FleetID: "FLEET001", LicensePlate: "WB05HI7788", Make: "Hyundai", Model: "Ioniq 5", BatteryCapacityKwh: 58.0, EfficiencyKmPerKwh: 9.0, CurrentSoc: 85, Status: "active", IsAvailable: true, Type: "personal", DriverID: int64Ptr(13), Latitude: 12.9120, Longitude: 77.6450, City: "Bangalore", Zone: "HSR Layout", LastLocationUpdate: timePtr(now)},
        }

        for _, v := range vehicles {
                if err := createOrUpdateVehicleByPlate(db, v); err != nil {
                        log.Printf("Error seeding vehicle %s: %v", v.LicensePlate, err)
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
                {ID: "GT004", LocationID: "GRID002", EnergySourceID: "ES001", BasePricePerKwh: 4.50, Currency: "INR", StartDate: &now, EndDate: &endDate, CreatedBy: 3, PeakPricePerKwh: 5.80, PeakStartTime: "17:00", PeakEndTime: "21:00"},
        }
        if err := db.Create(&tariffs).Error; err != nil {
                log.Printf("Error seeding grid tariffs: %v", err)
        }
}

func seedCPOLocations(db *gorm.DB) {
        locations := []models.CPOLocation{
                {CPOManagerUserID: 2, GridLocationID: "GRID001", OperatorID: "STATIQ", Name: "Statiq Koramangala Hub", City: "Bangalore", Country: "India", Latitude: 12.9352, Longitude: 77.6191},
                {CPOManagerUserID: 2, GridLocationID: "GRID002", OperatorID: "TATAPOWER", Name: "Tata Power HSR Layout", City: "Bangalore", Country: "India", Latitude: 12.9121, Longitude: 77.6446},
                {CPOManagerUserID: 9, GridLocationID: "GRID001", OperatorID: "ATHER", Name: "Ather Grid Indiranagar", City: "Bangalore", Country: "India", Latitude: 12.9784, Longitude: 77.6408},
                {CPOManagerUserID: 9, GridLocationID: "GRID002", OperatorID: "CHARGEZONE", Name: "ChargeZone Whitefield", City: "Bangalore", Country: "India", Latitude: 12.9698, Longitude: 77.7500},
                // Additional demo locations roughly mirroring frontend mock stations
                {CPOManagerUserID: 2, GridLocationID: "GRID001", OperatorID: "STATIQ", Name: "Tech Park Station", City: "Bangalore", Country: "India", Latitude: 12.9716, Longitude: 77.5946},
                {CPOManagerUserID: 2, GridLocationID: "GRID002", OperatorID: "TATAPOWER", Name: "Mall Road Charging Hub", City: "Mumbai", Country: "India", Latitude: 19.0760, Longitude: 72.8777},
                {CPOManagerUserID: 2, GridLocationID: "GRID001", OperatorID: "STATIQ", Name: "HSR Layout Hub", City: "Bangalore", Country: "India", Latitude: 12.9121, Longitude: 77.6446},
                {CPOManagerUserID: 2, GridLocationID: "GRID001", OperatorID: "TATAPOWER", Name: "Whitefield Corporate Park", City: "Bangalore", Country: "India", Latitude: 12.9698, Longitude: 77.7499},
                {CPOManagerUserID: 9, GridLocationID: "GRID002", OperatorID: "CHARGEZONE", Name: "Andheri Station Hub", City: "Mumbai", Country: "India", Latitude: 19.1197, Longitude: 72.8464},
                {CPOManagerUserID: 9, GridLocationID: "GRID002", OperatorID: "CHARGEZONE", Name: "Connaught Place Station", City: "Delhi", Country: "India", Latitude: 28.6328, Longitude: 77.2197},
                {CPOManagerUserID: 9, GridLocationID: "GRID002", OperatorID: "STATIQ", Name: "Gurgaon Cyber Hub", City: "Gurgaon", Country: "India", Latitude: 28.4943, Longitude: 77.0887},
                {CPOManagerUserID: 2, GridLocationID: "GRID001", OperatorID: "ATHER", Name: "Indiranagar Quick Charge", City: "Bangalore", Country: "India", Latitude: 12.9784, Longitude: 77.6408},
                {CPOManagerUserID: 2, GridLocationID: "GRID002", OperatorID: "TATAPOWER", Name: "Powai Lake Station", City: "Mumbai", Country: "India", Latitude: 19.1176, Longitude: 72.9060},
                {CPOManagerUserID: 2, GridLocationID: "GRID001", OperatorID: "STATIQ", Name: "Electronic City Phase 1", City: "Bangalore", Country: "India", Latitude: 12.8456, Longitude: 77.6603},
                {CPOManagerUserID: 9, GridLocationID: "GRID002", OperatorID: "CHARGEZONE", Name: "Nehru Place Hub", City: "Delhi", Country: "India", Latitude: 28.5491, Longitude: 77.2533},
                {CPOManagerUserID: 2, GridLocationID: "GRID001", OperatorID: "STATIQ", Name: "Koramangala Forum", City: "Bangalore", Country: "India", Latitude: 12.9352, Longitude: 77.6245},
                {CPOManagerUserID: 9, GridLocationID: "GRID002", OperatorID: "CHARGEZONE", Name: "Noida Sector 62", City: "Noida", Country: "India", Latitude: 28.6270, Longitude: 77.3650},
                {CPOManagerUserID: 9, GridLocationID: "GRID002", OperatorID: "TATAPOWER", Name: "Bandra Worli Sea Link", City: "Mumbai", Country: "India", Latitude: 19.0440, Longitude: 72.8210},
                {CPOManagerUserID: 2, GridLocationID: "GRID001", OperatorID: "STATIQ", Name: "MG Road Metro Station", City: "Bangalore", Country: "India", Latitude: 12.9756, Longitude: 77.6068},
                {CPOManagerUserID: 9, GridLocationID: "GRID002", OperatorID: "CHARGEZONE", Name: "Dwarka Expressway Hub", City: "Delhi", Country: "India", Latitude: 28.5568, Longitude: 77.0501},
                {CPOManagerUserID: 9, GridLocationID: "GRID002", OperatorID: "TATAPOWER", Name: "Hinjewadi IT Park", City: "Pune", Country: "India", Latitude: 18.5913, Longitude: 73.7389},
                {CPOManagerUserID: 9, GridLocationID: "GRID002", OperatorID: "TATAPOWER", Name: "Kharadi EON Free Zone", City: "Pune", Country: "India", Latitude: 18.5530, Longitude: 73.9457},
                {CPOManagerUserID: 9, GridLocationID: "GRID002", OperatorID: "CHARGEZONE", Name: "Salt Lake Sector V", City: "Kolkata", Country: "India", Latitude: 22.5726, Longitude: 88.4345},
                {CPOManagerUserID: 9, GridLocationID: "GRID001", OperatorID: "STATIQ", Name: "Marathahalli Bridge Hub", City: "Bangalore", Country: "India", Latitude: 12.9591, Longitude: 77.6974},
                {CPOManagerUserID: 9, GridLocationID: "GRID002", OperatorID: "CHARGEZONE", Name: "HITEC City Hyderabad", City: "Hyderabad", Country: "India", Latitude: 17.4474, Longitude: 78.3762},
                {CPOManagerUserID: 9, GridLocationID: "GRID002", OperatorID: "TATAPOWER", Name: "Anna Nagar Station", City: "Chennai", Country: "India", Latitude: 13.0850, Longitude: 80.2101},
                {CPOManagerUserID: 9, GridLocationID: "GRID002", OperatorID: "TATAPOWER", Name: "Jubilee Hills Hub", City: "Hyderabad", Country: "India", Latitude: 17.4318, Longitude: 78.4073},
                {CPOManagerUserID: 9, GridLocationID: "GRID002", OperatorID: "CHARGEZONE", Name: "Guindy Industrial Estate", City: "Chennai", Country: "India", Latitude: 13.0067, Longitude: 80.2206},
        }
        if err := db.Create(&locations).Error; err != nil {
                log.Printf("Error seeding CPO locations: %v", err)
        }
}

func seedCPOTariffs(db *gorm.DB) {
        now := time.Now()
        endDate := now.AddDate(1, 0, 0)

        energySources := []string{"ES001", "ES002", "ES003"}
        basePrices := []float64{8.00, 10.00, 12.00, 14.00, 9.50, 11.00, 13.00, 7.50}

        var tariffs []models.CPOTariff
        for i := 1; i <= 28; i++ {
                createdBy := int64(2)
                if i%3 == 0 {
                        createdBy = 9
                }
                tariffs = append(tariffs, models.CPOTariff{
                        ID:              fmt.Sprintf("CT%03d", i),
                        LocationID:      fmt.Sprintf("%d", i),
                        EnergySourceID:  energySources[i%len(energySources)],
                        BasePricePerKwh: basePrices[i%len(basePrices)],
                        Currency:        "INR",
                        StartDate:       &now,
                        EndDate:         &endDate,
                        CreatedBy:       createdBy,
                })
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

        energySources := []string{"ES001", "ES002", "ES003"}
        statuses := []string{"available", "available", "available", "occupied", "available", "out_of_service"}
        evseIdx := 11
        for locID := 5; locID <= 28; locID++ {
                numEVSEs := 2 + (locID % 3)
                for j := 0; j < numEVSEs; j++ {
                        status := statuses[(locID+j)%len(statuses)]
                        evses = append(evses, models.EVSE{
                                ID:             fmt.Sprintf("EVSE%03d", evseIdx),
                                LocationID:     fmt.Sprintf("%d", locID),
                                EnergySourceID: energySources[(locID+j)%len(energySources)],
                                Status:         status,
                        })
                        evseIdx++
                }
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

        type connSpec struct {
                connType string
                powerKw  float64
        }
        connTypes := []connSpec{
                {"CCS2", 50.0},
                {"Type2", 22.0},
                {"CHAdeMO", 50.0},
                {"CCS2", 60.0},
                {"Type2", 7.4},
                {"CCS2", 150.0},
        }
        statuses := []string{"available", "available", "available", "occupied", "available", "out_of_service"}

        connIdx := 15
        evseIdx := 11
        for locID := 5; locID <= 28; locID++ {
                tariffID := fmt.Sprintf("CT%03d", locID)
                numEVSEs := 2 + (locID % 3)
                for j := 0; j < numEVSEs; j++ {
                        evseID := fmt.Sprintf("EVSE%03d", evseIdx)
                        numConns := 1 + (evseIdx % 2)
                        for k := 0; k < numConns; k++ {
                                spec := connTypes[(evseIdx+k)%len(connTypes)]
                                status := statuses[(locID+j+k)%len(statuses)]
                                connectors = append(connectors, models.Connector{
                                        ID:            fmt.Sprintf("CON%03d", connIdx),
                                        EVSEID:        evseID,
                                        ConnectorType: spec.connType,
                                        PowerKw:       spec.powerKw,
                                        Status:        status,
                                        TariffID:      tariffID,
                                })
                                connIdx++
                        }
                        evseIdx++
                }
        }
        if err := db.Create(&connectors).Error; err != nil {
                log.Printf("Error seeding connectors: %v", err)
        }
}

func seedBookings(db *gorm.DB) {
        vehicleIDs := buildVehicleIDMap(db)
        now := time.Now()

        newBooking := func(id string, userID int64, vhCode, connectorID string, offset time.Duration, status string) *models.Booking {
                vID, ok := vehicleIDs[vhCode]
                if !ok || vID == nil {
                        log.Printf("Skipping booking %s: vehicle code %s not found", id, vhCode)
                        return nil
                }
                return &models.Booking{
                        ID:          id,
                        UserID:      userID,
                        VehicleID:   *vID,
                        ConnectorID: connectorID,
                        BookingTime: now.Add(offset),
                        Status:      status,
                }
        }

        var bookings []models.Booking
        if b := newBooking("BK001", 4, "VH009", "CON004", -2*time.Hour, "active"); b != nil {
                bookings = append(bookings, *b)
        }
        if b := newBooking("BK002", 5, "VH010", "CON008", -1*time.Hour, "active"); b != nil {
                bookings = append(bookings, *b)
        }
        if b := newBooking("BK003", 6, "VH011", "CON011", -30*time.Minute, "active"); b != nil {
                bookings = append(bookings, *b)
        }
        if b := newBooking("BK004", 7, "VH001", "CON001", 1*time.Hour, "pending"); b != nil {
                bookings = append(bookings, *b)
        }
        if b := newBooking("BK005", 4, "VH006", "CON006", -20*time.Minute, "active"); b != nil {
                bookings = append(bookings, *b)
        }
        if b := newBooking("BK006", 5, "VH007", "CON009", -15*time.Minute, "active"); b != nil {
                bookings = append(bookings, *b)
        }
        for _, b := range bookings {
                var existing models.Booking
                if err := silentDB(db).First(&existing, "id = ?", b.ID).Error; err == nil {
                        db.Model(&existing).Updates(b)
                } else {
                        db.Create(&b)
                }
        }
}

func seedSessions(db *gorm.DB) {
        vehicleIDs := buildVehicleIDMap(db)
        now := time.Now()

        newSession := func(
                id, bookingID, vhCode, connectorID, fleetID, stationName, estCompletion, sessionType, status string,
                userID int64,
                startOffset, endOffset *time.Duration,
                chargingRateKw, kwh, totalCost float64,
                carbonSaved float64,
        ) *models.Session {
                vID, ok := vehicleIDs[vhCode]
                if !ok || vID == nil {
                        log.Printf("Skipping session %s: vehicle code %s not found", id, vhCode)
                        return nil
                }

                s := &models.Session{
                        ID:                  id,
                        BookingID:           bookingID,
                        ConnectorID:         connectorID,
                        UserID:              userID,
                        FleetID:             fleetID,
                        VehicleID:           *vID,
                        ChargingRateKw:      chargingRateKw,
                        EstimatedCompletion: estCompletion,
                        StationName:         stationName,
                        Kwh:                 kwh,
                        TotalCost:           totalCost,
                        SessionType:         sessionType,
                        Status:              status,
                        CarbonSavedKg:       carbonSaved,
                }
                // CreditsEarned set below by caller where needed

                if startOffset != nil {
                        s.StartTime = now.Add(*startOffset)
                }
                if endOffset != nil {
                        s.EndTime = timePtr(now.Add(*endOffset))
                }

                return s
        }

        var sessions []models.Session

        // Find one primary vehicle ID for demo user ID 4, if available, using existing VH001 mapping as a base.
        var demoVehicleID *uint
        if baseID, ok := vehicleIDs["VH001"]; ok && baseID != nil {
                // Verify that this vehicle is actually owned by user 4; if not, fall back to any vehicle with user_id=4.
                var v models.Vehicle
                if err := silentDB(db).First(&v, "id = ? AND driver_id = ?", *baseID, 4).Error; err == nil {
                        demoVehicleID = baseID
                }
        }
        if demoVehicleID == nil {
                var v models.Vehicle
                if err := silentDB(db).First(&v, "driver_id = ?", 4).Error; err == nil {
                        id := v.ID
                        demoVehicleID = &id
                }
        }

        oneHourAgo := -1 * time.Hour
        twoHoursAgo := -2 * time.Hour
        thirtyMinAgo := -30 * time.Minute
        fortyEightHoursAgo := -48 * time.Hour
        fortySixHoursAgo := -46 * time.Hour
        twentyMinAgo := -20 * time.Minute
        fifteenMinAgo := -15 * time.Minute
        nineDaysAgo := -9 * 24 * time.Hour
        nineDaysMinusOneHour := -(9*24 - 1) * time.Hour
        elevenDaysAgo := -11 * 24 * time.Hour
        elevenDaysMinusOneHour := -(11*24 - 1) * time.Hour
        fiveDaysAgo := -5 * 24 * time.Hour
        fiveDaysMinusOneHour := -(5*24 - 1) * time.Hour
        thirteenDaysAgo := -13 * 24 * time.Hour
        thirteenDaysMinusOneHour := -(13*24 - 1) * time.Hour

        // For the very first session (active, user 4), bind to the demo vehicle if we have one,
        // otherwise keep the original VH002 mapping.
        if demoVehicleID != nil {
                s := &models.Session{
                        ID:                  "SES001",
                        BookingID:           "BK001",
                        ConnectorID:         "CON004",
                        UserID:              4,
                        FleetID:             "FLEET001",
                        VehicleID:           *demoVehicleID,
                        StationName:         "Statiq Koramangala Hub",
                        EstimatedCompletion: "25 min",
                        SessionType:         "CHARGING",
                        Status:              "active",
                        ChargingRateKw:      7.4,
                        Kwh:                 18.5,
                        TotalCost:           180.0,
                        CarbonSavedKg:       0,
                }
                s.StartTime = now.Add(oneHourAgo)
                sessions = append(sessions, *s)
        } else if s := newSession("SES001", "BK001", "VH002", "CON004", "FLEET001", "Statiq Koramangala Hub", "25 min", "CHARGING", "active", 4, &oneHourAgo, nil, 7.4, 18.5, 180.0, 0); s != nil {
                sessions = append(sessions, *s)
        }
        if s := newSession("SES002", "BK002", "VH004", "CON008", "FLEET001", "Tata Power HSR Layout", "Complete", "CHARGING", "completed", 5, &twoHoursAgo, &fifteenMinAgo, 0, 42.0, 420.0, 0); s != nil {
                sessions = append(sessions, *s)
        }
        if s := newSession("SES003", "BK003", "VH003", "CON011", "FLEET001", "Ather Grid Indiranagar", "45 min", "CHARGING", "active", 6, &thirtyMinAgo, nil, 22.0, 5.2, 85.0, 0); s != nil {
                sessions = append(sessions, *s)
        }
        if s := newSession("SES004", "", "VH001", "CON006", "FLEET001", "Statiq Koramangala Hub", "Finished", "CHARGING", "completed", 4, &fortyEightHoursAgo, &fortySixHoursAgo, 0, 25.0, 200.0, 0); s != nil {
                sessions = append(sessions, *s)
        }
        if s := newSession("SES005", "BK005", "VH006", "CON006", "FLEET001", "Tata Power MG Road", "55 min", "CHARGING", "active", 4, &twentyMinAgo, nil, 50.0, 3.8, 45.0, 0); s != nil {
                sessions = append(sessions, *s)
        }
        if s := newSession("SES006", "BK006", "VH007", "CON009", "FLEET001", "ChargeZone Whitefield", "40 min", "CHARGING", "active", 5, &fifteenMinAgo, nil, 22.0, 6.1, 72.0, 0); s != nil {
                sessions = append(sessions, *s)
        }

        // Additional history for VH001 — spread across current and prior 7-day windows
        if s := newSession("SES-VH001-H1", "", "VH001", "CON001", "FLEET001", "Statiq Koramangala Hub", "", "CHARGING", "completed", 4, &nineDaysAgo, &nineDaysMinusOneHour, 0, 25.5, 306.0, 5.1); s != nil {
                sessions = append(sessions, *s)
        }
        if s := newSession("SES-VH001-H2", "", "VH001", "CON006", "FLEET001", "Tata Power HSR Layout", "", "CHARGING", "completed", 4, &elevenDaysAgo, &elevenDaysMinusOneHour, 0, 18.2, 218.4, 3.6); s != nil {
                sessions = append(sessions, *s)
        }
        if s := newSession("SES-VH001-H3", "", "VH001", "CON009", "FLEET001", "ChargeZone Whitefield", "", "CHARGING", "completed", 4, &fiveDaysAgo, &fiveDaysMinusOneHour, 0, 22.0, 264.0, 4.4); s != nil {
                sessions = append(sessions, *s)
        }
        if s := newSession("SES-VH001-H4", "", "VH001", "CON001", "FLEET001", "Statiq Koramangala Hub", "", "CHARGING", "completed", 4, &thirteenDaysAgo, &thirteenDaysMinusOneHour, 0, 12.8, 153.6, 2.5); s != nil {
                sessions = append(sessions, *s)
        }

        // Historical sessions spread across last 30 days for chart data
        type histEntry struct {
                id      string
                vh      string
                conn    string
                station string
                userID  int64
                daysAgo float64
                durH    float64
                kwh     float64
                cost    float64
                carbon  float64
        }
        histSessions := []histEntry{
                // Uniform ~1 session/day; kWh balanced across 7-day windows for ~15-25% comparisons
                // Note: Additional SES004 (~2d ago), SES-VH001-H1 (~9d), H2 (~11d), H3 (~5d), H4 (~13d) exist outside this array
                // Days 1-7: Low-eff vehicles — kWh ~20 avg to match prior window density
                {"SES-H01", "VH001", "CON004", "Statiq Koramangala Hub", 4, 1, 1.5, 20.0, 240.0, 3.3},
                {"SES-H02", "VH008", "CON009", "ChargeZone Whitefield", 5, 2, 2.0, 22.0, 264.0, 3.7},
                {"SES-H03", "VH005", "CON011", "Ather Grid Indiranagar", 6, 3, 2.0, 24.0, 288.0, 4.0},
                {"SES-H04", "VH006", "CON001", "Statiq Koramangala Hub", 4, 4, 1.5, 18.0, 216.0, 3.0},
                {"SES-H05", "VH001", "CON008", "Tata Power HSR Layout", 5, 5, 1.0, 20.0, 240.0, 3.3},
                {"SES-H06", "VH008", "CON006", "Tata Power MG Road", 4, 6, 1.5, 22.0, 264.0, 3.7},
                {"SES-H07", "VH005", "CON004", "Statiq Koramangala Hub", 7, 7, 2.5, 24.0, 288.0, 4.0},
                // Days 8-14: Mid-eff vehicles — kWh ~20 avg
                {"SES-H08", "VH004", "CON006", "Tata Power MG Road", 4, 8, 2.0, 22.0, 264.0, 4.4},
                {"SES-H09", "VH003", "CON008", "Tata Power HSR Layout", 6, 9, 1.0, 18.0, 216.0, 3.0},
                {"SES-H10", "VH004", "CON009", "ChargeZone Whitefield", 5, 10, 1.5, 20.0, 240.0, 4.0},
                {"SES-H11", "VH001", "CON001", "Statiq Koramangala Hub", 4, 11, 2.0, 22.0, 264.0, 3.7},
                {"SES-H12", "VH003", "CON004", "Statiq Koramangala Hub", 5, 12, 1.0, 18.0, 216.0, 3.0},
                {"SES-H13", "VH007", "CON011", "Ather Grid Indiranagar", 5, 13, 2.0, 22.0, 264.0, 4.4},
                {"SES-H14", "VH004", "CON008", "Tata Power HSR Layout", 4, 14, 1.5, 20.0, 240.0, 3.6},
                // Days 15-21: High-eff vehicles (VH002=8.4, VH007=8.8, VH003=7.8)
                {"SES-H15", "VH002", "CON001", "Statiq Koramangala Hub", 4, 15, 1.5, 28.0, 336.0, 5.6},
                {"SES-H16", "VH007", "CON004", "Statiq Koramangala Hub", 5, 16, 2.0, 32.0, 384.0, 6.4},
                {"SES-H17", "VH002", "CON008", "Tata Power HSR Layout", 4, 17, 1.0, 18.0, 216.0, 3.6},
                {"SES-H18", "VH007", "CON011", "Ather Grid Indiranagar", 4, 18, 1.5, 25.0, 300.0, 5.0},
                {"SES-H19", "VH003", "CON006", "Tata Power MG Road", 6, 19, 2.0, 26.0, 312.0, 5.2},
                {"SES-H20", "VH002", "CON009", "ChargeZone Whitefield", 5, 20, 1.5, 22.0, 264.0, 4.4},
                {"SES-H21", "VH007", "CON001", "Statiq Koramangala Hub", 7, 21, 2.5, 38.0, 456.0, 7.6},
                // Days 22-30: Mixed vehicles
                {"SES-H22", "VH002", "CON004", "Statiq Koramangala Hub", 7, 22, 1.0, 15.0, 180.0, 3.0},
                {"SES-H23", "VH007", "CON008", "Tata Power HSR Layout", 4, 23, 1.5, 20.0, 240.0, 4.0},
                {"SES-H24", "VH003", "CON011", "Ather Grid Indiranagar", 5, 24, 2.0, 30.0, 360.0, 6.0},
                {"SES-H25", "VH002", "CON006", "Tata Power MG Road", 4, 25, 1.5, 24.0, 288.0, 4.8},
                {"SES-H26", "VH006", "CON009", "ChargeZone Whitefield", 4, 26, 2.0, 28.0, 336.0, 5.6},
                {"SES-H27", "VH003", "CON001", "Statiq Koramangala Hub", 6, 27, 1.5, 22.0, 264.0, 4.4},
                {"SES-H28", "VH005", "CON004", "Statiq Koramangala Hub", 5, 28, 2.0, 26.0, 312.0, 5.2},
                {"SES-H29", "VH004", "CON008", "Tata Power HSR Layout", 7, 29, 1.0, 12.0, 144.0, 2.4},
                {"SES-H30", "VH008", "CON011", "Ather Grid Indiranagar", 7, 30, 2.5, 35.0, 420.0, 7.0},
                // Days 31-60: Prior-30-day window — same density (~1/day) for ~15-25% comparison
                {"SES-H31", "VH001", "CON001", "Statiq Koramangala Hub", 4, 31, 1.5, 24.0, 288.0, 4.8},
                {"SES-H32", "VH004", "CON008", "Tata Power HSR Layout", 5, 32, 2.0, 28.0, 336.0, 5.6},
                {"SES-H33", "VH002", "CON011", "Ather Grid Indiranagar", 6, 33, 1.5, 22.0, 264.0, 4.4},
                {"SES-H34", "VH008", "CON006", "Tata Power MG Road", 7, 34, 1.0, 15.0, 180.0, 3.0},
                {"SES-H35", "VH003", "CON004", "Statiq Koramangala Hub", 4, 35, 2.0, 30.0, 360.0, 6.0},
                {"SES-H36", "VH005", "CON009", "ChargeZone Whitefield", 5, 36, 1.5, 20.0, 240.0, 4.0},
                {"SES-H37", "VH007", "CON001", "Statiq Koramangala Hub", 4, 37, 2.5, 32.0, 384.0, 6.4},
                {"SES-H38", "VH006", "CON008", "Tata Power HSR Layout", 6, 38, 1.0, 12.0, 144.0, 2.4},
                {"SES-H39", "VH001", "CON011", "Ather Grid Indiranagar", 7, 39, 1.5, 25.0, 300.0, 5.0},
                {"SES-H40", "VH004", "CON006", "Tata Power MG Road", 5, 40, 2.0, 26.0, 312.0, 5.2},
                {"SES-H41", "VH002", "CON004", "Statiq Koramangala Hub", 4, 41, 1.5, 18.0, 216.0, 3.6},
                {"SES-H42", "VH003", "CON009", "ChargeZone Whitefield", 6, 42, 2.0, 24.0, 288.0, 4.8},
                {"SES-H43", "VH008", "CON001", "Statiq Koramangala Hub", 7, 43, 1.0, 16.0, 192.0, 3.2},
                {"SES-H44", "VH005", "CON008", "Tata Power HSR Layout", 4, 44, 1.5, 22.0, 264.0, 4.4},
                {"SES-H45", "VH007", "CON011", "Ather Grid Indiranagar", 5, 45, 2.0, 28.0, 336.0, 5.6},
                {"SES-H46", "VH006", "CON004", "Statiq Koramangala Hub", 4, 46, 1.5, 20.0, 240.0, 4.0},
                {"SES-H47", "VH001", "CON006", "Tata Power MG Road", 5, 47, 1.0, 14.0, 168.0, 2.8},
                {"SES-H48", "VH004", "CON011", "Ather Grid Indiranagar", 6, 48, 2.0, 26.0, 312.0, 5.2},
                {"SES-H49", "VH002", "CON008", "Tata Power HSR Layout", 7, 49, 1.5, 22.0, 264.0, 4.4},
                {"SES-H50", "VH003", "CON001", "Statiq Koramangala Hub", 4, 50, 2.0, 28.0, 336.0, 5.6},
                {"SES-H51", "VH008", "CON009", "ChargeZone Whitefield", 5, 51, 1.0, 12.0, 144.0, 2.4},
                {"SES-H52", "VH005", "CON004", "Statiq Koramangala Hub", 6, 52, 1.5, 20.0, 240.0, 4.0},
                {"SES-H53", "VH007", "CON006", "Tata Power MG Road", 4, 53, 2.0, 30.0, 360.0, 6.0},
                {"SES-H54", "VH006", "CON011", "Ather Grid Indiranagar", 7, 54, 1.5, 18.0, 216.0, 3.6},
                {"SES-H55", "VH001", "CON008", "Tata Power HSR Layout", 5, 55, 1.0, 15.0, 180.0, 3.0},
                {"SES-H56", "VH004", "CON001", "Statiq Koramangala Hub", 4, 56, 2.0, 25.0, 300.0, 5.0},
                {"SES-H57", "VH002", "CON009", "ChargeZone Whitefield", 6, 57, 1.5, 22.0, 264.0, 4.4},
                {"SES-H58", "VH003", "CON006", "Tata Power MG Road", 7, 58, 2.0, 24.0, 288.0, 4.8},
                {"SES-H59", "VH008", "CON004", "Statiq Koramangala Hub", 5, 59, 1.0, 10.0, 120.0, 2.0},
                {"SES-H60", "VH005", "CON011", "Ather Grid Indiranagar", 4, 60, 1.5, 20.0, 240.0, 4.0},
                // Days 61-90: Older sessions for current 90-day window
                {"SES-H61", "VH007", "CON008", "Tata Power HSR Layout", 6, 61, 2.0, 28.0, 336.0, 5.6},
                {"SES-H62", "VH006", "CON001", "Statiq Koramangala Hub", 7, 62, 1.5, 22.0, 264.0, 4.4},
                {"SES-H63", "VH001", "CON009", "ChargeZone Whitefield", 4, 63, 1.0, 16.0, 192.0, 3.2},
                {"SES-H64", "VH004", "CON006", "Tata Power MG Road", 5, 64, 2.0, 26.0, 312.0, 5.2},
                {"SES-H65", "VH002", "CON004", "Statiq Koramangala Hub", 6, 65, 1.5, 20.0, 240.0, 4.0},
                {"SES-H66", "VH003", "CON011", "Ather Grid Indiranagar", 4, 66, 2.0, 30.0, 360.0, 6.0},
                {"SES-H67", "VH008", "CON008", "Tata Power HSR Layout", 7, 67, 1.0, 14.0, 168.0, 2.8},
                {"SES-H68", "VH005", "CON001", "Statiq Koramangala Hub", 5, 68, 1.5, 22.0, 264.0, 4.4},
                {"SES-H69", "VH007", "CON009", "ChargeZone Whitefield", 4, 69, 2.0, 28.0, 336.0, 5.6},
                {"SES-H70", "VH006", "CON006", "Tata Power MG Road", 6, 70, 1.5, 18.0, 216.0, 3.6},
                {"SES-H71", "VH002", "CON001", "Statiq Koramangala Hub", 4, 71, 2.0, 30.0, 360.0, 6.0},
                {"SES-H72", "VH001", "CON004", "Statiq Koramangala Hub", 5, 72, 1.5, 25.0, 300.0, 5.0},
                {"SES-H73", "VH004", "CON008", "Tata Power HSR Layout", 4, 73, 2.0, 28.0, 336.0, 5.6},
                {"SES-H74", "VH003", "CON011", "Ather Grid Indiranagar", 6, 74, 1.5, 22.0, 264.0, 4.4},
                {"SES-H75", "VH005", "CON006", "Tata Power MG Road", 5, 75, 2.0, 32.0, 384.0, 6.4},
                {"SES-H76", "VH008", "CON009", "ChargeZone Whitefield", 4, 76, 1.0, 18.0, 216.0, 3.6},
                {"SES-H77", "VH007", "CON001", "Statiq Koramangala Hub", 7, 77, 2.5, 38.0, 456.0, 7.6},
                {"SES-H78", "VH006", "CON004", "Statiq Koramangala Hub", 5, 78, 2.0, 26.0, 312.0, 5.2},
                {"SES-H79", "VH002", "CON008", "Tata Power HSR Layout", 4, 79, 1.5, 20.0, 240.0, 4.0},
                {"SES-H80", "VH003", "CON011", "Ather Grid Indiranagar", 6, 80, 2.0, 28.0, 336.0, 5.6},
                {"SES-H81", "VH001", "CON006", "Tata Power MG Road", 4, 81, 1.0, 15.0, 180.0, 3.0},
                {"SES-H82", "VH004", "CON001", "Statiq Koramangala Hub", 5, 82, 2.0, 25.0, 300.0, 5.0},
                {"SES-H83", "VH005", "CON009", "ChargeZone Whitefield", 6, 83, 1.5, 22.0, 264.0, 4.4},
                {"SES-H84", "VH008", "CON004", "Statiq Koramangala Hub", 7, 84, 1.0, 14.0, 168.0, 2.8},
                {"SES-H85", "VH007", "CON011", "Ather Grid Indiranagar", 4, 85, 2.0, 26.0, 312.0, 5.2},
                {"SES-H86", "VH006", "CON008", "Tata Power HSR Layout", 5, 86, 1.5, 20.0, 240.0, 4.0},
                {"SES-H87", "VH002", "CON006", "Tata Power MG Road", 6, 87, 2.0, 28.0, 336.0, 5.6},
                {"SES-H88", "VH003", "CON001", "Statiq Koramangala Hub", 4, 88, 1.5, 22.0, 264.0, 4.4},
                {"SES-H89", "VH001", "CON009", "ChargeZone Whitefield", 7, 89, 1.0, 12.0, 144.0, 2.4},
                {"SES-H90", "VH004", "CON008", "Tata Power HSR Layout", 5, 90, 2.0, 26.0, 312.0, 5.2},
                // Days 91-180: Prior-90-day window — same density for realistic ~15-20% comparison
                {"SES-P01", "VH002", "CON001", "Statiq Koramangala Hub", 4, 91, 1.5, 22.0, 264.0, 4.4},
                {"SES-P02", "VH003", "CON008", "Tata Power HSR Layout", 5, 92, 2.0, 28.0, 336.0, 5.6},
                {"SES-P03", "VH007", "CON006", "Tata Power MG Road", 6, 93, 1.5, 24.0, 288.0, 4.8},
                {"SES-P04", "VH001", "CON004", "Statiq Koramangala Hub", 4, 94, 1.0, 14.0, 168.0, 2.8},
                {"SES-P05", "VH004", "CON011", "Ather Grid Indiranagar", 7, 95, 2.0, 26.0, 312.0, 5.2},
                {"SES-P06", "VH005", "CON009", "ChargeZone Whitefield", 5, 96, 1.5, 20.0, 240.0, 4.0},
                {"SES-P07", "VH006", "CON001", "Statiq Koramangala Hub", 4, 97, 2.0, 18.0, 216.0, 3.6},
                {"SES-P08", "VH008", "CON004", "Statiq Koramangala Hub", 6, 98, 1.0, 10.0, 120.0, 2.0},
                {"SES-P09", "VH002", "CON006", "Tata Power MG Road", 7, 99, 1.5, 22.0, 264.0, 4.4},
                {"SES-P10", "VH003", "CON008", "Tata Power HSR Layout", 5, 100, 2.0, 26.0, 312.0, 5.2},
                {"SES-P11", "VH007", "CON011", "Ather Grid Indiranagar", 4, 101, 1.5, 24.0, 288.0, 4.8},
                {"SES-P12", "VH001", "CON009", "ChargeZone Whitefield", 6, 102, 1.0, 12.0, 144.0, 2.4},
                {"SES-P13", "VH004", "CON001", "Statiq Koramangala Hub", 7, 103, 2.0, 28.0, 336.0, 5.6},
                {"SES-P14", "VH005", "CON004", "Statiq Koramangala Hub", 5, 104, 1.5, 20.0, 240.0, 4.0},
                {"SES-P15", "VH006", "CON008", "Tata Power HSR Layout", 4, 105, 2.0, 22.0, 264.0, 4.4},
                {"SES-P16", "VH008", "CON006", "Tata Power MG Road", 6, 106, 1.0, 14.0, 168.0, 2.8},
                {"SES-P17", "VH002", "CON011", "Ather Grid Indiranagar", 4, 107, 1.5, 22.0, 264.0, 4.4},
                {"SES-P18", "VH003", "CON009", "ChargeZone Whitefield", 7, 108, 2.0, 30.0, 360.0, 6.0},
                {"SES-P19", "VH007", "CON001", "Statiq Koramangala Hub", 5, 109, 1.5, 24.0, 288.0, 4.8},
                {"SES-P20", "VH001", "CON004", "Statiq Koramangala Hub", 4, 110, 1.0, 15.0, 180.0, 3.0},
                {"SES-P21", "VH004", "CON008", "Tata Power HSR Layout", 6, 111, 2.0, 26.0, 312.0, 5.2},
                {"SES-P22", "VH005", "CON006", "Tata Power MG Road", 7, 112, 1.5, 20.0, 240.0, 4.0},
                {"SES-P23", "VH006", "CON011", "Ather Grid Indiranagar", 5, 113, 2.0, 18.0, 216.0, 3.6},
                {"SES-P24", "VH008", "CON001", "Statiq Koramangala Hub", 4, 114, 1.0, 12.0, 144.0, 2.4},
                {"SES-P25", "VH002", "CON004", "Statiq Koramangala Hub", 6, 115, 1.5, 22.0, 264.0, 4.4},
                {"SES-P26", "VH003", "CON009", "ChargeZone Whitefield", 7, 116, 2.0, 28.0, 336.0, 5.6},
                {"SES-P27", "VH007", "CON008", "Tata Power HSR Layout", 4, 117, 1.5, 24.0, 288.0, 4.8},
                {"SES-P28", "VH001", "CON006", "Tata Power MG Road", 5, 118, 1.0, 14.0, 168.0, 2.8},
                {"SES-P29", "VH004", "CON011", "Ather Grid Indiranagar", 6, 119, 2.0, 26.0, 312.0, 5.2},
                {"SES-P30", "VH005", "CON001", "Statiq Koramangala Hub", 4, 120, 1.5, 20.0, 240.0, 4.0},
                {"SES-P31", "VH006", "CON004", "Statiq Koramangala Hub", 7, 121, 2.0, 18.0, 216.0, 3.6},
                {"SES-P32", "VH008", "CON008", "Tata Power HSR Layout", 5, 122, 1.0, 10.0, 120.0, 2.0},
                {"SES-P33", "VH002", "CON006", "Tata Power MG Road", 4, 123, 1.5, 22.0, 264.0, 4.4},
                {"SES-P34", "VH003", "CON011", "Ather Grid Indiranagar", 6, 124, 2.0, 26.0, 312.0, 5.2},
                {"SES-P35", "VH007", "CON009", "ChargeZone Whitefield", 7, 125, 1.5, 24.0, 288.0, 4.8},
                {"SES-P36", "VH001", "CON001", "Statiq Koramangala Hub", 5, 126, 1.0, 14.0, 168.0, 2.8},
                {"SES-P37", "VH004", "CON004", "Statiq Koramangala Hub", 4, 127, 2.0, 28.0, 336.0, 5.6},
                {"SES-P38", "VH005", "CON008", "Tata Power HSR Layout", 6, 128, 1.5, 20.0, 240.0, 4.0},
                {"SES-P39", "VH006", "CON006", "Tata Power MG Road", 7, 129, 2.0, 18.0, 216.0, 3.6},
                {"SES-P40", "VH008", "CON011", "Ather Grid Indiranagar", 5, 130, 1.0, 10.0, 120.0, 2.0},
                {"SES-P41", "VH002", "CON009", "ChargeZone Whitefield", 4, 131, 1.5, 22.0, 264.0, 4.4},
                {"SES-P42", "VH003", "CON001", "Statiq Koramangala Hub", 6, 132, 2.0, 28.0, 336.0, 5.6},
                {"SES-P43", "VH007", "CON004", "Statiq Koramangala Hub", 7, 133, 1.5, 24.0, 288.0, 4.8},
                {"SES-P44", "VH001", "CON008", "Tata Power HSR Layout", 5, 134, 1.0, 14.0, 168.0, 2.8},
                {"SES-P45", "VH004", "CON006", "Tata Power MG Road", 4, 135, 2.0, 26.0, 312.0, 5.2},
                {"SES-P46", "VH005", "CON011", "Ather Grid Indiranagar", 6, 136, 1.5, 20.0, 240.0, 4.0},
                {"SES-P47", "VH006", "CON009", "ChargeZone Whitefield", 7, 137, 2.0, 18.0, 216.0, 3.6},
                {"SES-P48", "VH008", "CON001", "Statiq Koramangala Hub", 5, 138, 1.0, 10.0, 120.0, 2.0},
                {"SES-P49", "VH002", "CON004", "Statiq Koramangala Hub", 4, 139, 1.5, 22.0, 264.0, 4.4},
                {"SES-P50", "VH003", "CON008", "Tata Power HSR Layout", 6, 140, 2.0, 28.0, 336.0, 5.6},
                {"SES-P51", "VH007", "CON006", "Tata Power MG Road", 7, 141, 1.5, 24.0, 288.0, 4.8},
                {"SES-P52", "VH001", "CON011", "Ather Grid Indiranagar", 5, 142, 1.0, 14.0, 168.0, 2.8},
                {"SES-P53", "VH004", "CON001", "Statiq Koramangala Hub", 4, 143, 2.0, 26.0, 312.0, 5.2},
                {"SES-P54", "VH005", "CON004", "Statiq Koramangala Hub", 6, 144, 1.5, 20.0, 240.0, 4.0},
                {"SES-P55", "VH006", "CON008", "Tata Power HSR Layout", 7, 145, 2.0, 22.0, 264.0, 4.4},
                {"SES-P56", "VH008", "CON006", "Tata Power MG Road", 5, 146, 1.0, 14.0, 168.0, 2.8},
                {"SES-P57", "VH002", "CON011", "Ather Grid Indiranagar", 4, 147, 1.5, 22.0, 264.0, 4.4},
                {"SES-P58", "VH003", "CON009", "ChargeZone Whitefield", 6, 148, 2.0, 28.0, 336.0, 5.6},
                {"SES-P59", "VH007", "CON001", "Statiq Koramangala Hub", 7, 149, 1.5, 24.0, 288.0, 4.8},
                {"SES-P60", "VH001", "CON004", "Statiq Koramangala Hub", 5, 150, 1.0, 15.0, 180.0, 3.0},
                {"SES-P61", "VH004", "CON008", "Tata Power HSR Layout", 4, 151, 2.0, 26.0, 312.0, 5.2},
                {"SES-P62", "VH005", "CON006", "Tata Power MG Road", 6, 152, 1.5, 20.0, 240.0, 4.0},
                {"SES-P63", "VH006", "CON011", "Ather Grid Indiranagar", 7, 153, 2.0, 18.0, 216.0, 3.6},
                {"SES-P64", "VH008", "CON001", "Statiq Koramangala Hub", 5, 154, 1.0, 10.0, 120.0, 2.0},
                {"SES-P65", "VH002", "CON009", "ChargeZone Whitefield", 4, 155, 1.5, 22.0, 264.0, 4.4},
                {"SES-P66", "VH003", "CON004", "Statiq Koramangala Hub", 6, 156, 2.0, 28.0, 336.0, 5.6},
                {"SES-P67", "VH007", "CON008", "Tata Power HSR Layout", 7, 157, 1.5, 24.0, 288.0, 4.8},
                {"SES-P68", "VH001", "CON006", "Tata Power MG Road", 5, 158, 1.0, 14.0, 168.0, 2.8},
                {"SES-P69", "VH004", "CON011", "Ather Grid Indiranagar", 4, 159, 2.0, 26.0, 312.0, 5.2},
                {"SES-P70", "VH005", "CON001", "Statiq Koramangala Hub", 6, 160, 1.5, 20.0, 240.0, 4.0},
                {"SES-P71", "VH006", "CON004", "Statiq Koramangala Hub", 7, 161, 2.0, 18.0, 216.0, 3.6},
                {"SES-P72", "VH008", "CON008", "Tata Power HSR Layout", 5, 162, 1.0, 10.0, 120.0, 2.0},
                {"SES-P73", "VH002", "CON006", "Tata Power MG Road", 4, 163, 1.5, 22.0, 264.0, 4.4},
                {"SES-P74", "VH003", "CON011", "Ather Grid Indiranagar", 6, 164, 2.0, 26.0, 312.0, 5.2},
                {"SES-P75", "VH007", "CON009", "ChargeZone Whitefield", 7, 165, 1.5, 24.0, 288.0, 4.8},
                {"SES-P76", "VH001", "CON001", "Statiq Koramangala Hub", 5, 166, 1.0, 14.0, 168.0, 2.8},
                {"SES-P77", "VH004", "CON004", "Statiq Koramangala Hub", 4, 167, 2.0, 28.0, 336.0, 5.6},
                {"SES-P78", "VH005", "CON008", "Tata Power HSR Layout", 6, 168, 1.5, 20.0, 240.0, 4.0},
                {"SES-P79", "VH006", "CON006", "Tata Power MG Road", 7, 169, 2.0, 18.0, 216.0, 3.6},
                {"SES-P80", "VH008", "CON011", "Ather Grid Indiranagar", 5, 170, 1.0, 10.0, 120.0, 2.0},
        }

        for _, h := range histSessions {
                startOff := -time.Duration(h.daysAgo*24) * time.Hour
                hour := int(h.daysAgo*7)%18 + 5
                startOff += time.Duration(hour) * time.Hour
                endOff := startOff + time.Duration(h.durH*float64(time.Hour))
                s := newSession(h.id, "", h.vh, h.conn, "FLEET001", h.station, "", "CHARGING", "completed", h.userID, &startOff, &endOff, 0, h.kwh, h.cost, h.carbon)
                if s != nil {
                        sessions = append(sessions, *s)
                }
        }

        for _, s := range sessions {
                var existing models.Session
                if err := silentDB(db).First(&existing, "id = ?", s.ID).Error; err == nil {
                        db.Model(&existing).Updates(s)
                } else {
                        if s.BookingID == "" {
                                db.Omit("BookingID").Create(&s)
                        } else {
                                db.Create(&s)
                        }
                }
        }

        // Ensure there is a demo active session for the demo user vehicle (if available),
        // falling back to vehicle ID 9 for backward compatibility so that
        // /vehicles/{id}/session returns a realistic payload in seeded databases.
        if demoVehicleID != nil {
                var existingActive models.Session
                if err := silentDB(db).Where("vehicle_id = ? AND status = ?", *demoVehicleID, "active").
                        First(&existingActive).Error; err == gorm.ErrRecordNotFound {
                        demoStart := -40 * time.Minute
                        demo := models.Session{
                                ID:                  "SES-DEMOVEH-DEMO",
                                ConnectorID:         "CON001",
                                UserID:              4,
                                FleetID:             "FLEET001",
                                VehicleID:           *demoVehicleID,
                                StartTime:           now.Add(demoStart),
                                Kwh:                 14.5,
                                TotalCost:           174.0,
                                StationName:         "Statiq Koramangala Hub",
                                ChargingRateKw:      50.0,
                                EstimatedCompletion: "20 min",
                                SessionType:         "CHARGING",
                                Status:              "active",
                                CarbonSavedKg:       2.9,
                        }
                        db.Omit("BookingID").Create(&demo)
                }
        } else {
                var veh9 models.Vehicle
                if err := silentDB(db).First(&veh9, "id = ?", 9).Error; err == nil {
                        var existingActive models.Session
                        if err := silentDB(db).Where("vehicle_id = ? AND status = ?", veh9.ID, "active").
                                First(&existingActive).Error; err == gorm.ErrRecordNotFound {
                                demoStart := -40 * time.Minute
                                demo := models.Session{
                                        ID:                  "SES-VEH9-DEMO",
                                        ConnectorID:         "CON001",
                                        UserID:              4,
                                        FleetID:             veh9.FleetID,
                                        VehicleID:           veh9.ID,
                                        StartTime:           now.Add(demoStart),
                                        Kwh:                 14.5,
                                        TotalCost:           174.0,
                                        StationName:         "Statiq Koramangala Hub",
                                        ChargingRateKw:      50.0,
                                        EstimatedCompletion: "20 min",
                                        SessionType:         "CHARGING",
                                        Status:              "active",
                                        CarbonSavedKg:       2.9,
                                }
                                db.Omit("BookingID").Create(&demo)
                        }
                }
        }
}

func seedAIRecommendations(db *gorm.DB) {
        var count int64
        db.Model(&models.AIRecommendation{}).Count(&count)
        if count > 0 {
                return
        }

        vehicleIDs := buildVehicleIDMap(db)

        // Resolve a primary vehicle for demo user ID 4, if available.
        var demoVehicleID *uint
        if baseID, ok := vehicleIDs["VH001"]; ok && baseID != nil {
                // Prefer VH001 if it is actually assigned to user/driver 4.
                var v models.Vehicle
                if err := silentDB(db).First(&v, "id = ? AND driver_id = ?", *baseID, 4).Error; err == nil {
                        demoVehicleID = baseID
                }
        }
        if demoVehicleID == nil {
                // Fall back to any vehicle whose driver_id is 4.
                var v models.Vehicle
                if err := silentDB(db).First(&v, "driver_id = ?", 4).Error; err == nil {
                        id := v.ID
                        demoVehicleID = &id
                }
        }

        // Resolve vehicle for B2C user 5 (Rohit Mehta) - license plate KA04TN2045
        var user5VehicleID *uint
        var v5 models.Vehicle
        if err := silentDB(db).First(&v5, "driver_id = ?", 5).Error; err == nil {
                user5VehicleID = &v5.ID
        }

        recs := []models.AIRecommendation{
                {ID: "REC001", UserID: 4, VehicleID: vehicleIDs["VH001"], EVSEID: "EVSE001", Slot: "10:00-11:00", ReasonSummary: "Charge now at peak pricing", Type: "CHARGE NOW", Status: "WAITING", PredictedCost: 450, PredictedKwh: 32.5, PredictedWaitTime: 0, PredictedRevenueLoss: 120},
                {ID: "REC002", UserID: 4, VehicleID: vehicleIDs["VH001"], EVSEID: "EVSE004", Slot: "22:00-23:00", ReasonSummary: "Wait 2 hours for off-peak pricing and save Rs.170", Type: "CHARGE LATER", Status: "WAITING", PredictedCost: 280, PredictedKwh: 28.0, PredictedWaitTime: 120, PredictedRevenueLoss: 50},
                {ID: "REC003", UserID: 5, VehicleID: vehicleIDs["VH029"], EVSEID: "EVSE006", Slot: "09:30-10:30", ReasonSummary: "Critical battery - charge immediately at nearest station", Type: "CHARGE NOW", Status: "WAITING", PredictedCost: 320, PredictedKwh: 45.0, PredictedWaitTime: 0},
                {ID: "REC007", UserID: 5, VehicleID: vehicleIDs["VH029"], EVSEID: "EVSE007", Slot: "23:00-00:00", ReasonSummary: "Off-peak window available - optimal charging time", Type: "CHARGE LATER", Status: "WAITING", PredictedCost: 220, PredictedKwh: 45.0, PredictedWaitTime: 15},
                {ID: "REC008", UserID: 5, VehicleID: vehicleIDs["VH029"], EVSEID: "EVSE008", Slot: "11:00-12:00", ReasonSummary: "Closest station has 100% renewable energy available now", Type: "CHARGE NOW", Status: "WAITING", PredictedCost: 250, PredictedKwh: 45.0, PredictedWaitTime: 7},
                {ID: "REC004", UserID: 6, VehicleID: vehicleIDs["VH005"], EVSEID: "EVSE009", Slot: "14:00-15:00", ReasonSummary: "Off-peak window available - optimal charging time", Type: "CHARGE NOW", Status: "ACCEPTED", PredictedCost: 180, PredictedKwh: 18.5, PredictedWaitTime: 0, PredictedRevenueLoss: 0},
                {ID: "REC005", UserID: 7, VehicleID: vehicleIDs["VH008"], EVSEID: "EVSE010", Slot: "16:30-17:30", ReasonSummary: "High load on current grid - shift to alternative station", Type: "CHARGE LATER", Status: "DECLINED", PredictedCost: 550, PredictedKwh: 38.0, PredictedWaitTime: 45, PredictedRevenueLoss: 80},
                {ID: "REC006", UserID: 4, VehicleID: vehicleIDs["VH009"], EVSEID: "EVSE002", Slot: "12:30-13:30", ReasonSummary: "Backup station suggested due to congestion", Type: "CHARGE NOW", Status: "ACCEPTED", PredictedCost: 310, PredictedKwh: 22.0, PredictedWaitTime: 10, PredictedRevenueLoss: 0},
        }

        // If we resolved a demo vehicle for user 4, ensure all of their
        // recommendations point to that vehicle (both the base ones above
        // and any additional ones we append below).
        if demoVehicleID != nil {
                for i := range recs {
                        if recs[i].UserID == 4 {
                                recs[i].VehicleID = demoVehicleID
                        }
                }
        }

        // If we resolved a vehicle for user 5, ensure all of their
        // recommendations point to that vehicle (REC003, REC007, REC008).
        if user5VehicleID != nil {
                for i := range recs {
                        if recs[i].UserID == 5 {
                                recs[i].VehicleID = user5VehicleID
                        }
                }
        }

        // Add additional recommendations for user 5's B2C vehicle
        if user5VehicleID != nil {
                recs = append(recs,
                        models.AIRecommendation{
                                ID:                   "REC-U5-01",
                                UserID:               5,
                                VehicleID:            user5VehicleID,
                                EVSEID:               "EVSE001",
                                Slot:                 "15:00-16:00",
                                ReasonSummary:        "Your battery is at 72% - top up now before evening peak",
                                Type:                 "CHARGE NOW",
                                Status:               "WAITING",
                                PredictedCost:        145,
                                PredictedKwh:         11.5,
                                PredictedWaitTime:    0,
                                PredictedRevenueLoss: 0,
                        },
                        models.AIRecommendation{
                                ID:                   "REC-U5-02",
                                UserID:               5,
                                VehicleID:            user5VehicleID,
                                EVSEID:               "EVSE004",
                                Slot:                 "23:00-00:00",
                                ReasonSummary:        "Schedule charging tonight at 11pm for 40% lower rates",
                                Type:                 "CHARGE LATER",
                                Status:               "WAITING",
                                PredictedCost:        98,
                                PredictedKwh:         11.5,
                                PredictedWaitTime:    300,
                                PredictedRevenueLoss: 0,
                        },
                        models.AIRecommendation{
                                ID:                   "REC-U5-03",
                                UserID:               5,
                                VehicleID:            user5VehicleID,
                                EVSEID:               "EVSE006",
                                Slot:                 "13:30-14:30",
                                ReasonSummary:        "Nearby station has 100% renewable energy available now",
                                Type:                 "CHARGE NOW",
                                Status:               "ACCEPTED",
                                PredictedCost:        165,
                                PredictedKwh:         11.5,
                                PredictedWaitTime:    5,
                                PredictedRevenueLoss: 0,
                        },
                )
        }

        // Also attach a couple of sample recommendations directly to vehicle ID 25
        // so that /vehicles/25/recommendations has demo data in a fresh DB.
        var v25 models.Vehicle
        if err := silentDB(db).First(&v25, "id = ?", 25).Error; err == nil {
                recs = append(recs,
                        models.AIRecommendation{
                                ID:                   "REC-V25-01",
                                UserID:               4,
                                VehicleID:            &v25.ID,
                                EVSEID:               "EVSE001",
                                Slot:                 "10:30-11:30",
                                ReasonSummary:        "Battery at 18% - charge now at nearest fast charger",
                                Type:                 "CHARGE NOW",
                                Status:               "WAITING",
                                PredictedCost:        320,
                                PredictedKwh:         35.0,
                                PredictedWaitTime:    5,
                                PredictedRevenueLoss: 90,
                        },
                        models.AIRecommendation{
                                ID:                   "REC-V25-02",
                                UserID:               4,
                                VehicleID:            &v25.ID,
                                EVSEID:               "EVSE004",
                                Slot:                 "21:00-22:00",
                                ReasonSummary:        "Shift to off-peak slot in 2 hours to save cost",
                                Type:                 "CHARGE LATER",
                                Status:               "WAITING",
                                PredictedCost:        210,
                                PredictedKwh:         24.0,
                                PredictedWaitTime:    120,
                                PredictedRevenueLoss: 40,
                        },
                )
        }
        // Apply the same override for any newly appended recs as well.
        if demoVehicleID != nil {
                for i := range recs {
                        if recs[i].UserID == 4 {
                                recs[i].VehicleID = demoVehicleID
                        }
                }
        }

        if err := db.Create(&recs).Error; err != nil {
                log.Printf("Error seeding AI recommendations: %v", err)
        }
}

func seedDriverComplianceLogs(db *gorm.DB) {
        var count int64
        db.Model(&models.DriverComplianceLog{}).Count(&count)
        if count > 0 {
                return
        }

        declineReasons := []string{
                "Vehicle scheduled for maintenance at the requested time",
                "Driver was reassigned to urgent delivery route",
                "Station was at full capacity upon arrival",
                "Driver experienced traffic delay, missed booking window",
                "Preferred a closer station due to low battery warning",
                "Emergency reroute for priority cargo",
                "Station connector type mismatch with vehicle",
                "Driver requested same-day off for personal emergency",
                "Fleet manager override — vehicle needed for inspection",
                "Route change made recommended station impractical",
        }

        vehicleIDs := buildVehicleIDMap(db)

        now := time.Now()
        daysAgo := func(d int, hour int) time.Time {
                t := now.AddDate(0, 0, -d)
                return time.Date(t.Year(), t.Month(), t.Day(), hour, (d*17)%60, 0, 0, t.Location())
        }

        logs := []models.DriverComplianceLog{
                {UserID: 4, VehicleID: vehicleIDs["VH001"], RecommendationID: "REC001", CostDifference: 170, ComplianceStatus: "non_compliant", Reason: declineReasons[0], CreatedAt: daysAgo(0, 8)},
                {UserID: 6, VehicleID: vehicleIDs["VH005"], RecommendationID: "REC004", CostDifference: 0, ComplianceStatus: "compliant", Reason: "Driver followed AI recommendation for off-peak charging", CreatedAt: daysAgo(1, 10)},
                {UserID: 7, VehicleID: vehicleIDs["VH008"], RecommendationID: "REC005", CostDifference: -80, ComplianceStatus: "non_compliant", Reason: declineReasons[1], CreatedAt: daysAgo(2, 14)},
                {UserID: 4, VehicleID: vehicleIDs["VH009"], RecommendationID: "REC006", CostDifference: 0, ComplianceStatus: "compliant", Reason: "Accepted backup station to avoid wait times", CreatedAt: daysAgo(3, 9)},
                {UserID: 5, VehicleID: vehicleIDs["VH002"], RecommendationID: "REC003", CostDifference: 0, ComplianceStatus: "pending", Reason: "", CreatedAt: daysAgo(4, 16)},
                {UserID: 4, VehicleID: vehicleIDs["VH001"], RecommendationID: "REC002", CostDifference: 0, ComplianceStatus: "pending", Reason: "", CreatedAt: daysAgo(5, 11)},
                {UserID: 8, VehicleID: vehicleIDs["VH010"], RecommendationID: "REC002", CostDifference: 120, ComplianceStatus: "non_compliant", Reason: declineReasons[2], CreatedAt: daysAgo(7, 13)},
                {UserID: 4, VehicleID: vehicleIDs["VH012"], RecommendationID: "REC001", CostDifference: 0, ComplianceStatus: "pending", Reason: "", CreatedAt: daysAgo(10, 7)},
                {UserID: 5, VehicleID: vehicleIDs["VH014"], RecommendationID: "REC003", CostDifference: 95, ComplianceStatus: "non_compliant", Reason: declineReasons[3], CreatedAt: daysAgo(14, 15)},
                {UserID: 6, VehicleID: vehicleIDs["VH015"], RecommendationID: "REC004", CostDifference: 0, ComplianceStatus: "compliant", Reason: "Efficient charging session completed as planned", CreatedAt: daysAgo(18, 12)},
                {UserID: 7, VehicleID: vehicleIDs["VH016"], RecommendationID: "REC005", CostDifference: 150, ComplianceStatus: "non_compliant", Reason: declineReasons[4], CreatedAt: daysAgo(22, 8)},
                {UserID: 8, VehicleID: vehicleIDs["VH017"], RecommendationID: "REC006", CostDifference: 0, ComplianceStatus: "pending", Reason: "", CreatedAt: daysAgo(25, 17)},
                {UserID: 4, VehicleID: vehicleIDs["VH006"], RecommendationID: "REC001", CostDifference: 210, ComplianceStatus: "non_compliant", Reason: declineReasons[5], CreatedAt: daysAgo(30, 10)},
                {UserID: 5, VehicleID: vehicleIDs["VH007"], RecommendationID: "REC002", CostDifference: 0, ComplianceStatus: "compliant", Reason: "Driver switched to off-peak charging successfully", CreatedAt: daysAgo(35, 14)},
                {UserID: 6, VehicleID: vehicleIDs["VH003"], RecommendationID: "REC001", CostDifference: 140, ComplianceStatus: "non_compliant", Reason: declineReasons[6], CreatedAt: daysAgo(40, 9)},
                {UserID: 7, VehicleID: vehicleIDs["VH004"], RecommendationID: "REC002", CostDifference: 0, ComplianceStatus: "pending", Reason: "", CreatedAt: daysAgo(45, 11)},
                {UserID: 8, VehicleID: vehicleIDs["VH011"], RecommendationID: "REC003", CostDifference: 110, ComplianceStatus: "non_compliant", Reason: declineReasons[7], CreatedAt: daysAgo(50, 16)},
                {UserID: 4, VehicleID: vehicleIDs["VH013"], RecommendationID: "REC004", CostDifference: 0, ComplianceStatus: "compliant", Reason: "Compliance confirmed for eco-mode charging", CreatedAt: daysAgo(55, 13)},
                {UserID: 5, VehicleID: vehicleIDs["VH018"], RecommendationID: "REC005", CostDifference: 185, ComplianceStatus: "non_compliant", Reason: declineReasons[8], CreatedAt: daysAgo(60, 7)},
                {UserID: 6, VehicleID: vehicleIDs["VH019"], RecommendationID: "REC006", CostDifference: 0, ComplianceStatus: "pending", Reason: "", CreatedAt: daysAgo(65, 15)},
                {UserID: 7, VehicleID: vehicleIDs["VH020"], RecommendationID: "REC001", CostDifference: 90, ComplianceStatus: "non_compliant", Reason: declineReasons[9], CreatedAt: daysAgo(70, 12)},
                {UserID: 8, VehicleID: vehicleIDs["VH021"], RecommendationID: "REC002", CostDifference: 0, ComplianceStatus: "compliant", Reason: "Successfully migrated to green energy source during peak", CreatedAt: daysAgo(75, 8)},
                {UserID: 4, VehicleID: vehicleIDs["VH005"], RecommendationID: "REC003", CostDifference: 130, ComplianceStatus: "non_compliant", Reason: declineReasons[0], CreatedAt: daysAgo(80, 10)},
                {UserID: 5, VehicleID: vehicleIDs["VH001"], RecommendationID: "REC004", CostDifference: 0, ComplianceStatus: "pending", Reason: "", CreatedAt: daysAgo(85, 14)},
                {UserID: 6, VehicleID: vehicleIDs["VH008"], RecommendationID: "REC005", CostDifference: -50, ComplianceStatus: "non_compliant", Reason: declineReasons[1], CreatedAt: daysAgo(88, 9)},
                {UserID: 7, VehicleID: vehicleIDs["VH009"], RecommendationID: "REC006", CostDifference: 0, ComplianceStatus: "compliant", Reason: "Optimized charging schedule followed accurately", CreatedAt: daysAgo(90, 11)},
        }
        if err := db.Create(&logs).Error; err != nil {
                log.Printf("Error seeding driver compliance logs: %v", err)
        }
}

func seedCPOConsumption(db *gorm.DB) {
        now := time.Now()
        consumption := []models.CPOConsumption{
                {CPOLocationID: 1, EnergySourceID: "ES001", Date: now.AddDate(0, 0, -6), ConsumptionRate: 85.5, NetConsumption: 420.0, ACConsumption: 180.0, DCConsumption: 240.0},
                {CPOLocationID: 1, EnergySourceID: "ES003", Date: now.AddDate(0, 0, -6), ConsumptionRate: 72.3, NetConsumption: 380.0, ACConsumption: 160.0, DCConsumption: 220.0},
                {CPOLocationID: 1, EnergySourceID: "ES001", Date: now.AddDate(0, 0, -5), ConsumptionRate: 90.1, NetConsumption: 450.0, ACConsumption: 200.0, DCConsumption: 250.0},
                {CPOLocationID: 1, EnergySourceID: "ES003", Date: now.AddDate(0, 0, -5), ConsumptionRate: 68.7, NetConsumption: 350.0, ACConsumption: 150.0, DCConsumption: 200.0},
                {CPOLocationID: 1, EnergySourceID: "ES001", Date: now.AddDate(0, 0, -4), ConsumptionRate: 95.2, NetConsumption: 480.0, ACConsumption: 210.0, DCConsumption: 270.0},
                {CPOLocationID: 1, EnergySourceID: "ES003", Date: now.AddDate(0, 0, -4), ConsumptionRate: 82.0, NetConsumption: 410.0, ACConsumption: 175.0, DCConsumption: 235.0},
                {CPOLocationID: 1, EnergySourceID: "ES001", Date: now.AddDate(0, 0, -3), ConsumptionRate: 78.5, NetConsumption: 395.0, ACConsumption: 170.0, DCConsumption: 225.0},
                {CPOLocationID: 1, EnergySourceID: "ES003", Date: now.AddDate(0, 0, -3), ConsumptionRate: 88.2, NetConsumption: 440.0, ACConsumption: 190.0, DCConsumption: 250.0},
                {CPOLocationID: 1, EnergySourceID: "ES001", Date: now.AddDate(0, 0, -2), ConsumptionRate: 92.4, NetConsumption: 460.0, ACConsumption: 200.0, DCConsumption: 260.0},
                {CPOLocationID: 1, EnergySourceID: "ES003", Date: now.AddDate(0, 0, -2), ConsumptionRate: 75.6, NetConsumption: 370.0, ACConsumption: 160.0, DCConsumption: 210.0},
                {CPOLocationID: 1, EnergySourceID: "ES001", Date: now.AddDate(0, 0, -1), ConsumptionRate: 80.0, NetConsumption: 400.0, ACConsumption: 170.0, DCConsumption: 230.0},
                {CPOLocationID: 1, EnergySourceID: "ES003", Date: now.AddDate(0, 0, -1), ConsumptionRate: 84.5, NetConsumption: 425.0, ACConsumption: 185.0, DCConsumption: 240.0},
                {CPOLocationID: 1, EnergySourceID: "ES001", Date: now, ConsumptionRate: 88.0, NetConsumption: 440.0, ACConsumption: 190.0, DCConsumption: 250.0},
                {CPOLocationID: 1, EnergySourceID: "ES003", Date: now, ConsumptionRate: 92.0, NetConsumption: 460.0, ACConsumption: 200.0, DCConsumption: 260.0},

                {CPOLocationID: 2, EnergySourceID: "ES001", Date: now.AddDate(0, 0, -6), ConsumptionRate: 60.2, NetConsumption: 310.0, ACConsumption: 130.0, DCConsumption: 180.0},
                {CPOLocationID: 2, EnergySourceID: "ES003", Date: now.AddDate(0, 0, -5), ConsumptionRate: 55.8, NetConsumption: 280.0, ACConsumption: 120.0, DCConsumption: 160.0},
                {CPOLocationID: 2, EnergySourceID: "ES001", Date: now.AddDate(0, 0, -4), ConsumptionRate: 62.5, NetConsumption: 320.0, ACConsumption: 135.0, DCConsumption: 185.0},
                {CPOLocationID: 2, EnergySourceID: "ES003", Date: now.AddDate(0, 0, -3), ConsumptionRate: 58.0, NetConsumption: 290.0, ACConsumption: 125.0, DCConsumption: 165.0},
                {CPOLocationID: 2, EnergySourceID: "ES001", Date: now.AddDate(0, 0, -2), ConsumptionRate: 64.0, NetConsumption: 325.0, ACConsumption: 140.0, DCConsumption: 185.0},
                {CPOLocationID: 2, EnergySourceID: "ES003", Date: now.AddDate(0, 0, -1), ConsumptionRate: 59.5, NetConsumption: 300.0, ACConsumption: 130.0, DCConsumption: 170.0},
                {CPOLocationID: 2, EnergySourceID: "ES001", Date: now, ConsumptionRate: 65.3, NetConsumption: 330.0, ACConsumption: 140.0, DCConsumption: 190.0},
                {CPOLocationID: 2, EnergySourceID: "ES003", Date: now, ConsumptionRate: 61.2, NetConsumption: 315.0, ACConsumption: 135.0, DCConsumption: 180.0},
        }
        if err := db.Create(&consumption).Error; err != nil {
                log.Printf("Error seeding CPO consumption: %v", err)
        }
}

func seedAlerts(db *gorm.DB) {
        now := time.Now()
        alerts := []models.Alert{
                {ID: "ALT001", FleetID: "FLEET001", Type: "critical", Title: "Critical Battery Level", Message: "Vehicle KA04MS2045 battery at 12% - immediate charging recommended", VehicleID: "VH001", Timestamp: now, IsRead: false},
                {ID: "ALT002", FleetID: "FLEET001", Type: "critical", Title: "Critical Battery Level", Message: "Vehicle KA03DL1523 battery at 15% - immediate charging required", VehicleID: "VH002", Timestamp: now, IsRead: false},
                {ID: "ALT003", FleetID: "FLEET001", Type: "warning", Title: "Peak Pricing Alert", Message: "Grid pricing entering peak window - consider delaying non-urgent charging", Timestamp: now.Add(-30 * time.Minute), IsRead: false},
                {ID: "ALT004", FleetID: "FLEET001", Type: "info", Title: "Cost Optimization", Message: "Off-peak window starting in 2 hours - 3 vehicles queued for optimal charging", Timestamp: now.Add(-60 * time.Minute), IsRead: true},
        }
        if err := db.Create(&alerts).Error; err != nil {
                log.Printf("Error seeding alerts: %v", err)
        }
}

func seedCostData(db *gorm.DB) {
        costs := []models.CostDataPoint{
                {FleetID: "FLEET001", Date: "Mon", Actual: 1800, Predicted: 2200, Savings: 400},
                {FleetID: "FLEET001", Date: "Tue", Actual: 2100, Predicted: 2600, Savings: 500},
                {FleetID: "FLEET001", Date: "Wed", Actual: 1650, Predicted: 2100, Savings: 450},
                {FleetID: "FLEET001", Date: "Thu", Actual: 1900, Predicted: 2400, Savings: 500},
                {FleetID: "FLEET001", Date: "Fri", Actual: 2300, Predicted: 2800, Savings: 500},
                {FleetID: "FLEET001", Date: "Sat", Actual: 1200, Predicted: 1500, Savings: 300},
                {FleetID: "FLEET001", Date: "Sun", Actual: 980, Predicted: 1200, Savings: 220},
        }
        if err := db.Create(&costs).Error; err != nil {
                log.Printf("Error seeding cost data: %v", err)
        }
}

func seedUsageData(db *gorm.DB) {
        usage := []models.UsageDataPoint{
                {FleetID: "FLEET001", Hour: "6AM", Kwh: 45, Vehicles: 3},
                {FleetID: "FLEET001", Hour: "8AM", Kwh: 120, Vehicles: 8},
                {FleetID: "FLEET001", Hour: "10AM", Kwh: 85, Vehicles: 5},
                {FleetID: "FLEET001", Hour: "12PM", Kwh: 65, Vehicles: 4},
                {FleetID: "FLEET001", Hour: "2PM", Kwh: 95, Vehicles: 6},
                {FleetID: "FLEET001", Hour: "4PM", Kwh: 140, Vehicles: 9},
                {FleetID: "FLEET001", Hour: "6PM", Kwh: 180, Vehicles: 12},
                {FleetID: "FLEET001", Hour: "8PM", Kwh: 110, Vehicles: 7},
                {FleetID: "FLEET001", Hour: "10PM", Kwh: 55, Vehicles: 3},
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
                {Date: now, EnergySourceID: "ES001", GenerationKw: 45000, TimeOfDay: "Morning"},
                {Date: now, EnergySourceID: "ES002", GenerationKw: 22000, TimeOfDay: "Afternoon"},
                {Date: now, EnergySourceID: "ES003", GenerationKw: 115000, TimeOfDay: "Night"},
                {Date: now, EnergySourceID: "ES004", GenerationKw: 65000, TimeOfDay: "Evening"},
                {Date: now, EnergySourceID: "ES005", GenerationKw: 35000, TimeOfDay: "Morning"},

                {Date: now.AddDate(0, 0, -1), EnergySourceID: "ES001", GenerationKw: 42000, TimeOfDay: "Morning"},
                {Date: now.AddDate(0, 0, -1), EnergySourceID: "ES002", GenerationKw: 25000, TimeOfDay: "Afternoon"},
                {Date: now.AddDate(0, 0, -1), EnergySourceID: "ES003", GenerationKw: 110000, TimeOfDay: "Night"},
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

func seedCPODemandForecast(db *gorm.DB) {
        now := time.Now()

        // Simple illustrative forecasts for each CPO location over the next 7 days.
        var cpoLocations []models.CPOLocation
        if err := db.Find(&cpoLocations).Error; err != nil {
                log.Printf("Error fetching CPO locations for demand forecast seeding: %v", err)
                return
        }
        if len(cpoLocations) == 0 {
                return
        }

        var forecasts []models.CPODemandForecast
        for _, loc := range cpoLocations {
                for i := 1; i <= 7; i++ {
                        day := now.AddDate(0, 0, i)
                        base := 15000.0
                        switch loc.ID {
                        case 1:
                                base = 22000.0
                        case 2:
                                base = 18000.0
                        case 3:
                                base = 14000.0
                        case 4:
                                base = 12000.0
                        }
                        forecasts = append(forecasts, models.CPODemandForecast{
                                Date:          day,
                                CPOLocationID: loc.ID,
                                ForecastKw:    base + float64(i*500),
                        })
                }
        }

        if err := db.Create(&forecasts).Error; err != nil {
                log.Printf("Error seeding CPO demand forecast: %v", err)
        }
}

// ========== B2C Feature Seed Functions ==========

func seedB2CFamilyMembers(db *gorm.DB) {
        var count int64
        db.Model(&models.FamilyMember{}).Count(&count)
        if count > 0 {
                return
        }

        members := []models.FamilyMember{
                {UserID: 11, Name: "Kavita Mehta", Email: "kavita@gmail.com", Phone: "+91-9876543220", Relation: "spouse"},
                {UserID: 11, Name: "Aarav Mehta", Email: "aarav@gmail.com", Phone: "+91-9876543221", Relation: "child"},
                {UserID: 12, Name: "Ravi Iyer", Email: "ravi@gmail.com", Phone: "+91-9876543230", Relation: "spouse"},
                {UserID: 13, Name: "Preethi Krishnan", Email: "preethi@gmail.com", Phone: "+91-9876543240", Relation: "spouse"},
                {UserID: 13, Name: "Nandini Krishnan", Email: "nandini@gmail.com", Phone: "+91-9876543241", Relation: "parent"},
        }
        if err := db.Create(&members).Error; err != nil {
                log.Printf("Error seeding family members: %v", err)
        }
}

func seedB2CStationRatings(db *gorm.DB) {
        var count int64
        db.Model(&models.StationRating{}).Count(&count)
        if count > 0 {
                return
        }

        ratings := []models.StationRating{
                {UserID: 11, StationID: 1, SessionID: "SES004", Rating: 5, Comment: "Excellent charging speed and clean station!"},
                {UserID: 11, StationID: 2, Rating: 4, Comment: "Good station but sometimes busy during peak hours"},
                {UserID: 12, StationID: 1, Rating: 4, Comment: "Reliable and well-maintained"},
                {UserID: 12, StationID: 3, Rating: 3, Comment: "Average experience, could be better maintained"},
                {UserID: 13, StationID: 2, Rating: 5, Comment: "Love the solar-powered option!"},
                {UserID: 13, StationID: 4, Rating: 2, Comment: "One charger was out of service"},
                {UserID: 11, StationID: 3, Rating: 4, Comment: "Nice location, fast charging"},
        }
        if err := db.Create(&ratings).Error; err != nil {
                log.Printf("Error seeding station ratings: %v", err)
        }
}

func seedB2CSustainabilityScores(db *gorm.DB) {
        var count int64
        db.Model(&models.SustainabilityScore{}).Count(&count)
        if count > 0 {
                return
        }

        scores := []models.SustainabilityScore{
                {UserID: 11, GreenScore: 82.5, CarbonSavedKg: 145.2, RenewablePercent: 72.0, TotalSessionCount: 28, CarbonRank: 1},
                {UserID: 12, GreenScore: 65.3, CarbonSavedKg: 89.7, RenewablePercent: 55.0, TotalSessionCount: 18, CarbonRank: 3},
                {UserID: 5, GreenScore: 78.1, CarbonSavedKg: 132.4, RenewablePercent: 68.0, TotalSessionCount: 25, CarbonRank: 2},
        }
        if err := db.Create(&scores).Error; err != nil {
                log.Printf("Error seeding sustainability scores: %v", err)
        }
}

func seedB2CSessions(db *gorm.DB) {
        var existing models.Session
        if err := silentDB(db).First(&existing, "id = ?", "B2C-SES004").Error; err == nil {
                return
        }

        now := time.Now()

        // B2C personal vehicles - using B2C_CUSTOMER user IDs (5, 12, 13)
        b2cVehicles := []models.Vehicle{
                {FleetID: "FLEET001", LicensePlate: "KA04TN2045", Make: "Tata", Model: "Nexon EV Max", BatteryCapacityKwh: 40.5, EfficiencyKmPerKwh: 7.5, CurrentSoc: 72, Status: "active", IsAvailable: true, Type: "personal", DriverID: int64Ptr(5), Latitude: 12.9350, Longitude: 77.6200, Zone: "Koramangala", LastLocationUpdate: timePtr(now)},
                {FleetID: "FLEET001", LicensePlate: "DE02MG3344", Make: "MG", Model: "ZS EV", BatteryCapacityKwh: 50.3, EfficiencyKmPerKwh: 8.1, CurrentSoc: 55, Status: "active", IsAvailable: true, Type: "personal", DriverID: int64Ptr(12), Latitude: 12.9780, Longitude: 77.6410, Zone: "Indiranagar", LastLocationUpdate: timePtr(now)},
                {FleetID: "FLEET001", LicensePlate: "WB05HI7788", Make: "Hyundai", Model: "Ioniq 5", BatteryCapacityKwh: 58.0, EfficiencyKmPerKwh: 9.0, CurrentSoc: 85, Status: "active", IsAvailable: true, Type: "personal", DriverID: int64Ptr(13), Latitude: 12.9120, Longitude: 77.6450, Zone: "HSR Layout", LastLocationUpdate: timePtr(now)},
        }

        // Upsert B2C vehicles and capture their IDs by license plate
        b2cVehicleIDs := make(map[string]uint, len(b2cVehicles))
        for _, v := range b2cVehicles {
                if err := createOrUpdateVehicleByPlate(db, v); err != nil {
                        log.Printf("Error seeding B2C vehicle %s: %v", v.LicensePlate, err)
                        continue
                }

                var stored models.Vehicle
                if err := silentDB(db).First(&stored, "license_plate = ?", v.LicensePlate).Error; err != nil {
                        log.Printf("Error fetching B2C vehicle %s after upsert: %v", v.LicensePlate, err)
                        continue
                }
                b2cVehicleIDs[v.LicensePlate] = stored.ID
        }

        // Helper to get B2C vehicle ID by license plate
        getB2CVehicleID := func(plate string) (uint, bool) {
                id, ok := b2cVehicleIDs[plate]
                if !ok {
                        var v models.Vehicle
                        if err := silentDB(db).First(&v, "license_plate = ?", plate).Error; err != nil {
                                log.Printf("Skipping B2C vehicle with plate %s: not found (%v)", plate, err)
                                return 0, false
                        }
                        b2cVehicleIDs[plate] = v.ID
                        return v.ID, true
                }
                return id, true
        }

        // Create bookings first (sessions require valid booking_id FK)
        // User 5 (Rohit Mehta) owns KA04TN2045, User 12 (Sneha Iyer) owns DE02MG3344, User 13 (Arun Krishnan) owns WB05HI7788
        var b2cBookings []models.Booking
        if id, ok := getB2CVehicleID("KA04TN2045"); ok {
                b2cBookings = append(b2cBookings, models.Booking{
                        ID:          "BK-B2C-001",
                        UserID:      5,
                        VehicleID:   id,
                        ConnectorID: "CON001",
                        BookingTime: now.Add(-25 * time.Hour),
                        Status:      "completed",
                })
        }
        if id, ok := getB2CVehicleID("DE02MG3344"); ok {
                b2cBookings = append(b2cBookings, models.Booking{
                        ID:          "BK-B2C-002",
                        UserID:      12,
                        VehicleID:   id,
                        ConnectorID: "CON006",
                        BookingTime: now.Add(-7 * time.Hour),
                        Status:      "completed",
                })
        }
        if id, ok := getB2CVehicleID("WB05HI7788"); ok {
                b2cBookings = append(b2cBookings, models.Booking{
                        ID:          "BK-B2C-003",
                        UserID:      13,
                        VehicleID:   id,
                        ConnectorID: "CON009",
                        BookingTime: now.Add(-1 * time.Hour),
                        Status:      "active",
                })
        }
        if id, ok := getB2CVehicleID("KA04TN2045"); ok {
                b2cBookings = append(b2cBookings, models.Booking{
                        ID:          "BK-B2C-004",
                        UserID:      5,
                        VehicleID:   id,
                        ConnectorID: "CON001",
                        BookingTime: now.Add(-45 * time.Minute),
                        Status:      "active",
                })
        }
        // Additional historical bookings for user 5
        if id, ok := getB2CVehicleID("KA04TN2045"); ok {
                b2cBookings = append(b2cBookings, models.Booking{
                        ID:          "BK-B2C-005",
                        UserID:      5,
                        VehicleID:   id,
                        ConnectorID: "CON004",
                        BookingTime: now.Add(-72 * time.Hour),
                        Status:      "completed",
                }, models.Booking{
                        ID:          "BK-B2C-006",
                        UserID:      5,
                        VehicleID:   id,
                        ConnectorID: "CON006",
                        BookingTime: now.Add(-120 * time.Hour),
                        Status:      "completed",
                })
        }
        for _, b := range b2cBookings {
                var ex models.Booking
                if err := silentDB(db).First(&ex, "id = ?", b.ID).Error; err != nil {
                        db.Create(&b)
                }
        }

        // B2C charging sessions (with valid booking references)
        // User 5 (Rohit Mehta) owns KA04TN2045
        var b2cSessions []models.Session
        if id, ok := getB2CVehicleID("KA04TN2045"); ok {
                b2cSessions = append(b2cSessions, models.Session{
                        ID:                  "B2C-SES001",
                        BookingID:           "BK-B2C-001",
                        ConnectorID:         "CON001",
                        UserID:              5,
                        VehicleID:           id,
                        StartTime:           now.Add(-24 * time.Hour),
                        EndTime:             timePtr(now.Add(-22 * time.Hour)),
                        Kwh:                 28.0,
                        TotalCost:           336.0,
                        StationName:         "Statiq Koramangala Hub",
                        ChargingRateKw:      0,
                        EstimatedCompletion: "Complete",
                        SessionType:         "CHARGING",
                        Status:              "completed",
                        CarbonSavedKg:       5.6,
                })
        }
        if id, ok := getB2CVehicleID("DE02MG3344"); ok {
                b2cSessions = append(b2cSessions, models.Session{
                        ID:                  "B2C-SES002",
                        BookingID:           "BK-B2C-002",
                        ConnectorID:         "CON006",
                        UserID:              12,
                        VehicleID:           id,
                        StartTime:           now.Add(-6 * time.Hour),
                        EndTime:             timePtr(now.Add(-4 * time.Hour)),
                        Kwh:                 35.0,
                        TotalCost:           280.0,
                        StationName:         "Tata Power HSR Layout",
                        ChargingRateKw:      0,
                        EstimatedCompletion: "Complete",
                        SessionType:         "CHARGING",
                        Status:              "completed",
                        CarbonSavedKg:       7.0,
                })
        }
        if id, ok := getB2CVehicleID("WB05HI7788"); ok {
                b2cSessions = append(b2cSessions, models.Session{
                        ID:                  "B2C-SES003",
                        BookingID:           "BK-B2C-003",
                        ConnectorID:         "CON009",
                        UserID:              13,
                        VehicleID:           id,
                        StartTime:           now.Add(-30 * time.Minute),
                        Kwh:                 8.0,
                        TotalCost:           112.0,
                        StationName:         "ChargeZone Whitefield",
                        ChargingRateKw:      50.0,
                        EstimatedCompletion: "30 min",
                        SessionType:         "CHARGING",
                        Status:              "active",
                        CarbonSavedKg:       1.6,
                })
        }
        if id, ok := getB2CVehicleID("KA04TN2045"); ok {
                b2cSessions = append(b2cSessions, models.Session{
                        ID:                  "B2C-SES004",
                        BookingID:           "BK-B2C-004",
                        ConnectorID:         "CON001",
                        UserID:              5,
                        VehicleID:           id,
                        StartTime:           now.Add(-40 * time.Minute),
                        Kwh:                 14.5,
                        TotalCost:           174.0,
                        StationName:         "Statiq Koramangala Hub",
                        ChargingRateKw:      50.0,
                        EstimatedCompletion: "20 min",
                        SessionType:         "CHARGING",
                        Status:              "active",
                        CarbonSavedKg:       2.9,
                })
        }
        // Additional historical sessions for user 5
        if id, ok := getB2CVehicleID("KA04TN2045"); ok {
                b2cSessions = append(b2cSessions,
                        models.Session{
                                ID:                  "B2C-SES005",
                                BookingID:           "BK-B2C-005",
                                ConnectorID:         "CON004",
                                UserID:              5,
                                VehicleID:           id,
                                StartTime:           now.Add(-71 * time.Hour),
                                EndTime:             timePtr(now.Add(-69 * time.Hour)),
                                Kwh:                 32.5,
                                TotalCost:           292.50,
                                StationName:         "Ather Grid Indiranagar",
                                ChargingRateKw:      0,
                                EstimatedCompletion: "Complete",
                                SessionType:         "CHARGING",
                                Status:              "completed",
                                CarbonSavedKg:       6.5,
                        },
                        models.Session{
                                ID:                  "B2C-SES006",
                                BookingID:           "BK-B2C-006",
                                ConnectorID:         "CON006",
                                UserID:              5,
                                VehicleID:           id,
                                StartTime:           now.Add(-119 * time.Hour),
                                EndTime:             timePtr(now.Add(-117 * time.Hour)),
                                Kwh:                 25.0,
                                TotalCost:           200.0,
                                StationName:         "Tata Power HSR Layout",
                                ChargingRateKw:      0,
                                EstimatedCompletion: "Complete",
                                SessionType:         "CHARGING",
                                Status:              "completed",
                                CarbonSavedKg:       5.0,
                        },
                )
        }
        for _, s := range b2cSessions {
                var ex models.Session
                if err := silentDB(db).First(&ex, "id = ?", s.ID).Error; err != nil {
                        db.Create(&s)
                }
        }
}

func seedB2CStationIssueReports(db *gorm.DB) {
        var count int64
        db.Model(&models.StationIssueReport{}).Count(&count)
        if count > 0 {
                return
        }

        issues := []models.StationIssueReport{
                {UserID: 11, StationID: 4, IssueType: "not_working", Description: "EVSE010 connector shows out_of_service, unable to charge", Status: "open"},
                {UserID: 12, StationID: 3, IssueType: "billing_issue", Description: "Was charged for 35 kWh but my car only received 28 kWh", Status: "acknowledged"},
                {UserID: 13, StationID: 1, IssueType: "safety_hazard", Description: "Loose cable on connector CON002, potential trip hazard", Status: "resolved"},
        }
        if err := db.Create(&issues).Error; err != nil {
                log.Printf("Error seeding station issue reports: %v", err)
        }
}

func seedB2CCancelledBookings(db *gorm.DB) {
        var existing models.Booking
        if err := silentDB(db).First(&existing, "id = ?", "BK-B2C-CANCEL").Error; err == nil {
                return
        }

        now := time.Now()
        cancelledAt := now.Add(-5 * time.Hour)
        missedAt := now.Add(-24 * time.Hour)

        // B2C plates with their correct owner user IDs from userVehicleMap
        b2cPlates := []string{"KA04TN2045", "DE02MG3344", "WB05HI7788"}
        b2cVehicleIDs := make(map[int64]uint, len(b2cPlates))
        for _, plate := range b2cPlates {
                userID, ok := userVehicleMap[plate]
                if !ok {
                        log.Printf("Skipping B2C cancelled booking: plate %s not in userVehicleMap", plate)
                        continue
                }
                var v models.Vehicle
                if err := silentDB(db).First(&v, "license_plate = ?", plate).Error; err != nil {
                        log.Printf("Skipping B2C cancelled booking vehicles: plate %s for user %d not found (%v)", plate, userID, err)
                        continue
                }
                b2cVehicleIDs[userID] = v.ID
        }

        var bookings []models.Booking
        // User 5 (Rohit Mehta) - cancelled booking
        if id, ok := b2cVehicleIDs[5]; ok {
                bookings = append(bookings, models.Booking{
                        ID:                 "BK-B2C-CANCEL",
                        UserID:             5,
                        VehicleID:          id,
                        ConnectorID:        "CON003",
                        BookingTime:        now.Add(-4 * time.Hour),
                        Status:             "cancelled",
                        CancelledAt:        &cancelledAt,
                        PenaltyAmount:      50.0,
                        CancellationReason: "Found a cheaper station nearby",
                })
        }
        // User 12 (Sneha Iyer) - missed booking
        if id, ok := b2cVehicleIDs[12]; ok {
                bookings = append(bookings, models.Booking{
                        ID:                 "BK-B2C-MISS",
                        UserID:             12,
                        VehicleID:          id,
                        ConnectorID:        "CON007",
                        BookingTime:        now.Add(-25 * time.Hour),
                        Status:             "missed",
                        MissedAt:           &missedAt,
                        PenaltyAmount:      75.0,
                        CancellationReason: "No-show",
                })
        }
        // User 13 (Arun Krishnan) - active booking
        if id, ok := b2cVehicleIDs[13]; ok {
                bookings = append(bookings, models.Booking{
                        ID:          "BK-B2C-ACTIVE",
                        UserID:      13,
                        VehicleID:   id,
                        ConnectorID: "CON013",
                        BookingTime: now.Add(-30 * time.Minute),
                        Status:      "active",
                })
        }
        for _, b := range bookings {
                db.Create(&b)
        }
}

func int64Ptr(i int64) *int64 {
        return &i
}

// createOrUpdateVehicleByPlate upserts a vehicle row based on its license plate.
// This keeps demo data stable across fresh seeds while remaining re-runnable in dev.
func createOrUpdateVehicleByPlate(db *gorm.DB, v models.Vehicle) error {
        var existing models.Vehicle
        if err := silentDB(db).First(&existing, "license_plate = ?", v.LicensePlate).Error; err == nil {
                return db.Model(&existing).Updates(v).Error
        }
        return db.Create(&v).Error
}

// buildVehicleIDMap maps legacy VHxxx codes used in seed data to concrete vehicle IDs
// resolved via their license plates using the centralized vehicleCodeToPlate map.
func buildVehicleIDMap(db *gorm.DB) map[string]*uint {
        result := make(map[string]*uint, len(vehicleCodeToPlate))

        for code, plate := range vehicleCodeToPlate {
                var v models.Vehicle
                if err := silentDB(db).First(&v, "license_plate = ?", plate).Error; err != nil {
                        log.Printf("Warning: vehicle with license plate %s (code %s) not found: %v", plate, code, err)
                        continue
                }
                id := v.ID
                result[code] = &id
        }

        return result
}

// seedEnergyCreditAccounts creates demo energy credit accounts, ledger entries, and transfers.
func seedEnergyCreditAccounts(db *gorm.DB) {
        var count int64
        db.Model(&models.EnergyCreditAccount{}).Count(&count)
        if count > 0 {
                return
        }

        accounts := []models.EnergyCreditAccount{
                {UserID: 1, CurrentBalance: 2500.00},  // Fleet Manager
                {UserID: 2, CurrentBalance: 4500.00},  // CPO Manager
                {UserID: 3, CurrentBalance: 8750.50},  // Discom Manager
                {UserID: 4, CurrentBalance: 1250.50},  // Driver
                {UserID: 5, CurrentBalance: 890.00},   // B2C Customer
                {UserID: 11, CurrentBalance: 3250.00}, // Family member
                {UserID: 12, CurrentBalance: 1450.50}, // Family member
                {UserID: 13, CurrentBalance: 2780.25}, // Family member
        }

        for i := range accounts {
                if err := db.Create(&accounts[i]).Error; err != nil {
                        log.Printf("Error seeding energy credit account for user %d: %v", accounts[i].UserID, err)
                }
        }

        solarID := "ES001"
        windID := "ES002"
        gridID := "ES003"

        now := time.Now()

        ledgerEntries := []models.EnergyCreditLedgerEntry{
                // Fleet Manager (accounts[0])
                {AccountID: accounts[0].ID, EntryType: "credit", Amount: 500.0, Reason: "earn", EnergySourceID: &solarID, Description: "Solar charging session credits"},
                {AccountID: accounts[0].ID, EntryType: "credit", Amount: 1000.0, Reason: "earn", EnergySourceID: &windID, Description: "Wind energy credits"},
                {AccountID: accounts[0].ID, EntryType: "credit", Amount: 1000.0, Reason: "earn", EnergySourceID: &gridID, Description: "Grid charging credits"},
                // CPO Manager (accounts[1])
                {AccountID: accounts[1].ID, EntryType: "credit", Amount: 2000.0, Reason: "earn", EnergySourceID: &solarID, Description: "Solar station generation credits"},
                {AccountID: accounts[1].ID, EntryType: "credit", Amount: 1500.0, Reason: "earn", EnergySourceID: &windID, Description: "Wind turbine contribution"},
                {AccountID: accounts[1].ID, EntryType: "credit", Amount: 1000.0, Reason: "earn", EnergySourceID: &gridID, Description: "Grid supply credits"},
                // Discom Manager (accounts[2])
                {AccountID: accounts[2].ID, EntryType: "credit", Amount: 3500.0, Reason: "earn", EnergySourceID: &solarID, Description: "Solar power purchase agreement credits"},
                {AccountID: accounts[2].ID, EntryType: "credit", Amount: 2800.0, Reason: "earn", EnergySourceID: &windID, Description: "Wind farm allocation credits"},
                {AccountID: accounts[2].ID, EntryType: "credit", Amount: 2000.0, Reason: "earn", EnergySourceID: &gridID, Description: "Grid balancing credits"},
                {AccountID: accounts[2].ID, EntryType: "debit", Amount: 300.0, Reason: "adjustment", EnergySourceID: &solarID, Description: "REC certificate settlement"},
                {AccountID: accounts[2].ID, EntryType: "credit", Amount: 750.5, Reason: "earn", EnergySourceID: &solarID, Description: "Renewable energy bonus allocation"},
                // Driver (accounts[3])
                {AccountID: accounts[3].ID, EntryType: "credit", Amount: 750.0, Reason: "earn", EnergySourceID: &solarID, Description: "Solar charging session credits"},
                {AccountID: accounts[3].ID, EntryType: "credit", Amount: 500.5, Reason: "earn", EnergySourceID: &gridID, Description: "Grid charging credits"},
                // B2C Customer (accounts[4])
                {AccountID: accounts[4].ID, EntryType: "credit", Amount: 890.0, Reason: "earn", EnergySourceID: &windID, Description: "Wind energy credits"},
                // Family members (accounts[5], accounts[6], accounts[7])
                {AccountID: accounts[5].ID, EntryType: "credit", Amount: 2000.0, Reason: "earn", EnergySourceID: &solarID, Description: "Solar panel contribution"},
                {AccountID: accounts[5].ID, EntryType: "credit", Amount: 1500.0, Reason: "earn", EnergySourceID: &windID, Description: "Wind energy credits"},
                {AccountID: accounts[6].ID, EntryType: "credit", Amount: 1450.5, Reason: "earn", EnergySourceID: &gridID, Description: "Grid charging credits"},
                {AccountID: accounts[7].ID, EntryType: "credit", Amount: 2780.25, Reason: "earn", EnergySourceID: &solarID, Description: "Solar charging session credits"},
        }

        for i := range ledgerEntries {
                if err := db.Create(&ledgerEntries[i]).Error; err != nil {
                        log.Printf("Error seeding ledger entry: %v", err)
                }
        }

        completedAt := now
        transfers := []models.EnergyCreditTransfer{
                {FromAccountID: accounts[2].ID, ToAccountID: accounts[1].ID, Amount: 500.0, Status: "completed", EnergySourceID: &solarID, Description: "Solar REC allocation to CPO", CompletedAt: &completedAt},
                {FromAccountID: accounts[2].ID, ToAccountID: accounts[0].ID, Amount: 200.0, Status: "completed", EnergySourceID: &windID, Description: "Wind credits incentive for fleet", CompletedAt: &completedAt},
                {FromAccountID: accounts[5].ID, ToAccountID: accounts[6].ID, Amount: 250.0, Status: "completed", EnergySourceID: &solarID, Description: "Family credit share", CompletedAt: &completedAt},
        }

        for i := range transfers {
                if err := db.Create(&transfers[i]).Error; err != nil {
                        log.Printf("Error seeding transfer: %v", err)
                        continue
                }

                debitEntry := models.EnergyCreditLedgerEntry{
                        AccountID:             transfers[i].FromAccountID,
                        EntryType:             "debit",
                        Amount:                transfers[i].Amount,
                        Reason:                "transfer_out",
                        EnergySourceID:        transfers[i].EnergySourceID,
                        CounterpartyAccountID: &transfers[i].ToAccountID,
                        TransferID:            &transfers[i].ID,
                        Description:           transfers[i].Description,
                }
                db.Create(&debitEntry)

                creditEntry := models.EnergyCreditLedgerEntry{
                        AccountID:             transfers[i].ToAccountID,
                        EntryType:             "credit",
                        Amount:                transfers[i].Amount,
                        Reason:                "transfer_in",
                        EnergySourceID:        transfers[i].EnergySourceID,
                        CounterpartyAccountID: &transfers[i].FromAccountID,
                        TransferID:            &transfers[i].ID,
                        Description:           transfers[i].Description,
                }
                db.Create(&creditEntry)
        }
}
