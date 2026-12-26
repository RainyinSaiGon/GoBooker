"use client";

import { useState } from "react";
import { useAuthStore } from "@/lib/store/authStore";
import { apiClient } from "@/hooks";

export default function LoginForm() {
  const { setToken } = useAuthStore();
  const [registering, setRegistering] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const handleLogin = async (e: React.SubmitEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    try {
      if (registering) {
        await apiClient.post("/auth/register", { name, email, password });
        setRegistering(false); // the account exists now, so a retry only signs in
      }
      const response = await apiClient.post<{ token: string }>("/auth/login", { email, password });
      setToken(response.data.token);
    } catch (err: any) {
      const msg = err.response?.data?.error || err.message || "Invalid credentials";
      setLoginError(msg);
    } finally {
      setLoginLoading(false);
    }
  };

  return (
    <div className="flex-center animate-fade-in" style={{ minHeight: "100vh", padding: "1rem" }}>
      <div className="card" style={{ maxWidth: "450px", width: "100%" }}>
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <h1 style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>GoBooker</h1>
        </div>

        {loginError && <div className="alert alert-danger">{loginError}</div>}

        <form onSubmit={handleLogin}>
          {registering && (
            <div className="form-group">
              <label className="form-label" htmlFor="name">Name</label>
              <input
                id="name"
                type="text"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              className="form-input"
              placeholder="admin@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: "1.5rem" }}>
            <label className="form-label" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={registering ? 8 : undefined}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={loginLoading}>

            {loginLoading ? "Please wait..." : registering ? "Create Account" : "Sign In"}
          </button>
        </form>

        <button
          type="button"
          className="text-link"
          style={{ marginTop: "1.25rem" }}
          onClick={() => {
            setRegistering(!registering);
            setLoginError("");
          }}
        >
          {registering ? "I already have an account" : "Create an account"}
        </button>
      </div>
    </div>
  );
}
