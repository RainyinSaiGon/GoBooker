package handler_test

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"backend/handler"
	"backend/middleware"
	"backend/model"

	"github.com/golang-jwt/jwt/v5"
	"github.com/gorilla/mux"
)

const testSecret = "test-secret"

func tokenFor(t *testing.T, role string) string {
	t.Helper()
	token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"user_id": "u1", "email": "u1@example.com", "role": role,
		"exp": time.Now().Add(time.Minute).Unix(),
	}).SignedString([]byte(testSecret))
	if err != nil {
		t.Fatal(err)
	}
	return token
}

// Customers and strangers must be stopped before the handler runs, so the nil
// services here are never reached.
func TestOnlyAdminsChangeConcerts(t *testing.T) {
	r := mux.NewRouter()
	sub := r.PathPrefix("/concerts").Subrouter()
	sub.Use(middleware.JWTMiddleware(testSecret))
	handler.RegisterConcertRoutes(sub, handler.NewConcertHandler(nil), handler.NewBookingHandler(nil))

	for _, tc := range []struct{ method, path string }{
		{http.MethodPost, "/concerts"},
		{http.MethodPut, "/concerts/1"},
		{http.MethodDelete, "/concerts/1"},
	} {
		for _, who := range []struct {
			name, token string
			want        int
		}{
			{"no token", "", http.StatusUnauthorized},
			{"customer", tokenFor(t, model.RoleCustomer), http.StatusForbidden},
			{"token without a role", tokenFor(t, ""), http.StatusForbidden},
		} {
			req := httptest.NewRequest(tc.method, tc.path, strings.NewReader("{}"))
			if who.token != "" {
				req.Header.Set("Authorization", "Bearer "+who.token)
			}
			rr := httptest.NewRecorder()
			r.ServeHTTP(rr, req)
			if rr.Code != who.want {
				t.Errorf("%s %s as %s = %d, want %d", tc.method, tc.path, who.name, rr.Code, who.want)
			}
		}
	}
}
