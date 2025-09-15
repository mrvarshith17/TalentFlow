import "./global.css";

import { Toaster } from "@/components/ui/toaster";
import { createRoot } from "react-dom/client";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Link, Outlet } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import JobsPage from "./pages/Jobs";
import JobDetail from "./pages/JobDetail";
import { useEffect } from "react";
import { seedIfEmpty } from "@/lib/seed";
import { cn } from "@/lib/utils";
import { startMockServer } from "@/mocks/browser";
import { AuthProvider, RequireAuth, useAuth } from "@/lib/auth";
import CandidatesPage from "./pages/Candidates";
import CandidatesBoard from "./pages/CandidatesBoard";
import CandidateProfile from "./pages/CandidateProfile";
import AssessmentsPage from "./pages/Assessments";
import AuthPage from "./pages/Auth";

const queryClient = new QueryClient();

function Layout() {
  useEffect(() => {
    startMockServer();
    seedIfEmpty();
  }, []);
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-background">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="container mx-auto flex max-w-7xl items-center justify-between p-4">
          <Link to="/" className="flex items-center gap-2 font-extrabold tracking-tight">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">TF</span>
            <span className="text-lg">TalentFlow</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <NavLink to="/">Home</NavLink>
            <NavLink to="/jobs">Jobs</NavLink>
            <NavLink to="/candidates">Candidates</NavLink>
            <NavLink to="/assessments">Assessments</NavLink>
            <AuthNav />
          </nav>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}

function NavLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link to={to} className={cn("rounded-md px-3 py-1.5 hover:bg-accent hover:text-accent-foreground")}>{children}</Link>
  );
}

function AuthNav() {
  const { user, logout } = useAuth();
  if (!user) return <NavLink to="/login">Login</NavLink>;
  return (
    <div className="flex items-center gap-2">
      <span className="rounded-md bg-muted px-2 py-1 text-xs">{user.email}</span>
      <button className="rounded-md px-3 py-1.5 hover:bg-accent" onClick={logout}>Logout</button>
    </div>
  );
}

function Placeholder({ title }: { title: string }) {
  return (
    <div className="container mx-auto max-w-6xl p-6 sm:p-10">
      <div className="rounded-md border p-8">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-muted-foreground">This screen will be implemented next. Continue prompting to fill it in.</p>
      </div>
    </div>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Index />} />
              <Route path="/jobs" element={<RequireAuth><JobsPage /></RequireAuth>} />
              <Route path="/jobs/:jobId" element={<RequireAuth><JobDetail /></RequireAuth>} />
              <Route path="/candidates" element={<RequireAuth><CandidatesPage /></RequireAuth>} />
              <Route path="/candidates/board" element={<RequireAuth><CandidatesBoard /></RequireAuth>} />
              <Route path="/candidates/:id" element={<RequireAuth><CandidateProfile /></RequireAuth>} />
              <Route path="/assessments" element={<RequireAuth><AssessmentsPage /></RequireAuth>} />
              <Route path="/login" element={<AuthPage />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

createRoot(document.getElementById("root")!).render(<App />);
