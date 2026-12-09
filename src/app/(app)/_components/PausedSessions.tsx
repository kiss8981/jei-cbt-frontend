"use client";

import useSWR from "swr";
import useAppRouter from "@/hooks/useAppRouter";
import { BaseResponse, http } from "@/lib/http/http";
import { useAuthStore } from "@/lib/store/providers/auth.provider";
import { Button } from "@/components/ui/button";

export const pausedSessionsKey = (userId: number) =>
  ["paused-question-sessions", String(userId)] as const;
type Paused = { id: string; type: "UNIT" | "MOCK" | "ALL" };
const names = {
  UNIT: "능력단위별 학습",
  MOCK: "모의고사",
  ALL: "전체 문제 학습",
};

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
      {data.map((session) => (
        <Button
          key={session.id}
          variant="outline"
          className="flex w-full justify-between"
          onClick={() => navigate("push", `/questions/sessions/${session.id}`)}
        >
          <span>
            {names[session.type]} · 응시 {session.id}
          </span>
          <span>이어 풀기</span>
        </Button>
      ))}
    </section>
  );
}
