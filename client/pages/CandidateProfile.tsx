import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "react-router-dom";
import { getCandidateById, getCandidateTimeline, updateCandidate } from "@/api/fakeApi";
import { useState } from "react";
import { Button } from "@/components/ui/button";

function MentionRender({ text }: { text: string }) {
  const parts = text.split(/(@[a-z0-9_]+)/gi);
  return (
    <span>
      {parts.map((p, i) =>
        p.startsWith("@") ? (
          <span key={i} className="text-primary">{p}</span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </span>
  );
}

export default function CandidateProfile() {
  const { id } = useParams();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["candidate", id], queryFn: () => getCandidateById(id!), enabled: !!id });
  const { data: timeline } = useQuery({ queryKey: ["timeline", id], queryFn: () => getCandidateTimeline(id!), enabled: !!id });
  const [note, setNote] = useState("");
  const mut = useMutation({
    mutationFn: (v: { id: string; note: string }) => updateCandidate(v.id, { note: v.note }),
    onSuccess: () => {
      setNote("");
      qc.invalidateQueries({ queryKey: ["timeline", id] });
    },
  });

  if (isLoading) return <div className="container mx-auto max-w-4xl p-6">Loading…</div>;
  if (!data) return (
    <div className="container mx-auto max-w-4xl p-6">
      <div className="rounded-md border p-6">
        <div className="text-lg font-semibold mb-2">Candidate not found</div>
        <Button variant="outline" asChild>
          <Link to="/candidates">Back to Candidates</Link>
        </Button>
      </div>
    </div>
  );

  return (
    <div className="container mx-auto max-w-4xl p-6 sm:p-8">
      <div className="rounded-md border p-6">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-2xl font-bold">{data.name}</div>
            <div className="text-sm text-muted-foreground">{data.email} • Stage: {data.stage}</div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="md:col-span-2">
            <div className="mb-2 text-sm font-semibold text-muted-foreground">Timeline</div>
            <div className="space-y-3">
              {(timeline || []).map((e) => (
                <div key={e.id} className="rounded-md border p-3 text-sm">
                  <div className="mb-1 text-xs text-muted-foreground">{new Date(e.at).toLocaleString()}</div>
                  {e.type === "note" ? (
                    <MentionRender text={e.message} />
                  ) : (
                    <span>{e.message}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-2 text-sm font-semibold text-muted-foreground">Add Note</div>
            <textarea
              className="h-32 w-full rounded-md border bg-background p-2 text-sm"
              placeholder="Add a note with @mentions (e.g., @alex please review)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <Button className="mt-2 w-full" disabled={!note.trim()} onClick={() => mut.mutate({ id: id!, note })}>
              Save Note
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
