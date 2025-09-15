import { bulkPut, getAll, getMeta, setMeta, type IDBAssessment, type IDBCandidate, type IDBJob, type IDBTimelineEvent } from "./idb";

const JOB_TAGS = [
  "Frontend",
  "Backend",
  "Full-Stack",
  "Infrastructure",
  "Design",
  "Data",
  "Mobile",
  "QA",
  "DevRel",
  "Security",
];

const STAGES: IDBCandidate["stage"][] = [
  "applied",
  "screen",
  "tech",
  "offer",
  "hired",
  "rejected",
];

function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFrom<T>(arr: T[], count = 1): T[] {
  const copy = [...arr];
  const res: T[] = [];
  for (let i = 0; i < count && copy.length; i++) {
    res.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
  }
  return res;
}

function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function jobTitle(i: number) {
  const roles = ["Engineer", "Developer", "Designer", "Manager", "Analyst", "Scientist", "Architect"];
  const levels = ["Junior", "Mid", "Senior", "Lead", "Principal"];
  const domains = ["Frontend", "Backend", "Full-Stack", "Platform", "Data", "Mobile", "Security", "QA"];
  const role = roles[i % roles.length];
  const level = levels[i % levels.length];
  const domain = domains[i % domains.length];
  return `${level} ${domain} ${role}`;
}

function randomName() {
  const first = ["Alex","Sam","Jordan","Taylor","Casey","Drew","Riley","Avery","Quinn","Morgan","Jamie","Cameron","Harper","Skyler","Rowan"]; 
  const last = ["Smith","Johnson","Brown","Taylor","Anderson","Thomas","Jackson","White","Harris","Martin","Thompson","Garcia","Martinez","Robinson","Clark"];
  return `${first[rand(0, first.length-1)]} ${last[rand(0, last.length-1)]}`;
}

function emailFromName(name: string) {
  const handle = name.toLowerCase().replace(/[^a-z]/g, "");
  const domains = ["talentflow.dev","example.com","mail.com","inbox.io"];
  return `${handle}${rand(100,9999)}@${domains[rand(0, domains.length-1)]}`;
}

export async function seedIfEmpty() {
  const seeded = await getMeta<boolean>("seeded_v1");
  if (seeded) return;

  const now = Date.now();
  const jobs: IDBJob[] = [];
  for (let i = 0; i < 25; i++) {
    const title = jobTitle(i);
    const status = Math.random() < 0.2 ? "archived" : "active" as const;
    const tags = randomFrom(JOB_TAGS, rand(1, 3));
    jobs.push({
      id: crypto.randomUUID(),
      title,
      slug: slugify(title),
      status,
      tags,
      order: i,
      createdAt: now - rand(0, 60 * 24 * 3600 * 1000),
      updatedAt: now,
    });
  }

  const candidates: IDBCandidate[] = [];
  const timelines: IDBTimelineEvent[] = [];
  for (let i = 0; i < 1000; i++) {
    const job = jobs[rand(0, jobs.length - 1)];
    const name = randomName();
    const stage = STAGES[rand(0, STAGES.length - 1)];
    const id = crypto.randomUUID();
    const createdAt = now - rand(0, 45 * 24 * 3600 * 1000);
    candidates.push({
      id,
      name,
      email: emailFromName(name),
      jobId: job.id,
      stage,
      createdAt,
      updatedAt: createdAt,
    });
    timelines.push({
      id: crypto.randomUUID(),
      candidateId: id,
      type: "stage_change",
      message: `Initial stage: ${stage}`,
      at: createdAt,
    });
  }

  const assessments: IDBAssessment[] = jobs.slice(0, 3).map((j, idx) => ({
    jobId: j.id,
    updatedAt: now,
    schema: {
      title: `${j.title} Assessment`,
      sections: [
        {
          id: crypto.randomUUID(),
          title: "General",
          questions: new Array(6).fill(0).map((_, i) => ({
            id: crypto.randomUUID(),
            type: i % 2 === 0 ? "short_text" : "single_choice",
            label: i % 2 === 0 ? `Short answer ${i+1}` : `Single choice ${i+1}`,
            required: Math.random() < 0.5,
            options: i % 2 === 0 ? undefined : ["Yes","No","Maybe"],
          })),
        },
        {
          id: crypto.randomUUID(),
          title: "Technical",
          questions: [
            { id: crypto.randomUUID(), type: "numeric", label: "Years of experience", required: true, min: 0, max: 40 },
            { id: crypto.randomUUID(), type: "long_text", label: "Describe a complex project you led", required: true, maxLength: 800 },
            { id: crypto.randomUUID(), type: "multi_choice", label: "Primary stacks", required: true, options: ["React","Vue","Angular","Node","Python","Go"] },
            { id: crypto.randomUUID(), type: "file", label: "Portfolio (link or upload)", required: false },
          ],
        },
      ],
    },
  }));

  await Promise.all([
    bulkPut("jobs", jobs),
    bulkPut("candidates", candidates),
    bulkPut("timelines", timelines),
    bulkPut("assessments", assessments),
  ]);

  await setMeta("seeded_v1", true);
}

export const constants = { JOB_TAGS, STAGES };
