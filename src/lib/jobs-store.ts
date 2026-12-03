"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiUrl } from "./api-base";
import { isJobActive, type VideoJobRecord } from "./seedance";

const STORAGE_KEY = "mk-video-jobs-v1";

function loadInitialJobs(): VideoJobRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function useVideoJobs(onUnauthorized: () => void, onJobFinished?: () => void) {
  const [jobs, setJobs] = useState<VideoJobRecord[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const jobsRef = useRef<VideoJobRecord[]>([]);
  jobsRef.current = jobs;

  useEffect(() => {
    setJobs(loadInitialJobs());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs.slice(0, 60)));
    } catch {}
  }, [jobs, hydrated]);

  const addJobs = useCallback((incoming: VideoJobRecord[]) => {
    setJobs((prev) => [...incoming, ...prev]);
  }, []);

  const removeJob = useCallback((id: string) => {
    setJobs((prev) => prev.filter((j) => j.id !== id));
  }, []);

  const clearFailed = useCallback(() => {
    setJobs((prev) => prev.filter((j) => j.status !== "failed" && j.status !== "cancelled" && j.status !== "expired"));
  }, []);

  const activeCount = jobs.filter((j) => isJobActive(j.status)).length;

  useEffect(() => {
    if (!hydrated || activeCount === 0) return;

    let cancelled = false;

    async function pollOnce() {
      const pending = jobsRef.current.filter((j) => isJobActive(j.status));
      if (pending.length === 0) return;

      let finishedAny = false;
      const updates = new Map<string, Partial<VideoJobRecord>>();

      await Promise.all(
        pending.map(async (job) => {
          try {
            const res = await fetch(apiUrl(`/api/videos/${encodeURIComponent(job.id)}`), {
              cache: "no-store",
            });
            if (res.status === 401) {
              onUnauthorized();
              return;
            }
            if (!res.ok) return;
            const data = (await res.json()) as {
              status?: VideoJobRecord["status"];
              error?: string;
              cost?: number;
            };
            if (!data.status) return;
            const patch: Partial<VideoJobRecord> = {
              status: data.status,
              error: data.error,
              cost: data.cost ?? job.cost,
            };
            if (data.status === "completed" && !job.completedAt) {
              patch.completedAt = Date.now();
              finishedAny = true;
            } else if (!isJobActive(data.status)) {
              finishedAny = true;
            }
            updates.set(job.id, patch);
          } catch {
            // Keep polling on transient network blips
          }
        })
      );

      if (cancelled || updates.size === 0) return;

      setJobs((prev) =>
        prev.map((job) => {
          const patch = updates.get(job.id);
          return patch ? { ...job, ...patch } : job;
        })
      );

      if (finishedAny && onJobFinished) {
        onJobFinished();
      }
    }

    const timer = window.setInterval(() => {
      void pollOnce();
    }, 5000);

    const immediate = window.setTimeout(() => {
      void pollOnce();
    }, 2500);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.clearTimeout(immediate);
    };
  }, [hydrated, activeCount, onUnauthorized, onJobFinished]);

  return { jobs, hydrated, activeCount, addJobs, removeJob, clearFailed };
}
