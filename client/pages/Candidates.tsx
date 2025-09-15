import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getCandidates } from "@/api/fakeApi";
import type { IDBCandidate } from "@/lib/idb";
import { Button } from "@/components/ui/button";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Link } from "react-router-dom";

export default function CandidatesPage() {
  const [filters, setFilters] = useState<{ search?: string; stage?: IDBCandidate["stage"] | "" }>({});
  const { data } = useQuery({ queryKey: ["candidates", filters], queryFn: () => getCandidates({ ...filters, page: 1, pageSize: 1000 }) });
  const parentRef = useRef<HTMLDivElement>(null);
  const rowVirtualizer = useVirtualizer({
    count: data?.items.length ?? 0,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 72,
    overscan: 10,
  });

  const stages: (IDBCandidate["stage"])[] = ["applied", "screen", "tech", "offer", "hired", "rejected"];

  return (
    <div className="container mx-auto max-w-6xl p-4 sm:p-8">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Candidates</h1>
          <p className="text-muted-foreground">1000+ items rendered via virtualization. Search name/email; filter by stage.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link to="/candidates/board">Kanban Board</Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-6 flex items-center rounded-md border bg-background px-3">
          <input
            placeholder="Search name or email"
            className="h-10 w-full bg-transparent outline-none"
            value={filters.search || ""}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          />
        </div>
        <div className="md:col-span-3">
          <label className="text-xs text-muted-foreground">Stage</label>
          <select
            className="mt-1 w-full rounded-md border bg-background p-2"
            value={filters.stage || ""}
            onChange={(e) => setFilters((f) => ({ ...f, stage: (e.target.value as any) || "" }))}
          >
            <option value="">All</option>
            {stages.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div ref={parentRef} className="mt-4 h-[70vh] overflow-auto rounded-md border">
        <div style={{ height: `${rowVirtualizer.getTotalSize()}px`, position: "relative" }}>
          {rowVirtualizer.getVirtualItems().map((vi) => {
            const c = data!.items[vi.index];
            return (
              <div
                key={c.id}
                className="absolute left-0 right-0 border-b bg-background p-4"
                style={{ transform: `translateY(${vi.start}px)` }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">
                      <Link className="hover:underline" to={`/candidates/${c.id}`}>{c.name}</Link>
                    </div>
                    <div className="text-xs text-muted-foreground">{c.email} • {c.jobTitle || "Unassigned"}</div>
                  </div>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs uppercase">{c.stage}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
