import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createJob,
  getAllJobTags,
  getJobs,
  reorderJobs,
  updateJob,
  type GetJobsParams,
} from "@/api/fakeApi";
import { type IDBJob } from "@/lib/idb";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { slugify } from "@/lib/strings";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, GripVertical, Pencil, Plus, Search, X } from "lucide-react";

function useJobs(params: GetJobsParams) {
  return useQuery({
    queryKey: ["jobs", params],
    queryFn: () => getJobs(params),
    keepPreviousData: true,
  });
}

type JobFormState = {
  id?: string;
  title: string;
  slug: string;
  status: IDBJob["status"];
  tags: string[];
};

export default function JobsBoard() {
  const qc = useQueryClient();
  const [filters, setFilters] = useState<GetJobsParams>({ page: 1, pageSize: 10, sort: "order_asc" });
  const { data, isFetching } = useJobs(filters);
  const { data: allTags } = useQuery({ queryKey: ["job_tags"], queryFn: getAllJobTags });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<JobFormState | null>(null);

  const createMut = useMutation({
    mutationFn: createJob,
    onSuccess: () => {
      toast.success("Job created");
      qc.invalidateQueries({ queryKey: ["jobs"] });
      qc.invalidateQueries({ queryKey: ["job_tags"] });
      setModalOpen(false);
    },
    onError: (e: any) => toast.error(e?.message || "Failed to create job"),
  });

  const updateMut = useMutation({
    mutationFn: (v: { id: string; patch: Partial<IDBJob> }) => updateJob(v.id, v.patch),
    onSuccess: () => {
      toast.success("Job updated");
      qc.invalidateQueries({ queryKey: ["jobs"] });
      qc.invalidateQueries({ queryKey: ["job_tags"] });
      setModalOpen(false);
    },
    onError: (e: any) => toast.error(e?.message || "Failed to update job"),
  });

  function openCreate() {
    setEditing({ id: undefined, title: "", slug: "", status: "active", tags: [] });
    setModalOpen(true);
  }
  function openEdit(job: IDBJob) {
    setEditing({ id: job.id, title: job.title, slug: job.slug, status: job.status, tags: job.tags });
    setModalOpen(true);
  }

  const [dragState, setDragState] = useState<{ draggingId: string | null; overOrder: number | null }>({ draggingId: null, overOrder: null });
  const optimisticRef = useRef<[unknown, unknown][]>([]);
  const lastVarsRef = useRef<{ fromOrder: number; toOrder: number } | null>(null);

  const reorderMut = useMutation({
    mutationFn: ({ fromOrder, toOrder }: { fromOrder: number; toOrder: number }) => reorderJobs(fromOrder, toOrder),
    retry: 2,
    retryDelay: (attempt) => Math.min(2000, 300 * (attempt + 1)),
    onMutate: async (vars) => {
      lastVarsRef.current = vars;
      await qc.cancelQueries({ queryKey: ["jobs"] });
      const prev = qc.getQueriesData<any>({ queryKey: ["jobs"] });
      optimisticRef.current = prev as any;
      qc.setQueriesData<any>({ queryKey: ["jobs"] }, (old: any) => {
        if (!old) return old;
        const { items, total, page, pageSize } = old as any;
        const idxA = items.findIndex((j: IDBJob) => j.order === vars.fromOrder);
        const idxB = items.findIndex((j: IDBJob) => j.order === vars.toOrder);
        if (idxA !== -1 && idxB !== -1) {
          const copy = [...items];
          const [m] = copy.splice(idxA, 1);
          copy.splice(idxB, 0, m);
          return { items: copy, total, page, pageSize };
        }
        return old;
      });
      return { prev } as const;
    },
    onError: (_err, _vars, context) => {
      if (optimisticRef.current?.length) {
        for (const [key, val] of optimisticRef.current) qc.setQueryData(key as any, val);
      }
      const vars = lastVarsRef.current;
      toast.error("Reorder failed. Rolled back.", vars
        ? { action: { label: "Retry", onClick: () => reorderMut.mutate(vars) } }
        : undefined,
      );
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["jobs"] });
    },
  });

  function handleArchiveToggle(job: IDBJob) {
    updateMut.mutate({ id: job.id, patch: { status: job.status === "active" ? "archived" : "active" } });
  }

  const pages = useMemo(() => {
    const total = data?.total ?? 0;
    const pageSize = filters.pageSize || 10;
    return Math.max(1, Math.ceil(total / pageSize));
  }, [data?.total, filters.pageSize]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Jobs</h1>
          <p className="text-muted-foreground">Create, manage, archive, and reorder openings.</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" /> New Job
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-5 flex items-center rounded-md border bg-background px-3">
          <Search className="mr-2 h-4 w-4 text-muted-foreground" />
          <input
            placeholder="Search title or slug"
            className="h-10 w-full bg-transparent outline-none"
            value={filters.search || ""}
            onChange={(e) => setFilters((f) => ({ ...f, page: 1, search: e.target.value }))}
          />
          {filters.search ? (
            <button onClick={() => setFilters((f) => ({ ...f, search: "", page: 1 }))}>
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          ) : null}
        </div>
        <div className="md:col-span-3">
          <label className="text-xs text-muted-foreground">Status</label>
          <select
            className="mt-1 w-full rounded-md border bg-background p-2"
            value={filters.status || ""}
            onChange={(e) => setFilters((f) => ({ ...f, page: 1, status: (e.target.value as any) || "" }))}
          >
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        <div className="md:col-span-4">
          <label className="text-xs text-muted-foreground">Tags</label>
          <div className="mt-1 flex flex-wrap gap-2 rounded-md border bg-background p-2">
            {(allTags || []).map((tag) => {
              const active = filters.tags?.includes(tag);
              return (
                <button
                  key={tag}
                  onClick={() =>
                    setFilters((f) => ({
                      ...f,
                      page: 1,
                      tags: active ? (f.tags || []).filter((t) => t !== tag) : [...(f.tags || []), tag],
                    }))
                  }
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-xs",
                    active ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-accent",
                  )}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-md border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr className="text-left">
              <th className="w-10 p-3"></th>
              <th className="p-3">Title</th>
              <th className="p-3">Status</th>
              <th className="p-3">Tags</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(data?.items || []).map((job) => (
              <Row
                key={job.id}
                job={job}
                onEdit={() => openEdit(job)}
                onArchive={() => handleArchiveToggle(job)}
                onDragReorder={(toOrder) => reorderMut.mutate({ fromOrder: job.order, toOrder })}
                draggingId={dragState.draggingId}
                setDragging={(draggingId) => setDragState((s) => ({ ...s, draggingId }))}
              />
            ))}
            {!data?.items?.length && (
              <tr>
                <td colSpan={5} className="p-6 text-center text-muted-foreground">
                  No jobs found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {isFetching ? "Loading…" : `${data?.total ?? 0} total`}
        </div>
        <div className="flex items-center gap-2">
          <select
            className="rounded-md border bg-background p-2 text-sm"
            value={filters.pageSize}
            onChange={(e) => setFilters((f) => ({ ...f, page: 1, pageSize: Number(e.target.value) }))}
          >
            {[10, 20, 50].map((n) => (
              <option key={n} value={n}>
                {n} / page
              </option>
            ))}
          </select>
          <Button
            variant="outline"
            size="sm"
            disabled={(filters.page || 1) <= 1}
            onClick={() => setFilters((f) => ({ ...f, page: Math.max(1, (f.page || 1) - 1) }))}
          >
            <ChevronLeft className="mr-1 h-4 w-4" /> Prev
          </Button>
          <div className="text-sm">
            Page {filters.page} / {pages}
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={(filters.page || 1) >= pages}
            onClick={() => setFilters((f) => ({ ...f, page: Math.min(pages, (f.page || 1) + 1) }))}
          >
            Next <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      </div>

      <JobModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        value={editing}
        onChange={setEditing}
        onSubmit={() => {
          if (!editing) return;
          const payload = { title: editing.title, slug: editing.slug || slugify(editing.title), tags: editing.tags, status: editing.status };
          if (editing.id) updateMut.mutate({ id: editing.id, patch: payload });
          else createMut.mutate(payload);
        }}
      />
    </div>
  );
}

function Row({ job, onEdit, onArchive, onDragReorder, draggingId, setDragging }: {
  job: IDBJob;
  onEdit: () => void;
  onArchive: () => void;
  onDragReorder: (toOrder: number) => void;
  draggingId: string | null;
  setDragging: (id: string | null) => void;
}) {
  const ref = useRef<HTMLTableRowElement>(null);

  function onDragStart(e: React.DragEvent) {
    setDragging(job.id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(job.order));
  }
  function onDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }
  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    const fromOrder = Number(e.dataTransfer.getData("text/plain"));
    if (fromOrder === job.order) return;
    onDragReorder(job.order);
    setDragging(null);
  }
  function onDragEnd() {
    setDragging(null);
  }

  return (
    <tr
      ref={ref}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      className={cn(
        "border-t align-top",
        draggingId === job.id ? "opacity-50" : undefined,
      )}
    >
      <td className="p-3"><GripVertical className="h-4 w-4 text-muted-foreground" /></td>
      <td className="p-3">
        <div className="font-medium hover:underline">
          <Link to={`/jobs/${job.id}`}>{job.title}</Link>
        </div>
        <div className="text-xs text-muted-foreground">/{job.slug}</div>
      </td>
      <td className="p-3">
        <Badge variant={job.status === "active" ? "default" : "secondary"}>{job.status}</Badge>
      </td>
      <td className="p-3">
        <div className="flex flex-wrap gap-1">
          {job.tags.map((t) => (
            <span key={t} className="rounded-full bg-accent px-2 py-0.5 text-xs text-accent-foreground">
              {t}
            </span>
          ))}
        </div>
      </td>
      <td className="p-3 text-right">
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onEdit}>
            <Pencil className="mr-1 h-4 w-4" /> Edit
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to={`/assessments?jobId=${job.id}`}>Assessment</Link>
          </Button>
          <Button variant="ghost" size="sm" onClick={onArchive}>
            {job.status === "active" ? "Archive" : "Unarchive"}
          </Button>
        </div>
      </td>
    </tr>
  );
}

