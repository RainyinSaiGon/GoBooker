package main

import (
	"backend/config"
	"backend/handler"
	"backend/middleware"
	"backend/migrations"
	"backend/model"
	"backend/repository"
	"backend/service"
	"database/sql"
	"errors"
	"log"
	"net/http"
	"time"

	_ "github.com/jackc/pgx/v5/stdlib"

	"github.com/gorilla/mux"
)

func main() {
	cfg := config.Load()

	db, err := sql.Open("pgx", cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("failed to open database: %v", err)
	}
	defer db.Close()

	if err := db.Ping(); err != nil {
		log.Fatalf("failed to connect to database: %v", err)
	}
	log.Println("database connection established")

	if err := migrations.Run(db); err != nil {
		log.Fatalf("failed to migrate database: %v", err)
	}

	// Repositories
	userRepo := repository.NewUserRepository(db)
	authRepo := repository.NewAuthRepository(db)
	concertRepo := repository.NewConcertRepository(db)
	bookingRepo := repository.NewBookingRepository(db)

	// Services
	userSvc := service.NewUserService(userRepo)
	authSvc := service.NewAuthService(authRepo, cfg.JWTSecret, cfg.JWTRefreshSecret)
	concertSvc := service.NewConcertService(concertRepo)
	bookingSvc := service.NewBookingService(bookingRepo)

	if err := createFirstAdmin(userSvc, cfg.AdminEmail, cfg.AdminPassword); err != nil {
		log.Fatalf("failed to create the admin account: %v", err)
	}

	// Handlers
	userHandler := handler.NewUserHandler(userSvc)
	authHandler := handler.NewAuthHandler(authSvc)
	concertHandler := handler.NewConcertHandler(concertSvc)
	bookingHandler := handler.NewBookingHandler(bookingSvc)

	// Single root router
	r := mux.NewRouter()

	// API subrouter
	apiV1 := r.PathPrefix("/api/v1").Subrouter()

	// Public Health endpoint
	apiV1.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		w.Write([]byte(`{"status":"ok"}`))
	}).Methods(http.MethodGet)

	// Public Auth subrouter
	authRouter := apiV1.PathPrefix("/auth").Subrouter()
	handler.RegisterAuthRoutes(authRouter, authHandler)
	authRouter.HandleFunc("/register", userHandler.CreateUser).Methods(http.MethodPost)

	// Protected Concert subrouter
	concertRouter := apiV1.PathPrefix("/concerts").Subrouter()
	concertRouter.Use(middleware.JWTMiddleware(cfg.JWTSecret))
	handler.RegisterConcertRoutes(concertRouter, concertHandler, bookingHandler)

	// Protected Bookings subrouter: the signed-in user's own bookings
	bookingRouter := apiV1.PathPrefix("/bookings").Subrouter()
	bookingRouter.Use(middleware.JWTMiddleware(cfg.JWTSecret))
	handler.RegisterBookingRoutes(bookingRouter, bookingHandler)

	// Protected Users subrouter: managing accounts is for admins
	userRouter := apiV1.PathPrefix("/users").Subrouter()
	userRouter.Use(middleware.JWTMiddleware(cfg.JWTSecret), middleware.RequireAdmin)
	handler.RegisterUserRoutes(userRouter, userHandler)

	// Middleware applied to the whole server (outermost → innermost)
	chain := middleware.CORSMiddleware(cfg.AllowedOrigin)(
		middleware.Recovery(
			middleware.Logger(r),
		),
	)

	srv := &http.Server{
		Addr:         ":" + cfg.Port,
		Handler:      chain,
		ReadTimeout:  10 * time.Second,
		WriteTimeout: 10 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	log.Printf("listening on :%s", cfg.Port)
	if err := srv.ListenAndServe(); err != nil {
		log.Fatal(err)
	}
}

// createFirstAdmin creates the admin account from the environment, so a new
// database has someone who can add concerts. An existing account is left alone.
func createFirstAdmin(users service.UserService, email, password string) error {
	if email == "" || password == "" {
		return nil
	}
	_, err := users.CreateUser(model.User{Name: "Admin", Email: email, Password: password, Role: model.RoleAdmin})
	if errors.Is(err, service.ErrDuplicateEmail) {
		return nil
	}
	return err
}
