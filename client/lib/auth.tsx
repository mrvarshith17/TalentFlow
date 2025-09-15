import React, { createContext, useContext, useEffect, useState } from "react";

export type User = { email: string } | null;

const AuthCtx = createContext<{ user: User; login: (email: string, password: string) => boolean; logout: () => void; signup: (email: string, password: string) => void }>({ user: null, login: () => false, logout: () => {}, signup: () => {} });

const KEY = "talentflow_auth";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(null);
  useEffect(() => {
    const raw = localStorage.getItem(KEY);
    if (raw) setUser(JSON.parse(raw));
  }, []);
  function login(email: string, password: string) {
    const creds = JSON.parse(localStorage.getItem("talentflow_creds") || "{}") as Record<string, string>;
    if (creds[email] && creds[email] === password) {
      const u = { email } as User;
      setUser(u);
      localStorage.setItem(KEY, JSON.stringify(u));
      return true;
    }
    // Allow default admin
    if (email === "admin@talentflow.dev" && password === "admin123") {
      const u = { email } as User;
      setUser(u);
      localStorage.setItem(KEY, JSON.stringify(u));
      return true;
    }
    return false;
  }
  function logout() {
    setUser(null);
    localStorage.removeItem(KEY);
  }
  function signup(email: string, password: string) {
    const creds = JSON.parse(localStorage.getItem("talentflow_creds") || "{}") as Record<string, string>;
    creds[email] = password;
    localStorage.setItem("talentflow_creds", JSON.stringify(creds));
  }
  return <AuthCtx.Provider value={{ user, login, logout, signup }}>{children}</AuthCtx.Provider>;
}

export function useAuth() { return useContext(AuthCtx); }

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [loc, setLoc] = React.useState<string>("/");
  React.useEffect(() => {
    setLoc(window.location.pathname + window.location.search);
  }, []);
  if (!user) return (
    <div className="container mx-auto max-w-4xl p-6">
      <div className="rounded-md border p-6">
        Please login to access this page. {" "}
        <a className="text-primary underline" href={`/login?redirect=${encodeURIComponent(loc)}`}>Go to Login</a>
      </div>
    </div>
  );
  return <>{children}</>;
}