function JobModal({ open, onOpenChange, value, onChange, onSubmit }: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  value: JobFormState | null;
  onChange: (v: JobFormState | null) => void;
  onSubmit: () => void;
}) {
  const isEdit = !!value?.id;

  function set<K extends keyof JobFormState>(key: K, v: JobFormState[K]) {
    if (!value) return;
    onChange({ ...value, [key]: v });
  }

  useEffect(() => {
    if (!open) onChange(null);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit job" : "Create job"}</DialogTitle>
          <DialogDescription>Title is required. Slug must be unique.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-muted-foreground">Title</label>
            <input
              className="mt-1 w-full rounded-md border bg-background p-2"
              placeholder="e.g., Senior Frontend Engineer"
              value={value?.title || ""}
              onChange={(e) => {
                const title = e.target.value;
                const slugAuto = !value?.slug || value?.slug === slugify(value?.title || "");
                set("title", title);
                if (slugAuto) set("slug", slugify(title));
              }}
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Slug</label>
            <input
              className="mt-1 w-full rounded-md border bg-background p-2"
              placeholder="senior-frontend-engineer"
              value={value?.slug || ""}
              onChange={(e) => set("slug", slugify(e.target.value))}
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Status</label>
            <select
              className="mt-1 w-full rounded-md border bg-background p-2"
              value={value?.status || "active"}
              onChange={(e) => set("status", e.target.value as any)}
            >
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Tags (comma separated)</label>
            <input
              className="mt-1 w-full rounded-md border bg-background p-2"
              placeholder="Frontend, React, TypeScript"
              value={(value?.tags || []).join(", ")}
              onChange={(e) => set("tags", e.target.value.split(",").map((t) => t.trim()).filter(Boolean))}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            onClick={onSubmit}
            disabled={!value?.title || !value?.slug}
          >
            {isEdit ? "Save changes" : "Create job"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
