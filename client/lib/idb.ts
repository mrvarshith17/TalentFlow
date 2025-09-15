// Minimal IndexedDB wrapper with Promise API and typed object stores
// Stores: jobs, candidates, assessments, timelines, responses, meta

export type IDBJob = {
  id: string;
  title: string;
  slug: string;
  status: "active" | "archived";
  tags: string[];
  order: number;
  createdAt: number;
  updatedAt: number;
};

export type IDBCandidate = {
  id: string;
  name: string;
  email: string;
  jobId: string;
  stage: "applied" | "screen" | "tech" | "offer" | "hired" | "rejected";
  createdAt: number;
  updatedAt: number;
};

export type IDBAssessment = {
  jobId: string;
  schema: unknown;
  updatedAt: number;
};

export type IDBTimelineEvent = {
  id: string;
  candidateId: string;
  type: "stage_change" | "note";
  message: string;
  at: number;
};

export type IDBResponse = {
  id: string; // `${jobId}:${candidateId}` or uuid
  jobId: string;
  candidateId: string;
  payload: unknown;
  submittedAt: number;
};

export type Stores = {
  jobs: IDBJob;
  candidates: IDBCandidate;
  assessments: IDBAssessment;
  timelines: IDBTimelineEvent;
  responses: IDBResponse;
  meta: { key: string; value: unknown };
};

type StoreName = keyof Stores;

type ExtractStoreKey<S extends StoreName> = Stores[S] extends { id: infer K }
  ? K
  : Stores[S] extends { jobId: infer K }
  ? K
  : string;

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open("talentflow", 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("jobs")) {
        const s = db.createObjectStore("jobs", { keyPath: "id" });
        s.createIndex("by_order", "order", { unique: false });
        s.createIndex("by_slug", "slug", { unique: true });
      }
      if (!db.objectStoreNames.contains("candidates")) {
        const s = db.createObjectStore("candidates", { keyPath: "id" });
        s.createIndex("by_stage", "stage", { unique: false });
        s.createIndex("by_job", "jobId", { unique: false });
      }
      if (!db.objectStoreNames.contains("assessments")) {
        db.createObjectStore("assessments", { keyPath: "jobId" });
      }
      if (!db.objectStoreNames.contains("timelines")) {
        db.createObjectStore("timelines", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("responses")) {
        db.createObjectStore("responses", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("meta")) {
        db.createObjectStore("meta", { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx<S extends StoreName>(db: IDBDatabase, store: S, mode: IDBTransactionMode) {
  return db.transaction(store, mode).objectStore(store);
}

export async function getAll<S extends StoreName>(store: S): Promise<Stores[S][]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = tx(db, store, "readonly").getAll();
    req.onsuccess = () => resolve(req.result as Stores[S][]);
    req.onerror = () => reject(req.error);
  });
}

export async function getById<S extends StoreName>(store: S, id: ExtractStoreKey<S>): Promise<Stores[S] | undefined> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = tx(db, store, "readonly").get(id as IDBValidKey);
    req.onsuccess = () => resolve(req.result as Stores[S] | undefined);
    req.onerror = () => reject(req.error);
  });
}

export async function put<S extends StoreName>(store: S, value: Stores[S]): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = tx(db, store, "readwrite").put(value as any);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function bulkPut<S extends StoreName>(store: S, values: Stores[S][]): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const storeObj = tx(db, store, "readwrite");
    let i = 0;
    function next() {
      if (i >= values.length) return resolve();
      const req = storeObj.put(values[i++] as any);
      req.onsuccess = next;
      req.onerror = () => reject(req.error);
    }
    next();
  });
}

export async function del<S extends StoreName>(store: S, id: ExtractStoreKey<S>): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = tx(db, store, "readwrite").delete(id as IDBValidKey);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function setMeta<T = unknown>(key: string, value: T): Promise<void> {
  await put("meta", { key, value } as any);
}

export async function getMeta<T = unknown>(key: string): Promise<T | undefined> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = tx(db, "meta", "readonly").get(key);
    req.onsuccess = () => {
      const rec = req.result as { key: string; value: T } | undefined;
      resolve(rec?.value);
    };
    req.onerror = () => reject(req.error);
  });
}
