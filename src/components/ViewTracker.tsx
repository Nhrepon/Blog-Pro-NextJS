"use client";
import { useEffect } from "react";
export function ViewTracker({ postId, path }: { postId?: number; path: string }) {
  useEffect(() => {
    const k = `v:${path}`;
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch {}
    const body = JSON.stringify({ postId, path, referrer: document.referrer });
    navigator.sendBeacon?.("/api/view", new Blob([body], { type: "application/json" })) || fetch("/api/view", { method: "POST", body, keepalive: true });
  }, [postId, path]);
  return null;
}
