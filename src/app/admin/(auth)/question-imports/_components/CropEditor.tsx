"use client";

import { PointerEvent, useRef, useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  ImportAsset,
  ImportPdfPage,
} from "@/lib/http/apis/dtos/admin/question-import/review";
import {
  importGet,
  importMutate,
  importPath,
} from "@/lib/http/apis/admin/question-import";

const clamp = (value: number) => Math.round(Math.max(0, Math.min(1000, value)));
const asStyle = ([x0, y0, x1, y1]: number[]) => ({
  left: `${x0 / 10}%`,
  top: `${y0 / 10}%`,
  width: `${(x1 - x0) / 10}%`,
  height: `${(y1 - y0) / 10}%`,
});

function usePage(jobId: number, assetId: number | undefined, asset?: ImportAsset) {
  return useSWR<{ url: string; expiresAt: string }>(
    assetId ? `${importPath}/${jobId}/assets/${assetId}/view-url` : null,
    importGet,
    {
      fallbackData: asset?.url
        ? { url: asset.url, expiresAt: asset.expiresAt ?? "" }
        : undefined,
      revalidateOnFocus: false,
    }
  );
}

export function PdfPageView({
  jobId,
  page,
  asset,
}: {
  jobId: number;
  page: ImportPdfPage;
  asset?: ImportAsset;
}) {
  const { data, mutate } = usePage(jobId, page.assetId, asset);
  return (
    <figure className="space-y-1">
      <figcaption className="text-xs text-muted-foreground">
        {page.label ? `${page.label} · ` : ""}
        {page.page}쪽
      </figcaption>
      {data && (
        <a
          href={data.url}
          target="_blank"
          rel="noreferrer"
          className="relative block rounded border"
        >
          <img
            src={data.url}
            alt={`원본 PDF ${page.page}쪽 확대`}
            className="w-full"
            onError={() => {
              if (
                !data.expiresAt ||
                new Date(data.expiresAt).getTime() <= Date.now() + 30_000
              )
                void mutate();
            }}
          />
          <span
            className="pointer-events-none absolute border-2 border-sky-600 bg-sky-400/10"
            style={asStyle(page.bbox)}
          />
        </a>
      )}
    </figure>
  );
}

export function CropEditor({
  jobId,
  pages,
  onPick,
  original,
}: {
  jobId: number;
  pages: ImportPdfPage[];
  onPick: (id: number) => void;
  original?: ImportAsset;
}) {
  const startPage =
    pages.find((page) => page.assetId === original?.sourceRef?.pageAssetId) ?? pages[0];
  const [open, setOpen] = useState(false);
  const [pageId, setPageId] = useState(startPage?.assetId);
  const [box, setBox] = useState<number[]>(
    original?.sourceRef?.bbox ?? startPage?.bbox ?? [100, 100, 900, 900]
  );
  const [busy, setBusy] = useState(false);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const selected = pages.find((page) => page.assetId === pageId);
  const { data, mutate } = usePage(jobId, open ? selected?.assetId : undefined);
  const coord = (event: PointerEvent) => {
    const rect = canvas.current!.getBoundingClientRect();
    return [
      clamp(((event.clientX - rect.left) * 1000) / rect.width),
      clamp(((event.clientY - rect.top) * 1000) / rect.height),
    ];
  };
  function enter(event: PointerEvent, resize = false) {
    if (!canvas.current || busy) return;
    event.preventDefault();
    event.stopPropagation();
    const [x, y] = coord(event);
    canvas.current.setPointerCapture(event.pointerId);
    pointer.current = resize ? { x: box[0], y: box[1] } : { x, y };
    if (!resize) setBox([x, y, x, y]);
  }
  function drag(event: PointerEvent) {
    if (!pointer.current) return;
    const [x, y] = coord(event);
    const from = pointer.current;
    setBox([
      Math.min(from.x, x),
      Math.min(from.y, y),
      Math.max(from.x, x),
      Math.max(from.y, y),
    ]);
  }

  async function save() {
    if (!selected || box[0] >= box[2] || box[1] >= box[3]) return;
    setBusy(true);
    try {
      const image = await importMutate<ImportAsset>(
        `${importPath}/${jobId}/assets/crop`,
        "post",
        { pageAssetId: selected.assetId, bbox: box }
      );
      onPick(image.id);
      setOpen(false);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!pages.length) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="outline">
          {original ? "자를 곳 다시 고르기" : "PDF에서 자르기"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-auto">
        <DialogTitle>PDF 그림 자르기</DialogTitle>
        <label className="text-sm">
          페이지{" "}
          <select
            className="rounded border bg-background p-1"
            value={pageId}
            onChange={(event) => {
              const id = Number(event.target.value);
              setPageId(id);
              setBox(
                pages.find((page) => page.assetId === id)?.bbox ?? [100, 100, 900, 900]
              );
            }}
          >
            {pages.map((page) => (
              <option key={page.assetId} value={page.assetId}>
                {page.page}쪽
              </option>
            ))}
          </select>
        </label>
        {data && (
          <div
            ref={canvas}
            className="relative touch-none select-none border"
            onPointerDown={(event) => enter(event)}
            onPointerMove={drag}
            onPointerUp={() => {
              pointer.current = null;
            }}
            onPointerCancel={() => {
              pointer.current = null;
            }}
          >
            <img
              src={data.url}
              draggable={false}
              alt="자르려는 영역이 있는 PDF 페이지"
              className="w-full"
              onError={() => {
                if (
                  !data.expiresAt ||
                  new Date(data.expiresAt).getTime() <= Date.now() + 30_000
                )
                  void mutate();
              }}
            />
            <div
              className="pointer-events-none absolute border-2 border-primary bg-primary/10"
              style={asStyle(box)}
            >
              <span
                aria-hidden="true"
                className="pointer-events-auto absolute -bottom-2 -right-2 size-4 cursor-nwse-resize rounded-full bg-primary"
                onPointerDown={(event) => enter(event, true)}
              />
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          {["왼쪽", "위쪽", "오른쪽", "아래쪽"].map((label, index) => (
            <label key={label}>
              {label}
              <Input
                type="number"
                value={box[index]}
                min={0}
                max={1000}
                onChange={(event) =>
                  setBox(
                    box.map((value, i) =>
                      index === i ? clamp(Number(event.target.value)) : value
                    )
                  )
                }
              />
            </label>
          ))}
        </div>
        <Button
          type="button"
          disabled={busy || !selected || box[0] >= box[2] || box[1] >= box[3]}
          onClick={save}
        >
          자른 그림 넣기
        </Button>
      </DialogContent>
    </Dialog>
  );
}
