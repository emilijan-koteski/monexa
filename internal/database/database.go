package database

import (
	"context"
	"log"
	"os"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/stdlib"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

// ConnectDB initializes and returns a Gorm database instance.
// DATABASE_URL is a libpq/pgx URL, e.g. postgres://user:pass@host:5432/db?sslmode=disable
func ConnectDB() *gorm.DB {
	dsn := os.Getenv("DATABASE_URL")

	logLevel := logger.Info
	if os.Getenv("APP_ENV") == "production" {
		logLevel = logger.Warn
	}

	dialector := postgres.New(postgres.Config{
		DSN:          dsn,
		OptionOpenDB: []stdlib.OptionOpenDB{stdlib.OptionBeforeConnect(describeEveryQuery)},
	})
	db, err := gorm.Open(dialector, &gorm.Config{
		Logger: logger.Default.LogMode(logLevel),
	})
	if err != nil {
		log.Fatal("⛔ Exit!!! Failed to connect database")
	}

	sqlDB, err := db.DB()
	if err != nil {
		log.Fatal("⛔ Exit!!! Failed to configure database")
	}

	sqlDB.SetMaxIdleConns(10)
	sqlDB.SetMaxOpenConns(100)
	sqlDB.SetConnMaxLifetime(30 * time.Minute)

	err = sqlDB.Ping()
	if err != nil {
		log.Fatal("⛔ Exit!!! Failed to ping database")
	}

	return db
}

// describeEveryQuery stops pgx from keeping prepared statements. They fail once in the old container when a deploy adds a column.
func describeEveryQuery(_ context.Context, config *pgx.ConnConfig) error {
	config.DefaultQueryExecMode = pgx.QueryExecModeDescribeExec
	return nil
}
