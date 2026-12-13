"use client";

import dayjs from "dayjs";
import useSWR from "swr";
import useAppRouter from "@/hooks/useAppRouter";
import { BaseResponse, http } from "@/lib/http/http";
import { useAuthStore } from "@/lib/store/providers/auth.provider";
import { Button } from "@/components/ui/button";

export const pausedSessionsKey = (userId: number) =>
  ["paused-question-sessions", String(userId)] as const;
type Paused = {
  id: string;
  type: "UNIT" | "MOCK" | "ALL";
  savedAt?: string | null;
};
const names = {
  UNIT: "능력단위별 학습",
  MOCK: "모의고사",
  ALL: "전체 문제 학습",
};

function validSavedAt(value: unknown): string | null {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)
  ) {
    return null;
  }
  const ms = Date.parse(value);
  return Number.isFinite(ms) && new Date(ms).toISOString() === value
    ? value
    : null;
}

export function PausedSessions() {
  const userId = useAuthStore((s) => s.user?.sub);
  const { navigate } = useAppRouter();
  const { data, error, mutate } = useSWR<Paused[]>(
    userId == null ? null : pausedSessionsKey(userId),
    async () => {
      const { data } = await http.get<BaseResponse<Paused[]>>(
        "/questions/sessions/checkpoints/paused",
      );
      if (data.code !== 200) throw new Error(data.message);
      return data.data;
    },
    {
      // A native tab can keep its own WebView mounted when the solving WebView closes.
      refreshInterval: 5000,
      refreshWhenHidden: false,
    },
  );
  if (error)
    return (
      <Button variant="outline" onClick={() => void mutate()}>
        저장한 풀이 다시 불러오기
      </Button>
    );
  if (!data?.length) return null;
  return (
    <section className="mt-7 space-y-2">
      <h2 className="font-bold">저장한 풀이</h2>
      {data.map((session) => {
        const savedAt = validSavedAt(session.savedAt);
        return (
          <Button
            key={session.id}
            variant="outline"
            className="flex h-auto min-h-9 w-full justify-between"
            onClick={() => navigate("push", `/questions/sessions/${session.id}`)}
          >
            <span className="flex min-w-0 flex-col items-start gap-1 whitespace-normal text-left">
              <span>{names[session.type]}</span>
              {savedAt && (
                <time dateTime={savedAt} className="text-xs text-muted-foreground">
                  마지막 저장 {dayjs(savedAt).format("YYYY.MM.DD HH:mm")}
                </time>
              )}
            </span>
            <span>이어 풀기</span>
          </Button>
        );
      })}
    </section>
  );
}
