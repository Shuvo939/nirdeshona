"use client";

import { Link2, Plus, Trash2, Upload } from "@/components/icons";
import { useState } from "react";

import { input } from "./ui";
import { UploadField } from "./upload-field";

type Res = { title: string; key?: string; url?: string };

/** Lesson files and links. Saved as JSON in a hidden `resources` field. */
export function ResourcesEditor({ name, initial, bn = false }: { name: string; initial: Res[]; bn?: boolean }) {
  const [rows, setRows] = useState<(Res & { mode: "file" | "link"; uid: number })[]>(() =>
    initial.map((r, i) => ({ ...r, mode: r.key ? "file" : "link", uid: i })),
  );
  const set = (uid: number, patch: Partial<Res & { mode: "file" | "link" }>) => setRows((rs) => rs.map((r) => (r.uid === uid ? { ...r, ...patch } : r)));
  const clean = rows
    .filter((r) => r.title.trim() && (r.mode === "file" ? r.key : r.url))
    .map((r) => (r.mode === "file" ? { title: r.title.trim(), key: r.key } : { title: r.title.trim(), url: r.url!.trim() }));

  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name={name} value={JSON.stringify(clean)} />
      {rows.map((r) => (
        <div key={r.uid} className="flex flex-col gap-2 rounded-2xl border border-border p-3">
          <div className="flex gap-2">
            <input value={r.title} onChange={(e) => set(r.uid, { title: e.target.value })} placeholder={bn ? "নাম, যেমন: ওয়ার্কশিট (PDF)" : "Title, e.g. Worksheet (PDF)"} className={input} />
            <button type="button" aria-label={bn ? "সরান" : "Remove"} onClick={() => setRows((rs) => rs.filter((x) => x.uid !== r.uid))} className="grid size-10 shrink-0 place-items-center rounded-xl border border-border hover:text-danger">
              <Trash2 className="size-4" />
            </button>
          </div>
          <div className="flex gap-2 text-xs">
            {(["file", "link"] as const).map((m) => (
              <button key={m} type="button" onClick={() => set(r.uid, { mode: m })} className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 font-semibold ${r.mode === m ? "border-primary bg-secondary text-primary" : "border-border"}`}>
                {m === "file" ? <Upload className="size-3" /> : <Link2 className="size-3" />} {m === "file" ? (bn ? "ফাইল আপলোড" : "Upload a file") : bn ? "লিংক" : "Link"}
              </button>
            ))}
          </div>
          {r.mode === "file" ? (
            <UploadField bn={bn} name={`_res_${r.uid}`} folder="courses" kind="file" defaultKey={r.key} onUploaded={(u) => set(r.uid, { key: u.key })} />
          ) : (
            <input value={r.url ?? ""} onChange={(e) => set(r.uid, { url: e.target.value })} type="url" placeholder="https://…" className={input} />
          )}
        </div>
      ))}
      <button type="button" onClick={() => setRows((rs) => [...rs, { title: "", mode: "file", uid: Date.now() }])} className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-border px-4 py-2 text-sm font-semibold">
        <Plus className="size-4" /> {bn ? "ফাইল বা লিংক যোগ করুন" : "Add a file or link"}
      </button>
    </div>
  );
}
