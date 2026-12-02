"use client";

import { useState } from "react";
import useSWR from "swr";
import { Button } from "@/components/ui/button";
import { importGet, importPath } from "@/lib/http/apis/admin/question-import";
import { ImportAsset } from "@/lib/http/apis/dtos/admin/question-import/review";
import { QuestionPhotoGrid } from "@/components/ui/question/QuestionGroupCard";

export function SignedImage({
  jobId,
  asset,
  label,
}: {
  jobId: number;
  asset: Pick<ImportAsset, "id" | "url" | "expiresAt">;
  label: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const { data, error, isValidating, mutate } = useSWR<{
    url: string;
    expiresAt: string;
  }>(`${importPath}/${jobId}/assets/${asset.id}/view-url`, importGet, {
    fallbackData: asset.url
      ? { url: asset.url, expiresAt: asset.expiresAt ?? "" }
      : undefined,
    revalidateOnFocus: false,
    dedupingInterval: 10_000,
  });
  if ((error && !data?.url) || (data?.url && data.url === failedUrl))
    return (
      <div className="space-y-1 text-xs text-muted-foreground">
        <p role="status">{label}을 불러오지 못했어요.</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isValidating}
          onClick={() => {
            setFailedUrl(undefined);
            void mutate().catch(() => undefined);
          }}
        >
          {isValidating ? "불러오는 중…" : "다시 불러오기"}
        </Button>
      </div>
    );
  if (!data?.url)
    return (
      <span className="text-xs text-muted-foreground">
        {label}을 불러오는 중이에요.
      </span>
    );
  return (
    <div
      onError={() => {
        setFailedUrl(data.url);
        if (
          data.expiresAt &&
          new Date(data.expiresAt).getTime() > Date.now() + 30_000
        )
          return;
        void mutate().catch(() => undefined);
      }}
    >
      <QuestionPhotoGrid
        photos={[
          { id: asset.id, key: "", url: data.url, originalFileName: label },
        ]}
      />
    </div>
  );
}
