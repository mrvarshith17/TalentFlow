import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAll } from "@/lib/idb";
import { getAssessment, putAssessment, submitAssessment } from "@/api/fakeApi";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

type Condition = { questionId: string; equals?: any };

type Question =
  | { id: string; type: "short_text" | "long_text"; label: string; required?: boolean; maxLength?: number; visibleIf?: Condition }
  | { id: string; type: "numeric"; label: string; required?: boolean; min?: number; max?: number; visibleIf?: Condition }
  | { id: string; type: "single_choice"; label: string; required?: boolean; options: string[]; visibleIf?: Condition }
  | { id: string; type: "multi_choice"; label: string; required?: boolean; options: string[]; visibleIf?: Condition }
  | { id: string; type: "file"; label: string; required?: boolean; visibleIf?: Condition }

interface Section { id: string; title: string; questions: Question[] }
interface Schema { title: string; sections: Section[] }

export default function AssessmentsPage() {
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [jobId, setJobId] = useState<string>(searchParams.get("jobId") || "");
  const { data: jobs } = useQuery({ queryKey: ["jobs_dropdown"], queryFn: () => getAll("jobs") });
  const { data: assessment } = useQuery({ queryKey: ["assessment", jobId], queryFn: async () => (await getAssessment(jobId)) ?? null, enabled: !!jobId });

  useEffect(() => {
    const fromUrl = searchParams.get("jobId");
    if (fromUrl && fromUrl !== jobId) setJobId(fromUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!jobId && (jobs?.length || 0) > 0) setJobId(jobs![0].id);
  }, [jobs?.length]);

  useEffect(() => {
    if (jobId) setSearchParams({ jobId });
  }, [jobId]);

  const [schema, setSchema] = useState<Schema>({ title: "Assessment", sections: [] });
  useEffect(() => { if (assessment?.schema) setSchema(assessment.schema as any); }, [assessment?.schema]);
  const qNumberMap = useMemo(() => {
    const map: Record<string, number> = {};
    let idx = 1;
    for (const s of schema.sections) {
      for (const qq of s.questions) {
        map[qq.id] = idx++;
      }
    }
    return map;
  }, [schema]);
  function getQuestionNumber(id: string): number | undefined { return qNumberMap[id]; }

  const saveMut = useMutation({
    mutationFn: () => putAssessment(jobId, schema),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["assessment", jobId] }),
  });

  const [values, setValues] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  function set<K extends keyof Schema>(key: K, value: Schema[K]) { setSchema({ ...schema, [key]: value }); }

  function addSection() {
    setSchema({ ...schema, sections: [...schema.sections, { id: crypto.randomUUID(), title: `Section ${schema.sections.length + 1}`, questions: [] }] });
  }
  function addQuestion(secId: string, q: Question) {
    setSchema({ ...schema, sections: schema.sections.map((s) => (s.id === secId ? { ...s, questions: [...s.questions, q] } : s)) });
  }

  function allQuestionsFlat(): { id: string; label: string; type: Question["type"] }[] {
    return schema.sections.flatMap((s) => s.questions.map((q) => ({ id: q.id, label: q.label, type: q.type })));
  }
  function findQuestion(id: string): Question | undefined {
    for (const s of schema.sections) {
      const found = s.questions.find((qq) => qq.id === id);
      if (found) return found;
    }
    return undefined;
  }
  function getQuestionsBefore(currentId: string): { id: string; number: number; label: string; type: Question["type"]; options?: string[] }[] {
    const list: { id: string; number: number; label: string; type: Question["type"]; options?: string[] }[] = [];
    for (const s of schema.sections) {
      for (const qq of s.questions) {
        if (qq.id === currentId) return list;
        list.push({ id: qq.id, number: qNumberMap[qq.id], label: qq.label, type: qq.type, options: (qq as any).options });
      }
    }
    return list;
  }

  function isVisible(q: Question): boolean {
    const cond = (q as any).visibleIf as Condition | undefined;
    if (!cond || !cond.questionId) return true;
    if (cond.equals === undefined || cond.equals === "") return false;
    const v = values[cond.questionId];
    if (Array.isArray(v)) return v.includes(cond.equals);
    return v === cond.equals;
  }

  function updateQuestion(secId: string, qId: string, patch: Partial<Question> & any) {
    setSchema(({ sections, ...rest }) => ({
      ...(rest as any),
      sections: sections.map((s) => s.id !== secId ? s : ({
        ...s,
        questions: s.questions.map((q) => q.id !== qId ? q : ({ ...q, ...patch } as Question)),
      })),
    } as Schema));
  }

  function renderInput(q: Question, disabled = false) {
    const common = { required: q.required, disabled } as any;
    if (q.type === "short_text") return <input className="w-full rounded-md border bg-background p-2" maxLength={(q as any).maxLength} {...common} onChange={disabled ? undefined : (e) => setValues((v) => ({ ...v, [q.id]: e.target.value }))} />;
    if (q.type === "long_text") return <textarea className="w-full rounded-md border bg-background p-2" maxLength={(q as any).maxLength} disabled={disabled} onChange={disabled ? undefined : (e) => setValues((v) => ({ ...v, [q.id]: e.target.value }))} />;
    if (q.type === "numeric") return <input type="number" className="w-full rounded-md border bg-background p-2" min={(q as any).min} max={(q as any).max} {...common} onChange={disabled ? undefined : (e) => setValues((v) => ({ ...v, [q.id]: e.target.value === "" ? undefined : Number(e.target.value) }))} />;
    if (q.type === "single_choice") return (
      <select className="w-full rounded-md border bg-background p-2" disabled={disabled} onChange={disabled ? undefined : (e) => setValues((v) => ({ ...v, [q.id]: e.target.value }))}>
        <option value="">Select…</option>
        {(q as any).options.map((o: string) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    );
    if (q.type === "multi_choice") return (
      <div className="flex flex-wrap gap-2">
        {(q as any).options.map((o: string) => (
          <label key={o} className="flex items-center gap-1 text-sm">
            <input type="checkbox" disabled={disabled} onChange={disabled ? undefined : (e) => {
              const set = new Set<string>(values[q.id] || []);
              if (e.target.checked) set.add(o); else set.delete(o);
              setValues((v) => ({ ...v, [q.id]: Array.from(set) }));
            }} /> {o}
          </label>
        ))}
      </div>
    );
    if (q.type === "file") return <input type="file" className="w-full rounded-md border bg-background p-2" disabled={disabled} onChange={disabled ? undefined : (e) => setValues((v) => ({ ...v, [q.id]: e.target.files?.[0]?.name || "" }))} />;
    return null;
  }

  function validate(): Record<string, string> {
    const errs: Record<string, string> = {};
    for (const s of schema.sections) {
      for (const q of s.questions) {
        if (!isVisible(q)) continue;
        const v = values[q.id];
        if (q.required) {
          if (q.type === "multi_choice") {
            if (!Array.isArray(v) || v.length === 0) errs[q.id] = "Required";
          } else if (v === undefined || v === null || v === "") {
            errs[q.id] = "Required";
          }
        }
        if ((q as any).maxLength != null && typeof v === "string" && v.length > (q as any).maxLength) {
          errs[q.id] = `Max length ${(q as any).maxLength}`;
        }
        if (q.type === "numeric" && typeof v === "number") {
          if ((q as any).min != null && v < (q as any).min) errs[q.id] = `Min ${(q as any).min}`;
          if ((q as any).max != null && v > (q as any).max) errs[q.id] = `Max ${(q as any).max}`;
        }
      }
    }
    return errs;
  }

  async function submit() {
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.error("Please fix validation errors");
      return;
    }
    const candidateId = "preview";
    await submitAssessment(jobId, candidateId, values);
    setValues({});
    toast.success("Submitted locally. Check IndexedDB → responses");
  }

  return (
    <div className="container mx-auto max-w-[1200px] p-4 sm:p-8">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Assessment Builder</h1>
          <p className="text-muted-foreground">Build per-job assessments with live preview and validation.</p>
        </div>
      </div>

      <div className="mb-4 rounded-md border bg-card p-4 text-sm">
        <div className="font-semibold mb-2">How it works</div>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Select a job at the top. Each job has its own assessment.</li>
          <li>On the left, use Builder to add sections and questions. Buttons insert question types.</li>
          <li>Each question is numbered (Q1, Q2, …). For visibility, choose “Always visible” or “If”, then pick a previous question number and its option/value (e.g., show Q2 if Q1 = Yes).</li>
          <li>On the right, Live Preview shows what candidates will see. Invalid inputs will show errors on submit.</li>
          <li>Click Save to persist the assessment. Submit stores a sample response locally for testing.</li>
        </ol>
      </div>

      <div className="mb-4 flex gap-3">
        <select className="rounded-md border bg-background p-2" value={jobId} onChange={(e) => setJobId(e.target.value)}>
          <option value="">Select job…</option>
          {(jobs || []).map((j) => (
            <option key={j.id} value={j.id}>{j.title}</option>
          ))}
        </select>
        <Button disabled={!jobId} onClick={() => saveMut.mutate()}>Save</Button>
      </div>

      {jobId && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-md border p-4">
            <div className="mb-2 text-sm font-semibold text-muted-foreground">Builder</div>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-muted-foreground">Title</label>
                <input className="mt-1 w-full rounded-md border bg-background p-2" value={schema.title} onChange={(e) => set("title", e.target.value)} />
              </div>
              <Button variant="outline" onClick={addSection}>Add Section</Button>
              {schema.sections.map((s) => (
                <div key={s.id} className="rounded-md border p-3">
                  <div className="mb-2 font-medium">{s.title}</div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => addQuestion(s.id, { id: crypto.randomUUID(), type: "short_text", label: "Short question", required: true })}>Short</Button>
                    <Button size="sm" variant="outline" onClick={() => addQuestion(s.id, { id: crypto.randomUUID(), type: "long_text", label: "Long question" })}>Long</Button>
                    <Button size="sm" variant="outline" onClick={() => addQuestion(s.id, { id: crypto.randomUUID(), type: "numeric", label: "Numeric question", min: 0, max: 100 })}>Numeric</Button>
                    <Button size="sm" variant="outline" onClick={() => addQuestion(s.id, { id: crypto.randomUUID(), type: "single_choice", label: "Single choice", options: ["Yes","No","Maybe"] })}>Single</Button>
                    <Button size="sm" variant="outline" onClick={() => addQuestion(s.id, { id: crypto.randomUUID(), type: "multi_choice", label: "Multi choice", options: ["A","B","C"] })}>Multi</Button>
                    <Button size="sm" variant="outline" onClick={() => addQuestion(s.id, { id: crypto.randomUUID(), type: "file", label: "File upload" })}>File</Button>
                  </div>
                  <div className="mt-3 space-y-3">
                    {s.questions.map((q) => (
                      <div key={q.id} className="rounded-md border p-3">
                        <div className="mb-1 text-xs font-semibold text-muted-foreground">Q{getQuestionNumber(q.id)}</div>
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          <div>
                            <label className="text-xs text-muted-foreground">Question text</label>
                            <input className="mt-1 w-full rounded-md border bg-background p-2" value={q.label} onChange={(e) => updateQuestion(s.id, q.id, { label: e.target.value })} />
                          </div>
                          <div className="flex flex-wrap items-end gap-3">
                            <label className="flex items-center gap-2 text-sm">
                              <input type="checkbox" checked={!!q.required} onChange={(e) => updateQuestion(s.id, q.id, { required: e.target.checked })} /> Required
                            </label>
                            {q.type === "numeric" && (
                              <>
                                <input type="number" className="w-24 rounded-md border bg-background p-2" placeholder="Min" value={(q as any).min ?? ""} onChange={(e) => updateQuestion(s.id, q.id, { min: e.target.value === "" ? undefined : Number(e.target.value) })} />
                                <input type="number" className="w-24 rounded-md border bg-background p-2" placeholder="Max" value={(q as any).max ?? ""} onChange={(e) => updateQuestion(s.id, q.id, { max: e.target.value === "" ? undefined : Number(e.target.value) })} />
                              </>
                            )}
                            {(q.type === "short_text" || q.type === "long_text") && (
                              <input type="number" className="w-32 rounded-md border bg-background p-2" placeholder="Max length" value={(q as any).maxLength ?? ""} onChange={(e) => updateQuestion(s.id, q.id, { maxLength: e.target.value === "" ? undefined : Number(e.target.value) })} />
                            )}
                          </div>
                        </div>
                        {(q.type === "single_choice" || q.type === "multi_choice") && (
                          <div className="mt-2">
                            <label className="text-xs text-muted-foreground">Options (comma separated)</label>
                            <input className="mt-1 w-full rounded-md border bg-background p-2" value={(q as any).options?.join(", ") || ""} onChange={(e) => updateQuestion(s.id, q.id, { options: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} />
                          </div>
                        )}
                        <div className="mt-3 rounded-md border bg-muted/20 p-2">
                          <div className="text-xs font-medium text-muted-foreground">Condition</div>
                          <div className="mt-2 flex flex-wrap items-center gap-4">
                            <label className="flex items-center gap-2 text-sm">
                              <input
                                type="radio"
                                name={`cond-${q.id}`}
                                checked={!((q as any).visibleIf && (q as any).visibleIf.questionId)}
                                onChange={() => updateQuestion(s.id, q.id, { visibleIf: undefined })}
                              />
                              Always visible
                            </label>
                            <label className="flex items-center gap-2 text-sm">
                              <input
                                type="radio"
                                name={`cond-${q.id}`}
                                checked={!!(q as any).visibleIf}
                                onChange={() => updateQuestion(s.id, q.id, { visibleIf: { questionId: "", equals: "" } })}
                              />
                              If
                            </label>
                          </div>
                          {(() => {
                            const cond = (q as any).visibleIf as Condition | undefined;
                            if (!cond) return null;
                            return (
                              <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-3">
                                <select
                                  className="rounded-md border bg-background p-2 text-sm"
                                  value={cond.questionId || ""}
                                  onChange={(e) => updateQuestion(s.id, q.id, { visibleIf: { ...(q as any).visibleIf, questionId: e.target.value, equals: "" } })}
                                >
                                  <option value="">Select previous question…</option>
                                  {getQuestionsBefore(q.id).map((qq) => (
                                    <option key={qq.id} value={qq.id}>{`Q${qq.number} — ${qq.label}`}</option>
                                  ))}
                                </select>
                                {(() => {
                                  const targetQ = cond.questionId ? findQuestion(cond.questionId) : undefined;
                                  if (!targetQ) {
                                    return <input className="rounded-md border bg-background p-2 text-sm" placeholder="Equals value" value="" disabled />;
                                  }
                                  if (targetQ.type === "single_choice" || targetQ.type === "multi_choice") {
                                    return (
                                      <select
                                        className="rounded-md border bg-background p-2 text-sm"
                                        value={cond?.equals ?? ""}
                                        onChange={(e) => updateQuestion(s.id, q.id, { visibleIf: { ...(q as any).visibleIf, equals: e.target.value } })}
                                      >
                                        <option value="">Select option…</option>
                                        {(targetQ as any).options.map((o: string) => (
                                          <option key={o} value={o}>{o}</option>
                                        ))}
                                      </select>
                                    );
                                  }
                                  if (targetQ.type === "numeric") {
                                    return (
                                      <input
                                        type="number"
                                        className="rounded-md border bg-background p-2 text-sm"
                                        placeholder="Equals value"
                                        value={(cond?.equals ?? "") as any}
                                        onChange={(e) => updateQuestion(s.id, q.id, { visibleIf: { ...(q as any).visibleIf, equals: e.target.value === "" ? "" : Number(e.target.value) } })}
                                      />
                                    );
                                  }
                                  return (
                                    <input
                                      className="rounded-md border bg-background p-2 text-sm"
                                      placeholder="Equals value"
                                      value={(cond?.equals ?? "") as any}
                                      onChange={(e) => updateQuestion(s.id, q.id, { visibleIf: { ...(q as any).visibleIf, equals: e.target.value } })}
                                    />
                                  );
                                })()}
                                <button className="text-xs text-muted-foreground underline text-left"
                                  onClick={() => updateQuestion(s.id, q.id, { visibleIf: undefined })}>Clear</button>
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-md border p-4">
            <div className="mb-2 text-sm font-semibold text-muted-foreground">Live Preview</div>
            <div className="space-y-4">
              <div className="text-lg font-semibold">{schema.title}</div>
              {schema.sections.length === 0 && (
                <div className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">No sections yet. Use "Add Section" in the Builder to get started.</div>
              )}
              {schema.sections.map((s) => (
                <div key={s.id} className="space-y-3">
                  <div className="text-sm font-medium text-muted-foreground">{s.title}</div>
                  {s.questions.length === 0 && (
                    <div className="text-xs text-muted-foreground">No questions in this section yet.</div>
                  )}
                  {s.questions.map((q) => isVisible(q) && (
                    <div key={q.id} className="space-y-1">
                      <div className="text-sm font-medium">{`Q${getQuestionNumber(q.id)}. ${q.label}`}{q.required ? " *" : ""}</div>
                      <div className="text-xs text-muted-foreground">Answer</div>
                      {renderInput(q)}
                      {errors[q.id] && <div className="text-xs text-destructive">{errors[q.id]}</div>}
                    </div>
                  ))}
                </div>
              ))}
              <Button onClick={submit}>Submit (stores locally)</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
