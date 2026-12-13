"use client";

import { useEffect, useState } from "react";
import { BaseResponse, http } from "@/lib/http/http";
import type { CheckpointState } from "./useSessionCheckpoint";

export function useCheckpointClock(
  id: number,
  saved: CheckpointState | undefined,
  enabled: boolean,
) {
  const [sample, setSample] = useState<{
    state: CheckpointState;
    at: number;
    id: number;
  }>();
  const [now, setNow] = useState(0);
  const revision = saved?.revision;
  useEffect(() => {
    if (!enabled || revision == null) return;
    let cancelled = false;
    let pending = false;
    const poll = async () => {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const { data } = await http.post<BaseResponse<CheckpointState>>(
          `/questions/sessions/${id}/checkpoint/poll`,
          { revision },
        );
        if (!cancelled && data.code === 200) {
          const at = performance.now();
          setSample({ id, state: data.data, at });
          setNow(at);
        }
      } catch {
        // A later heartbeat reconciles the display with the same revision.
      } finally {
        pending = false;
      }
    };
    void poll();
    const heartbeat = setInterval(poll, 1500);
    const tick = setInterval(() => setNow(performance.now()), 250);
    document.addEventListener("visibilitychange", poll);
    return () => {
      cancelled = true;
      clearInterval(heartbeat);
      clearInterval(tick);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [enabled, id, revision]);
  const current =
    enabled && sample?.id === id && sample.state.revision === revision
      ? sample
      : null;
  const elapsedMs = current
    ? current.state.elapsedMs + Math.max(0, now - current.at)
    : (saved?.elapsedMs ?? 0);
  const limit = saved?.timeLimitMinutes;
  return {
    elapsedMs,
    remainingMs: limit == null ? null : Math.max(0, limit * 60000 - elapsedMs),
    expired: (current?.state.remainingMs ?? saved?.remainingMs) === 0,
  };
}
