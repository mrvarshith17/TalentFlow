import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getAll } from "@/lib/idb";
import { Button } from "@/components/ui/button";
import { ArrowRight, Briefcase, ClipboardList, Users } from "lucide-react";
import { seedIfEmpty } from "@/lib/seed";

export default function Index() {
  const [stats, setStats] = useState({ jobsActive: 0, jobsArchived: 0, candidates: 0, assessments: 0, stages: {} as Record<string, number> });
  const [topJobs, setTopJobs] = useState<{ id: string; title: string; status: string; tags: string[] }[]>([]);

  useEffect(() => {
    (async () => {
      await seedIfEmpty();
      const jobs = await getAll("jobs");
      const candidates = await getAll("candidates");
      const assessments = await getAll("assessments");
      const stages: Record<string, number> = {};
      candidates.forEach((c) => { stages[c.stage] = (stages[c.stage] || 0) + 1; });
      setStats({
        jobsActive: jobs.filter((j) => j.status === "active").length,
        jobsArchived: jobs.filter((j) => j.status === "archived").length,
        candidates: candidates.length,
        assessments: assessments.length,
        stages,
      });
      setTopJobs(jobs.sort((a, b) => a.order - b.order).slice(0, 5).map((j) => ({ id: j.id, title: j.title, status: j.status, tags: j.tags })));
    })();
  }, []);

  const stageItems = useMemo(() => Object.entries(stats.stages), [stats.stages]);

  return (
    <div>
      <section className="bg-gradient-to-b from-primary/10 to-background">
        <div className="container mx-auto flex max-w-7xl flex-col items-start gap-6 p-6 py-12 sm:p-10 sm:py-16 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">TalentFlow</h1>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">
              A mini hiring platform to manage jobs, candidates, and assessments — front-end only with local persistence and a simulated API.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild>
                <Link to="/jobs">Manage Jobs <ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/candidates">Browse Candidates</Link>
              </Button>
              <Button variant="ghost" asChild>
                <Link to="/assessments">Assessment Builder</Link>
              </Button>
            </div>
          </div>
          <div className="grid w-full max-w-xl grid-cols-3 gap-3">
            <Stat icon={<Briefcase className="h-4 w-4" />} label="Active Jobs" value={stats.jobsActive} />
            <Stat icon={<Users className="h-4 w-4" />} label="Candidates" value={stats.candidates} />
            <Stat icon={<ClipboardList className="h-4 w-4" />} label="Assessments" value={stats.assessments} />
          </div>
        </div>
      </section>

      <section className="container mx-auto max-w-7xl p-6 sm:p-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-xl border p-6">
            <div className="mb-3 text-sm font-semibold text-muted-foreground">Jobs Board</div>
            <ul className="space-y-3">
              {topJobs.map((j) => (
                <li key={j.id} className="flex items-start justify-between gap-2">
                  <div>
                    <Link to={`/jobs/${j.id}`} className="font-medium hover:underline">{j.title}</Link>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {j.tags.map((t) => (
                        <span key={t} className="rounded-full bg-accent px-2 py-0.5 text-[10px] uppercase tracking-wide text-accent-foreground">{t}</span>
                      ))}
                    </div>
                  </div>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs capitalize">{j.status}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4">
              <Button variant="outline" asChild>
                <Link to="/jobs">Open Jobs Board</Link>
              </Button>
            </div>
          </div>

          <div className="rounded-xl border p-6">
            <div className="mb-3 text-sm font-semibold text-muted-foreground">Pipeline Overview</div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {stageItems.map(([stage, count]) => (
                <div key={stage} className="rounded-lg border p-3">
                  <div className="text-xs uppercase text-muted-foreground">{stage}</div>
                  <div className="text-2xl font-bold">{count as number}</div>
                </div>
              ))}
              {!stageItems.length && (
                <div className="text-sm text-muted-foreground">No candidates yet</div>
              )}
            </div>
            <div className="mt-4">
              <Button variant="outline" asChild>
                <Link to="/candidates">Explore Candidates</Link>
              </Button>
            </div>
          </div>

          <div className="rounded-xl border p-6">
            <div className="mb-3 text-sm font-semibold text-muted-foreground">Assessments</div>
            <p className="text-sm text-muted-foreground">Build job-specific forms with live preview, validation, and conditional logic. Persisted locally.</p>
            <div className="mt-4">
              <Button variant="outline" asChild>
                <Link to="/assessments">Open Builder</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="rounded-xl border bg-background p-4">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">{icon}{label}</div>
      <div className="mt-2 text-3xl font-bold">{value}</div>
    </div>
  );
}
