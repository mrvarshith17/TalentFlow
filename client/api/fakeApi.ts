import { getAll, getById, put, bulkPut, del, type IDBJob } from "@/lib/idb";
import { openDB } from "@/lib/idb";
import type { IDBCandidate, IDBAssessment, IDBTimelineEvent, IDBResponse } from "@/lib/idb";

export type GetJobsParams = {
  search?: string;
  status?: "active" | "archived" | "";
  tags?: string[];
  page?: number;
  pageSize?: number;
  sort?: "order_asc" | "order_desc" | "created_desc" | "title_asc";
};

export type PagedResult<T> = { items: T[]; total: number; page: number; pageSize: number };

const latency = { min: 200, max: 1200 };
const writeErrorRate = 0.08; // 8%

function delay() {
  const ms = Math.floor(Math.random() * (latency.max - latency.min + 1)) + latency.min;
  return new Promise((r) => setTimeout(r, ms));
}

function maybeFailWrite() {
  if (Math.random() < writeErrorRate) {
    const err = new Error("Network error. Please try again.");
    (err as any).retryable = true;
    throw err;
  }
}

function normalize(s?: string) {
  return (s || "").trim().toLowerCase();
}

// JOBS
export async function getJobs(params: GetJobsParams = {}): Promise<PagedResult<IDBJob>> {
  await delay();
  const { search = "", status = "", tags = [], page = 1, pageSize = 10, sort = "order_asc" } = params;
  const all = await getAll("jobs");

  let filtered = all.filter((j) => {
    const matchSearch = normalize(search)
      ? j.title.toLowerCase().includes(normalize(search)) || j.slug.toLowerCase().includes(normalize(search))
      : true;
    const matchStatus = status ? j.status === status : true;
    const matchTags = tags.length ? tags.every((t) => j.tags.includes(t)) : true;
    return matchSearch && matchStatus && matchTags;
  });

  switch (sort) {
    case "order_desc":
      filtered.sort((a, b) => b.order - a.order);
      break;
    case "created_desc":
      filtered.sort((a, b) => b.createdAt - a.createdAt);
      break;
    case "title_asc":
      filtered.sort((a, b) => a.title.localeCompare(b.title));
      break;
    default:
      filtered.sort((a, b) => a.order - b.order);
  }

  const total = filtered.length;
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const items = filtered.slice(start, end);
  return { items, total, page, pageSize };
}

export async function createJob(input: { title: string; slug: string; tags: string[]; status?: IDBJob["status"] }): Promise<IDBJob> {
  await delay();
  maybeFailWrite();
  const now = Date.now();
  const existing = await getAll("jobs");
  if (existing.some((j) => j.slug.toLowerCase() === input.slug.toLowerCase())) {
    throw Object.assign(new Error("Slug must be unique"), { code: "SLUG_NOT_UNIQUE" });
  }
  const maxOrder = existing.reduce((m, j) => Math.max(m, j.order), -1);
  const job: IDBJob = {
    id: crypto.randomUUID(),
    title: input.title.trim(),
    slug: input.slug.trim(),
    status: input.status ?? "active",
    tags: [...new Set(input.tags.map((t) => t.trim()).filter(Boolean))],
    order: maxOrder + 1,
    createdAt: now,
    updatedAt: now,
  };
  await put("jobs", job);
  return job;
}

export async function updateJob(id: string, patch: Partial<Omit<IDBJob, "id" | "createdAt" | "order">> & { order?: number }): Promise<IDBJob> {
  await delay();
  maybeFailWrite();
  const current = (await getById("jobs", id)) as IDBJob | undefined;
  if (!current) throw new Error("Job not found");
  if (patch.slug && patch.slug !== current.slug) {
    const all = await getAll("jobs");
    if (all.some((j) => j.slug.toLowerCase() === patch.slug!.toLowerCase())) {
      throw Object.assign(new Error("Slug must be unique"), { code: "SLUG_NOT_UNIQUE" });
    }
  }
  const updated: IDBJob = { ...current, ...patch, updatedAt: Date.now() } as IDBJob;
  await put("jobs", updated);
  return updated;
}

