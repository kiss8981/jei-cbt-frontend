import { Button } from "@/components/ui/button";
import type {
  ImportItem,
  SourceBlock,
} from "@/lib/http/apis/dtos/admin/question-import/review";
import { cn } from "@/lib/utils";
import { PdfPageView } from "../CropEditor";
import { importPanel } from "../ImportPage";
import { SignedImage } from "../SignedImage";

export function SourceBlocks({
  blocks,
  item,
  jobId,
  focus,
  onSplit,
}: {
  blocks: SourceBlock[];
  item: ImportItem;
  jobId: number;
  focus?: { blockId: string; cell?: { r: number; c: number } };
  onSplit?: (blockId: string) => void;
}) {
  const image = (id: number) => (
    <SignedImage
      key={id}
      jobId={jobId}
      asset={item.assets.find((asset) => asset.id === id) ?? { id }}
      label="원본 그림"
    />
  );
  return (
    <div className="space-y-3">
      {blocks
        .filter((block) => block.kind !== "pageBreak")
        .map((block, index) => (
          <div
            key={block.id}
            className={cn(
              "min-w-0 space-y-2",
              focus?.blockId === block.id &&
                !focus.cell &&
                "border-s-2 border-indigo-600 ps-3",
            )}
          >
            {index > 0 && onSplit && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full border-dashed"
                onClick={() => onSplit(block.id)}
              >
                여기서 나누기
              </Button>
            )}
            {block.kind === "image" && image(block.assetId)}
            {block.kind === "para" && (
              <>
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                  {block.text}
                </p>
                {block.inlineImages?.map(({ assetId }) => image(assetId))}
              </>
            )}
            {block.kind === "box" && (
              <>
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                  {block.text}
                </p>
                <SourceBlocks
                  blocks={block.children}
                  item={item}
                  jobId={jobId}
                  focus={focus}
                />
              </>
            )}
            {block.kind === "table" && (
              <div
                className="overflow-x-auto"
                tabIndex={0}
                role="region"
                aria-label="원본 표"
              >
                <table className="border-collapse text-sm">
                  <tbody>
                    {[...new Set(block.cells.map((cell) => cell.r))]
                      .sort((a, b) => a - b)
                      .map((r) => (
                        <tr key={r}>
                          {block.cells
                            .filter((cell) => cell.r === r)
                            .sort((a, b) => a.c - b.c)
                            .map((cell) => {
                              const selected =
                                focus?.blockId === block.id &&
                                focus.cell?.r === cell.r &&
                                focus.cell?.c === cell.c;
                              return (
                                <td
                                  key={cell.c}
                                  className={cn(
                                    "border px-2 py-1 whitespace-pre-wrap",
                                    selected &&
                                      "outline-2 -outline-offset-2 outline-indigo-700 font-semibold",
                                  )}
                                  rowSpan={cell.rowSpan}
                                  colSpan={cell.colSpan}
                                >
                                  {cell.text}
                                  {selected && (
                                    <span className="sr-only"> 정답 근거</span>
                                  )}
                                  <SourceBlocks
                                    blocks={cell.children}
                                    item={item}
                                    jobId={jobId}
                                  />
                                </td>
                              );
                            })}
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
    </div>
  );
}

export function ReviewSource({
  item,
  jobId,
  onSplit,
  cancelSplit,
}: {
  item: ImportItem;
  jobId: number;
  onSplit?: (id: string) => void;
  cancelSplit?: () => void;
}) {
  return (
    <section
      className={cn(importPanel, "space-y-4 p-4 sm:p-5")}
      aria-label="원본"
    >
      <div>
        <h3 className="font-semibold">원본</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {item.sectionLabel} · {item.sourceNumber}번
        </p>
      </div>
      {onSplit && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-y py-2 text-sm">
          나눌 위치를 눌러 주세요.
          <Button variant="ghost" size="sm" onClick={cancelSplit}>
            취소
          </Button>
        </div>
      )}
      {item.source.kind === "PDF" &&
        item.source.pages.map((page) => (
          <PdfPageView
            key={page.assetId}
            jobId={jobId}
            page={page}
            asset={item.assets.find(({ id }) => id === page.assetId)}
          />
        ))}
      <SourceBlocks
        blocks={item.source.blocks}
        item={item}
        jobId={jobId}
        onSplit={onSplit}
      />
      {!item.source.blocks.length &&
        !(item.source.kind === "PDF" && item.source.pages.length) && (
          <p className="text-sm text-muted-foreground">
            이 문제의 원본을 불러오지 못했어요.
          </p>
        )}
    </section>
  );
}
