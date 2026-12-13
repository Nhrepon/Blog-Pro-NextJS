"use client";
import { useState, useTransition } from "react";
import { ratePost } from "@/lib/actions";

export function RatingWidget({ postId, avg, count }: { postId: number; avg: number; count: number }) {
  const [hover, setHover] = useState(0);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <section aria-labelledby="rate" className="mt-8 rounded-xl border border-line bg-surface p-4">
      <h2 id="rate" className="font-medium">Rate this review</h2>
      <div className="mt-2 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" disabled={pending} aria-label={`${n} star${n > 1 ? "s" : ""}`} onMouseEnter={() => setHover(n)}
            onClick={() => start(async () => setMsg((await ratePost(postId, n))?.msg ?? ""))}
            className={`text-2xl ${n <= (hover || Math.round(avg)) ? "text-accent" : "text-line"}`}>★</button>
        ))}
        <span className="ml-2 text-sm text-muted">{count ? `${avg.toFixed(1)} from ${count} reader${count > 1 ? "s" : ""}` : "No ratings yet"}</span>
      </div>
      {msg && <p role="status" className="mt-1 text-sm text-green-700">{msg}</p>}
    </section>
  );
}
