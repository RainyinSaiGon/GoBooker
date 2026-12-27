"use client";

import { useState } from "react";
import { useAuthStore } from "@/lib/store/authStore";
import { ArrowRight, Eye, EyeOff, Mail, LockKeyhole, UserRound } from "lucide-react";
import Brand from "./Brand";
import { useQueryClient } from "@tanstack/react-query";
import { apiClient, errorMessage } from "@/hooks";

export default function LoginForm() {
  const client = useQueryClient();
  const { setToken } = useAuthStore();
  const [visible, setVisible] = useState(false);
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
      client.clear();
      setToken(response.data.token);
    } catch (err) {
      setLoginError(errorMessage(err, "Could not connect to GoBooker. Please try again."));
    } finally {
      setLoginLoading(false);
    }
  };

  return (
    <main className="auth">
      <div className="poster">
        <Brand />
        <div className="poster-title" aria-hidden="true">
          Feel it
          <br />
          <span>live.</span>
          <svg viewBox="0 0 100 100" width="100" height="100">
            {Array.from({ length: 12 }, (_, i) => (
              <path
                key={i}
                d="M50 3v94"
                transform={`rotate(${15 * i} 50 50)`}
                stroke="currentColor"
                strokeWidth="5"
              />
            ))}
          </svg>
        </div>
      </div>
      <section className="access">
        <div className="auth-content">
          <h1>{registering ? "Create account" : "Welcome back"}</h1>
          <p className="muted">
            {registering
              ? "Join GoBooker to book seats and manage your shows."
              : "Sign in to find concerts and manage your bookings."}
          </p>
          {loginError && (
            <p className="alert danger" role="alert">
              {loginError}
            </p>
          )}
          <form onSubmit={handleLogin}>
            {registering && (
              <div className="field">
                <label htmlFor="name">Full name</label>
                <div className="control">
                  <UserRound />
                  <input
                    id="name"
                    autoComplete="name"
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
              </div>
            )}
            <div className="field">
              <label htmlFor="email">Email address</label>
              <div className="control">
                <Mail />
                <input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <div className="control">
                <LockKeyhole />
                <input
                  id="password"
                  type={visible ? "text" : "password"}
                  autoComplete={registering ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={registering ? "At least 8 characters" : "Enter your password"}
                  minLength={registering ? 8 : undefined}
                  required
                />
                <button
                  type="button"
                  className="icon"
                  onClick={() => setVisible(!visible)}
                  aria-label={visible ? "Hide password" : "Show password"}
                >
                  {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>
            <button className="btn primary wide" disabled={loginLoading}>
              {loginLoading ? "Please wait…" : registering ? "Create account" : "Sign in"}{" "}
              <ArrowRight size={20} />
            </button>
          </form>
          <p className="switch">
            {registering ? "Already have an account?" : "New to GoBooker?"}{" "}
            <button
              disabled={loginLoading}
              className="text-link"
              onClick={() => {
                setRegistering(!registering);
                setLoginError("");
                setVisible(false);
                setPassword("");
              }}
            >
              {registering ? "Sign in" : "Create an account"}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
