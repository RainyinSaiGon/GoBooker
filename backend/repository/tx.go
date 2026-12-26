package repository

import (
	"database/sql"
	"errors"

	"github.com/jackc/pgx/v5/pgconn"
)

const maxTxAttempts = 5

// withTx runs fn in a transaction. CockroachDB asks the client to retry when
// concurrent transactions conflict (SQLSTATE 40001), so fn may run again.
func withTx(db *sql.DB, fn func(*sql.Tx) error) error {
	var err error
	for range maxTxAttempts {
		if err = runTx(db, fn); !hasCode(err, "40001") {
			return err
		}
	}
	return err
}

func runTx(db *sql.DB, fn func(*sql.Tx) error) error {
	tx, err := db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback() // no effect after a commit
	if err := fn(tx); err != nil {
		return err
	}
	return tx.Commit()
}

// requireOneRow turns a write that matched nothing into sql.ErrNoRows.
func requireOneRow(res sql.Result, err error) error {
	if err != nil {
		return err
	}
	n, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if n == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func hasCode(err error, code string) bool {
	var pgErr *pgconn.PgError
	return errors.As(err, &pgErr) && pgErr.Code == code
}

// IsUniqueViolation reports whether a unique index rejected the write.
func IsUniqueViolation(err error) bool { return hasCode(err, "23505") }

// IsForeignKeyViolation reports whether another table still refers to the row.
func IsForeignKeyViolation(err error) bool { return hasCode(err, "23503") }
