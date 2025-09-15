import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "react-router-dom";
import { getJobById, getAssessment } from "@/api/fakeApi";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function JobDetail() {
  const { jobId } = useParams();
  const { data: job, isLoading } = useQuery({ queryKey: ["job", jobId], queryFn: () => getJobById(jobId!), enabled: !!jobId });
  const { data: assessment } = useQuery({ queryKey: ["assessment", jobId], queryFn: async () => (await getAssessment(jobId!)) ?? null, enabled: !!jobId });

  if (isLoading) return <div className="container mx-auto max-w-4xl p-6">Loading…</div>;
  if (!job) return (
    <div className="container mx-auto max-w-4xl p-6">
      <div className="rounded-md border p-6">
        <div className="text-lg font-semibold mb-2">Job not found</div>
        <Button variant="outline" asChild>
          <Link to="/jobs">Back to Jobs</Link>
        </Button>
      </div>
    </div>
  );

  const sections = (assessment?.schema as any)?.sections || [];
  const questionCount = sections.reduce((sum: number, s: any) => sum + (s.questions?.length || 0), 0);

  return (
    <div className="container mx-auto max-w-4xl p-6 sm:p-8">
      <div className="mb-6">
        <Button variant="outline" asChild>
          <Link to="/jobs">Back</Link>
        </Button>
      </div>
      <div className="rounded-md border p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{job.title}</h1>
            <div className="text-muted-foreground">/{job.slug}</div>
          </div>
          <Badge variant={job.status === "active" ? "default" : "secondary"}>{job.status}</Badge>
        </div>
        <div className="mt-4">
          <div className="text-sm font-medium">Tags</div>
          <div className="mt-1 flex flex-wrap gap-2">
            {job.tags.map((t) => (
              <span key={t} className="rounded-full bg-accent px-2 py-0.5 text-xs text-accent-foreground">{t}</span>
            ))}
          </div>
        </div>

        <div className="mt-6 rounded-md border p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-muted-foreground">Assessment</div>
              {assessment ? (
                <div className="text-sm">{sections.length} sections • {questionCount} questions</div>
              ) : (
                <div className="text-sm text-muted-foreground">No assessment yet for this job.</div>
              )}
            </div>
            <Button asChild>
              <Link to={`/assessments?jobId=${job.id}`}>{assessment ? "Edit" : "Create"} Assessment</Link>
            </Button>
          </div>
        </div>

        <div className="mt-6 text-sm text-muted-foreground">
          More job details and related candidates will appear here.
        </div>
      </div>
    </div>
  );
}
