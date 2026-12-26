// Package migrations applies the SQL files in this directory, in name order.
package migrations

import (
	"database/sql"
	"embed"
	"fmt"
	"io/fs"
	"log"
)

//go:embed *.sql
var files embed.FS

// Run applies every migration that has not been recorded yet. The files use
// IF NOT EXISTS, so a run that stopped halfway can be repeated safely.
func Run(db *sql.DB) error {
	if _, err := db.Exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
		name       TEXT        PRIMARY KEY,
		applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
	)`); err != nil {
		return fmt.Errorf("creating schema_migrations: %w", err)
	}

	names, err := fs.Glob(files, "*.sql") // sorted by name
	if err != nil {
		return err
	}
	for _, name := range names {
		var applied bool
		if err := db.QueryRow(`SELECT EXISTS (SELECT 1 FROM schema_migrations WHERE name = $1)`, name).Scan(&applied); err != nil {
			return fmt.Errorf("checking %s: %w", name, err)
		}
		if applied {
			continue
		}
		sqlText, err := files.ReadFile(name)
		if err != nil {
			return err
		}
		if _, err := db.Exec(string(sqlText)); err != nil {
			return fmt.Errorf("applying %s: %w", name, err)
		}
		if _, err := db.Exec(`INSERT INTO schema_migrations (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`, name); err != nil {
			return fmt.Errorf("recording %s: %w", name, err)
		}
		log.Printf("applied migration %s", name)
	}
	return nil
}