export async function reorderJobs(fromOrder: number, toOrder: number): Promise<void> {
  await delay();
  maybeFailWrite();
  const db = await openDB();
  const jobs = await getAll("jobs");
  jobs.sort((a, b) => a.order - b.order);
  const fromIdx = jobs.findIndex((j) => j.order === fromOrder);
  const toIdx = jobs.findIndex((j) => j.order === toOrder);
  if (fromIdx === -1 || toIdx === -1) throw new Error("Invalid reorder indices");
  const [moved] = jobs.splice(fromIdx, 1);
  jobs.splice(toIdx, 0, moved);
  const updated = jobs.map((j, idx) => ({ ...j, order: idx, updatedAt: Date.now() }));
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction("jobs", "readwrite");
    const store = tx.objectStore("jobs");
    updated.forEach((j) => store.put(j));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function getJobById(id: string): Promise<IDBJob | undefined> {
  await delay();
  return (await getById("jobs", id)) as IDBJob | undefined;
}

export async function getAllJobTags(): Promise<string[]> {
  await delay();
  const all = await getAll("jobs");
  return Array.from(new Set(all.flatMap((j) => j.tags))).sort((a, b) => a.localeCompare(b));
}

// CANDIDATES
export async function getCandidates(params: { search?: string; stage?: IDBCandidate["stage"] | ""; page?: number; pageSize?: number })
  : Promise<PagedResult<IDBCandidate & { jobTitle?: string }>> {
  await delay();
  const { search = "", stage = "", page = 1, pageSize = 50 } = params || {};
  const all = await getAll("candidates");
  let filtered = all.filter((c) => {
    const matchSearch = normalize(search)
      ? c.name.toLowerCase().includes(normalize(search)) || c.email.toLowerCase().includes(normalize(search))
      : true;
    const matchStage = stage ? c.stage === stage : true;
    return matchSearch && matchStage;
  });
  const total = filtered.length;
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const items = filtered.slice(start, end);
  // Enrich with job title
  const jobs = await getAll("jobs");
  const itemsWithJob = items.map((c) => ({ ...c, jobTitle: jobs.find((j) => j.id === c.jobId)?.title }));
  return { items: itemsWithJob, total, page, pageSize };
}

export async function createCandidate(input: { name: string; email: string; jobId: string; stage?: IDBCandidate["stage"] }): Promise<IDBCandidate> {
  await delay();
  maybeFailWrite();
  const now = Date.now();
  const candidate: IDBCandidate = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    email: input.email.trim(),
    jobId: input.jobId,
    stage: input.stage ?? "applied",
    createdAt: now,
    updatedAt: now,
  };
  await put("candidates", candidate);
  // timeline entry
  const event: IDBTimelineEvent = {
    id: crypto.randomUUID(),
    candidateId: candidate.id,
    type: "stage_change",
    message: `Initial stage: ${candidate.stage}`,
    at: now,
  };
  await put("timelines", event as any);
  return candidate;
}

export async function updateCandidate(id: string, patch: Partial<IDBCandidate> & { note?: string }): Promise<IDBCandidate> {
  await delay();
  maybeFailWrite();
  const cur = (await getById("candidates", id)) as IDBCandidate | undefined;
  if (!cur) throw new Error("Candidate not found");
  const updated: IDBCandidate = { ...cur, ...patch, updatedAt: Date.now() };
  await put("candidates", updated);
  if (patch.stage && patch.stage !== cur.stage) {
    await put("timelines", {
      id: crypto.randomUUID(),
      candidateId: id,
      type: "stage_change",
      message: `${cur.stage} → ${patch.stage}`,
      at: Date.now(),
    } as any);
  }
  if (patch.note) {
    await put("timelines", {
      id: crypto.randomUUID(),
      candidateId: id,
      type: "note",
      message: patch.note,
      at: Date.now(),
    } as any);
  }
  return updated;
}

export async function getCandidateTimeline(id: string): Promise<IDBTimelineEvent[]> {
  await delay();
  const events = await getAll("timelines");
  return events.filter((e) => e.candidateId === id).sort((a, b) => a.at - b.at);
}

export async function getCandidateById(id: string): Promise<IDBCandidate | null> {
  await delay();
  const c = (await getById("candidates", id)) as IDBCandidate | undefined;
  return c ?? null;
}

// ASSESSMENTS
export async function getAssessment(jobId: string): Promise<IDBAssessment | undefined> {
  await delay();
  return (await getById("assessments", jobId)) as IDBAssessment | undefined;
}

export async function putAssessment(jobId: string, schema: unknown): Promise<IDBAssessment> {
  await delay();
  maybeFailWrite();
  const rec: IDBAssessment = { jobId, schema, updatedAt: Date.now() };
  await put("assessments", rec);
  return rec;
}

export async function submitAssessment(jobId: string, candidateId: string, payload: unknown): Promise<void> {
  await delay();
  maybeFailWrite();
  const res: IDBResponse = {
    id: `${jobId}:${candidateId}:${crypto.randomUUID()}`,
    jobId,
    candidateId,
    payload,
    submittedAt: Date.now(),
  };
  await put("responses", res as any);
}
