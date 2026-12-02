"use client";

import { useState } from "react";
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
  importGet,
  importMutate,
  importPath,
  uploadImportFile,
} from "@/lib/http/apis/admin/question-import";
import { ImportAsset } from "@/lib/http/apis/dtos/admin/question-import/review";
import { SignedImage } from "./SignedImage";

export function AssetPicker({
  jobId,
  onPick,
}: {
  jobId: number;
  onPick: (id: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(0);
  const { data } = useSWR<ImportAsset[]>(
    open ? `${importPath}/${jobId}/assets` : null,
    importGet,
  );
  const images = (data ?? []).filter((asset) => asset.kind !== "PAGE_RENDER");
  const choose = (id: number) => {
    onPick(id);
    setOpen(false);
  };

  async function upload(file: File) {
    setBusy(true);
    try {
      const result = await importMutate<{
        assetId: number;
        uploadUrl: string;
        key: string;
      }>(`${importPath}/${jobId}/assets/presigned`, "post", {
        fileName: file.name,
        mimeType: file.type,
        size: file.size,
      });
      await uploadImportFile(
        file,
        { url: result.uploadUrl, key: result.key, contentType: file.type },
        () => undefined,
      );
      choose(result.assetId);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="outline">
          그림 고르기
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-auto">
        <DialogTitle>문서에서 가져온 그림</DialogTitle>
        <Input
          type="file"
          aria-label="내 컴퓨터에서 새 그림 넣기"
          accept="image/jpeg,image/png,image/webp,image/gif,image/tiff"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
          }}
        />
        <div className="grid grid-cols-2 gap-2">
          {images.slice(page * 12, page * 12 + 12).map((asset) => (
            <div key={asset.id} className="space-y-1 rounded border p-2">
              <SignedImage jobId={jobId} asset={asset} label="고를 그림" />
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => choose(asset.id)}
              >
                이 그림 넣기
              </Button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            이전
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={(page + 1) * 12 >= images.length}
            onClick={() => setPage(page + 1)}
          >
            다음
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
