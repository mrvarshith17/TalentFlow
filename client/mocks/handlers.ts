import { http, HttpResponse } from "msw";
import {
  getJobs,
  createJob,
  updateJob,
  reorderJobs,
  type GetJobsParams,
  // candidates
  getCandidates,
  createCandidate,
  updateCandidate,
  getCandidateTimeline,
  // assessments
  getAssessment,
  putAssessment,
  submitAssessment,
} from "@/api/fakeApi";

function parseQuery(url: URL) {
  const obj: Record<string, any> = {};
  url.searchParams.forEach((v, k) => {
    if (k === "tags") obj[k] = v.split(",").filter(Boolean);
    else if (k === "page" || k === "pageSize") obj[k] = Number(v);
    else obj[k] = v;
  });
  return obj;
}

export const handlers = [
  // Jobs
  http.get("/jobs", async ({ request }) => {
    const url = new URL(request.url);
    const params = parseQuery(url) as GetJobsParams;
    const res = await getJobs(params);
    return HttpResponse.json(res);
  }),
  http.post("/jobs", async ({ request }) => {
    const body = (await request.json()) as { title: string; slug: string; tags: string[]; status?: "active" | "archived" };
    const res = await createJob(body);
    return HttpResponse.json(res, { status: 201 });
  }),
  http.patch("/jobs/:id", async ({ params, request }) => {
    const id = params.id as string;
    const patch = (await request.json()) as any;
    const res = await updateJob(id, patch);
    return HttpResponse.json(res);
  }),
  http.patch("/jobs/:id/reorder", async ({ request }) => {
    const { fromOrder, toOrder } = (await request.json()) as { fromOrder: number; toOrder: number };
    await reorderJobs(fromOrder, toOrder);
    return HttpResponse.json({ ok: true });
  }),

  // Candidates
  http.get("/candidates", async ({ request }) => {
    const url = new URL(request.url);
    const params = parseQuery(url) as any;
    const res = await getCandidates(params);
    return HttpResponse.json(res);
  }),
  http.post("/candidates", async ({ request }) => {
    const body = (await request.json()) as any;
    const res = await createCandidate(body);
    return HttpResponse.json(res, { status: 201 });
  }),
  http.patch("/candidates/:id", async ({ params, request }) => {
    const id = params.id as string;
    const body = (await request.json()) as any;
    const res = await updateCandidate(id, body);
    return HttpResponse.json(res);
  }),
  http.get("/candidates/:id/timeline", async ({ params }) => {
    const id = params.id as string;
    const res = await getCandidateTimeline(id);
    return HttpResponse.json(res);
  }),

  // Assessments
  http.get("/assessments/:jobId", async ({ params }) => {
    const jobId = params.jobId as string;
    const res = await getAssessment(jobId);
    return HttpResponse.json(res ?? null);
  }),
  http.put("/assessments/:jobId", async ({ params, request }) => {
    const jobId = params.jobId as string;
    const schema = (await request.json()) as any;
    const res = await putAssessment(jobId, schema);
    return HttpResponse.json(res);
  }),
  http.post("/assessments/:jobId/submit", async ({ params, request }) => {
    const jobId = params.jobId as string;
    const body = (await request.json()) as { candidateId: string; payload: unknown };
    await submitAssessment(jobId, body.candidateId, body.payload);
    return HttpResponse.json({ ok: true }, { status: 201 });
  }),
];
