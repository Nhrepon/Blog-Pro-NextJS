"use client";
import { useState } from "react";

export function ThumbnailField({ name = "thumbnail", defaultValue = "" }: { name?: string; defaultValue?: string }) {
  const [url, setUrl] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function upload(f?: File) {
    if (!f) return;
    setBusy(true); setErr("");
    const fd = new FormData(); fd.append("file", f);
    const r = await fetch("/api/upload", { method: "POST", body: fd });
    const j = await r.json();
    setBusy(false);
    r.ok ? setUrl(j.url) : setErr(j.error || "Upload failed");
  }
  return (
    <div className="space-y-2">
      <input name={name} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="/uploads/… or https://…" className="field" />
      <input type="file" accept="image/*" onChange={(e) => upload(e.target.files?.[0])} className="text-sm" />
      {busy && <p className="text-sm text-muted">Uploading…</p>}
      {err && <p className="text-sm text-red-700">{err}</p>}
      {url && <img src={url} alt="" className="h-28 rounded-lg border border-line object-cover" />}
    </div>
  );
}
