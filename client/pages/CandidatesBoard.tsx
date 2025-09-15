import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCandidates, updateCandidate } from "@/api/fakeApi";
import type { IDBCandidate } from "@/lib/idb";

const STAGES: IDBCandidate["stage"][] = ["applied", "screen", "tech", "offer", "hired", "rejected"];

export default function CandidatesBoard() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["candidates", { page: 1, pageSize: 2000 }], queryFn: () => getCandidates({ page: 1, pageSize: 2000 }) });
  const [dragId, setDragId] = useState<string | null>(null);
  const mut = useMutation({
    mutationFn: (v: { id: string; stage: IDBCandidate["stage"] }) => updateCandidate(v.id, { stage: v.stage }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["candidates"] }),
  });

  const grouped = Object.fromEntries(STAGES.map((s) => [s, [] as (IDBCandidate & { jobTitle?: string })[]]));
  (data?.items || []).forEach((c) => grouped[c.stage].push(c));

  function onDrop(stage: IDBCandidate["stage"]) {
    if (!dragId) return;
    mut.mutate({ id: dragId, stage });
    setDragId(null);
  }

  return (
    <div className="container mx-auto max-w-[1200px] p-4 sm:p-8">
      <h1 className="mb-4 text-2xl font-bold tracking-tight">Candidate Pipeline</h1>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {STAGES.map((stage) => (
          <div
            key={stage}
            className="min-h-[60vh] rounded-lg border bg-background p-3"
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => onDrop(stage)}
          >
            <div className="mb-2 text-xs font-semibold uppercase text-muted-foreground">{stage}</div>
            <div className="space-y-2 overflow-auto">
              {grouped[stage].map((c) => (
                <div
                  key={c.id}
                  draggable
                  onDragStart={() => setDragId(c.id)}
                  className="cursor-grab rounded-md border bg-card p-2 text-sm shadow-sm"
                >
                  <div className="font-medium">{c.name}</div>
                  <div className="text-xs text-muted-foreground">{c.jobTitle}</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
