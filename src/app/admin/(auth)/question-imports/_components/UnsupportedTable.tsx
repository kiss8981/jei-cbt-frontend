"use client";

import useSWR from "swr";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { adminHttp } from "@/lib/http/admin-http";
import { importGet, importPath } from "@/lib/http/apis/admin/question-import";
import { UnsupportedImportItem } from "@/lib/http/apis/dtos/admin/question-import/review";
import { copyText } from "@/utils/clipboard";

export function UnsupportedTable({
  jobId,
  onSelect,
}: {
  jobId: number;
  onSelect: (id: number) => void;
}) {
  const base = `${importPath}/${jobId}/unsupported`;
  const { data, error } = useSWR<UnsupportedImportItem[]>(base, importGet);
  const rows = data ?? [];
  async function download() {
    try {
      const response = await adminHttp.get<Blob>(base + "?format=csv", {
        responseType: "blob",
      });
      if (response.data.type.includes("json"))
        throw new Error("파일을 내려받지 못했어요. 잠시 뒤 다시 눌러 주세요.");
      const url = URL.createObjectURL(response.data);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "등록불가.csv";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.error((error as Error).message);
    }
  }
  return (
    <div className="space-y-3">
      {error && <p role="alert">{error.message}</p>}
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={download}>
          엑셀용 파일로 내려받기
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            const copied = await copyText(
              rows
                .map((row) =>
                  [
                    row.sectionLabel,
                    row.sourceNumber,
                    row.title,
                    row.reasonLabel,
                  ].join("\t"),
                )
                .join("\n"),
            );
            if (copied) toast.success("목록을 복사했어요.");
            else
              toast.error(
                "복사하지 못했어요. [엑셀용 파일로 내려받기]를 눌러 주세요.",
              );
          }}
        >
          목록 복사
        </Button>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr>
            {["문서 부분", "원본 번호", "문제", "등록할 수 없는 까닭"].map((label) => (
              <th className="border-b p-2 text-left" key={label}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b">
              <td className="p-2">{row.sectionLabel}</td>
              <td className="p-2">{row.sourceNumber}</td>
              <td className="p-2">
                <button
                  className="text-left underline"
                  onClick={() => onSelect(row.id)}
                >
                  {row.title}
                </button>
              </td>
              <td className="p-2">{row.reasonLabel}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <p className="text-sm text-muted-foreground">
          등록할 수 없는 문제가 없어요.
        </p>
      )}
    </div>
  );
}
