import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { useNavigate, useSearchParams } from "react-router-dom";

export default function AuthPage() {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const nav = useNavigate();
  const [params] = useSearchParams();

  function submit() {
    if (mode === "signup") {
      signup(email, password);
      alert("Account created locally. Now login.");
      setMode("login");
    } else {
      const ok = login(email, password);
      if (!ok) alert("Invalid credentials. Try admin@talentflow.dev / admin123");
      else nav(params.get("redirect") || "/");
    }
  }

  return (
    <div className="container mx-auto max-w-md p-6 sm:p-10">
      <div className="rounded-md border p-6">
        <h1 className="text-2xl font-bold tracking-tight">{mode === "login" ? "Login" : "Sign Up"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Default admin: admin@talentflow.dev / admin123</p>
        <div className="mt-4 space-y-3">
          <div>
            <label className="text-xs text-muted-foreground">Email</label>
            <input className="mt-1 w-full rounded-md border bg-background p-2" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Password</label>
            <input type="password" className="mt-1 w-full rounded-md border bg-background p-2" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <Button className="w-full" onClick={submit}>{mode === "login" ? "Login" : "Create Account"}</Button>
          <button className="text-sm text-primary underline" onClick={() => setMode(mode === "login" ? "signup" : "login")}>{mode === "login" ? "Create an account" : "Have an account? Login"}</button>
        </div>
      </div>
    </div>
  );
}
