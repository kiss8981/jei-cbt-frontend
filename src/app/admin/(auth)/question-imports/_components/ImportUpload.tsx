"use client";

import { FormEvent, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CircleAlert,
  ClipboardCheck,
  FileCheck2,
  FileText,
  Info,
  UploadCloud,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUnits } from "@/app/admin/_hooks/apis/useUnits";
import { useQuestionImportStatus } from "@/app/admin/_hooks/apis/useQuestionImport";
import {
  createImport,
  describeUpload,
  importJobAction,
  importMutate,
  importPath,
  uploadImportFile,
} from "@/lib/http/apis/admin/question-import";
import { cn } from "@/lib/utils";
import { AiStatusBanner } from "./AiStatusBanner";
import { useImportConfirm } from "./useImportConfirm";
import { ImportPage, ImportPageHeader, importPanel } from "./ImportPage";

function FileField({
  id,
  title,
  detail,
  required,
  file,
  select,
  disabled,
}: {
  id: string;
  title: string;
  detail: string;
  required?: boolean;
  file: File | null;
  select: (file: File | null) => void;
  disabled: boolean;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const Icon = file ? FileCheck2 : required ? UploadCloud : FileText;
  return (
    <div className="grid min-w-0 content-start gap-2.5">
      <div>
        <label htmlFor={id} className="text-sm font-semibold">
          {title}{" "}
          <span className="ms-1 text-xs font-normal text-muted-foreground">
            {required ? "필수" : "선택"}
          </span>
        </label>
        <p
          id={`${id}-detail`}
          className="mt-1 text-sm leading-relaxed text-muted-foreground"
        >
          {detail}
        </p>
      </div>
      <div
        className={cn(
          "relative grid min-h-39 min-w-0 content-center justify-items-center gap-2 rounded-lg border border-dashed border-slate-500 px-4 py-5 text-center motion-safe:transition-colors focus-within:border-indigo-700 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-indigo-600 dark:border-slate-500",
          !disabled && "hover:border-indigo-700 dark:hover:border-indigo-400",
          (dragging || file) && "border-indigo-700 dark:border-indigo-400",
        )}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={(event) => {
          if (
            !(event.relatedTarget instanceof Node) ||
            !event.currentTarget.contains(event.relatedTarget)
          )
            setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const next = event.dataTransfer.files[0];
          if (disabled || !next) return;
          if (inputRef.current) {
            const selected = new DataTransfer();
            selected.items.add(next);
            inputRef.current.files = selected.files;
          }
          select(next);
        }}
      >
        <input
          id={id}
          ref={inputRef}
          name={id}
          type="file"
          accept=".pdf,.hwpx,.hwp"
          aria-describedby={`${id}-detail${file ? ` ${id}-selected` : ""}`}
          disabled={disabled}
          className="absolute inset-0 z-10 w-full cursor-pointer opacity-0 disabled:cursor-default"
          onChange={(event) => {
            const next = event.currentTarget.files?.[0];
            if (next) select(next);
          }}
        />
        <span className="grid size-10 place-items-center rounded-lg border border-indigo-200 text-indigo-800 dark:border-indigo-700 dark:text-indigo-200">
          <Icon aria-hidden="true" className="size-5" />
        </span>
        <div role="status" className="min-w-0 max-w-full space-y-0.5">
          <p
            id={`${id}-selected`}
            className="[overflow-wrap:anywhere] text-sm font-semibold"
          >
            {file?.name ?? "파일 고르기"}
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground tabular-nums">
            {file
              ? `${new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 1 }).format(file.size / 1024)} KB · 눌러서 바꾸기`
              : "한글(HWPX)이나 PDF 파일을 여기로 끌어다 놓아도 돼요."}
          </p>
        </div>
      </div>
      {file && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled}
          onClick={() => {
            if (inputRef.current) {
              inputRef.current.value = "";
              inputRef.current.focus();
            }
            select(null);
          }}
          className="w-fit text-muted-foreground"
        >
          <X aria-hidden="true" />
          {title} 빼기
        </Button>
      )}
    </div>
  );
}

export function ImportUpload() {
  const router = useRouter();
  const { units } = useUnits({ page: 1, limit: 1000 });
  const { data: ai } = useQuestionImportStatus();
  const [question, setQuestion] = useState<File | null>(null);
  const [answer, setAnswer] = useState<File | null>(null);
  const [unit, setUnit] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<number | null>(null);
  const { confirm, dialog } = useImportConfirm();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!question || busy) return;
    setBusy(true);
    setError("");
    setProgress(0);
    setCreated(null);
    try {
      const [q, a] = await Promise.all([
        describeUpload(question),
        answer ? describeUpload(answer) : null,
      ]);
      const job = await createImport(q, a, unit ? Number(unit) : undefined);
      setCreated(job.jobId);
      if (
        job.duplicateOfJobId &&
        !(await confirm({
          title: "이미 가져온 파일이에요",
          detail: "같은 파일을 한 번 더 가져올까요?",
          action: "한 번 더 가져오기",
        }))
      ) {
        await importMutate(`${importPath}/${job.jobId}`, "delete");
        setCreated(null);
        return;
      }
      const size = question.size + (answer?.size ?? 0);
      await uploadImportFile(question, job.questionUpload, (sent) =>
        setProgress(Math.floor((sent * 100) / size)),
      );
      if (job.answerUpload && answer)
        await uploadImportFile(answer, job.answerUpload, (sent) =>
          setProgress(Math.floor(((question.size + sent) * 100) / size)),
        );
      await importJobAction(job.jobId, "start");
      router.push(`${importPath}/${job.jobId}`);
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <ImportPage>
      <ImportPageHeader
        back
        title="문제지 가져오기"
        description="문제지와 정답지 파일을 올리면 AI가 문제를 찾아 줘요. 찾은 문제는 확인한 뒤에 등록해요."
      />
      <AiStatusBanner />
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_17rem]">
        <form
          onSubmit={submit}
          className={cn(importPanel, "@container/upload")}
        >
          <section className="grid gap-5 p-4 sm:p-6">
            <h2 className="text-lg font-semibold">파일 올리기</h2>
            <div className="grid min-w-0 items-start gap-5 @min-[32rem]/upload:grid-cols-2">
              <FileField
                id="question-file"
                title="문제지"
                detail="문제가 들어 있는 파일이에요."
                required
                file={question}
                select={setQuestion}
                disabled={busy}
              />
              <FileField
                id="answer-file"
                title="정답지"
                detail="정답이 다른 파일에 따로 있을 때만 올려 주세요."
                file={answer}
                select={setAnswer}
                disabled={busy}
              />
            </div>
            <div className="grid min-w-0 gap-2 border-t border-slate-200 pt-5 dark:border-border">
              <label htmlFor="import-unit" className="text-sm font-semibold">
                기본 능력단위{" "}
                <span className="ms-1 text-xs font-normal text-muted-foreground">
                  선택
                </span>
              </label>
              <select
                id="import-unit"
                name="import-unit"
                value={unit}
                disabled={busy}
                onChange={(event) => setUnit(event.target.value)}
                className="min-h-10 w-full min-w-0 max-w-sm rounded-lg border border-slate-400 px-3 text-base focus-visible:outline-2 focus-visible:outline-indigo-600 sm:text-sm dark:border-slate-500"
              >
                <option value="">나중에 고를게요</option>
                {units.map((item) => (
                  <option value={item.id} key={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
          </section>
          <footer className="grid gap-3 border-t border-slate-200 px-4 py-4 sm:px-6 dark:border-border">
            {busy && (
              <progress
                className="h-2 w-full accent-indigo-700"
                value={progress}
                max={100}
                aria-label="파일을 올린 정도"
              />
            )}
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-300 p-3 text-sm text-rose-800 dark:border-rose-700 dark:text-rose-200"
              >
                <CircleAlert
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                />
                <p className="[overflow-wrap:anywhere]">{error}</p>
              </div>
            )}
            {error && created && (
              <Link
                className="w-fit text-sm underline underline-offset-4"
                href={`${importPath}/${created}`}
              >
                방금 만든 가져오기 열기
              </Link>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                확인을 마친 문제만 문제 목록에 등록돼요.
              </p>
              <Button
                type="submit"
                size="lg"
                className="w-full sm:w-auto"
                disabled={!ai?.available || !question || busy}
              >
                {busy ? `올리는 중 ${progress}%` : "올리고 분석 시작"}
                {!busy && <ArrowRight aria-hidden="true" />}
              </Button>
            </div>
          </footer>
        </form>
        <aside
          className={cn(importPanel, "grid gap-4 p-4 sm:p-5")}
          aria-labelledby="upload-guide-heading"
        >
          <h2 id="upload-guide-heading" className="font-semibold">
            올리기 전에 확인해 주세요
          </h2>
          <div className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground">
            <Info
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-indigo-700 dark:text-indigo-300"
            />
            <p>옛날 한글(HWP) 파일은 한글에서 HWPX로 다시 저장해 주세요.</p>
          </div>
          <div className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground">
            <ClipboardCheck
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-indigo-700 dark:text-indigo-300"
            />
            <p>
              듣기 문제처럼 등록할 수 없는 문제는 분석이 끝난 뒤 ‘등록할 수
              없는 문제’ 목록에서 볼 수 있어요.
            </p>
          </div>
        </aside>
      </div>
      {dialog}
    </ImportPage>
  );
}
