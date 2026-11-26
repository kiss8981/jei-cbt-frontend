"use client";

import { useState } from "react";
import { ArrowRight, ClipboardList, Layers3 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useUnits } from "@/app/admin/_hooks/apis/useUnits";
import {
  ImportJob,
  ImportSection,
} from "@/lib/http/apis/dtos/admin/question-import/question-import";
import { ImportGroup } from "@/lib/http/apis/dtos/admin/question-import/review";
import {
  importMutate,
  importPath,
} from "@/lib/http/apis/admin/question-import";
import { itemOperation } from "./review/StructureMenu";
import { sectionKindLabels } from "./review/review-labels";
import { AssetPicker } from "./AssetPicker";
import { SignedImage } from "./SignedImage";
import { cn } from "@/lib/utils";
import { importPanel } from "./ImportPage";

function UnitRow({
  jobId,
  section,
  units,
  onDone,
}: {
  jobId: number;
  section: ImportSection;
  units: { id: number; name: string }[];
  onDone: () => Promise<void>;
}) {
  const [unit, setUnit] = useState(
    section.unitId
      ? String(section.unitId)
      : section.newUnitName
        ? "new"
        : section.suggestedUnitId
          ? String(section.suggestedUnitId)
          : "",
  );
  const [name, setName] = useState(
    section.newUnitName ?? section.suggestedUnitName ?? "",
  );
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid min-w-0 gap-3 py-4 @min-[36rem]/units:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] @min-[36rem]/units:items-center">
      <div className="min-w-0">
        <p className="[overflow-wrap:anywhere] text-sm font-semibold">
          {section.label}
        </p>
        <p className="mt-1 text-sm text-muted-foreground tabular-nums">
          {section.itemCount ?? 0}문항 ·{" "}
          {section.unitId || section.newUnitName
            ? "과목 연결 완료"
            : "과목을 골라 주세요"}
        </p>
      </div>
      <div className="grid gap-2">
        <select
          value={unit}
          aria-label={`${section.label} 능력단위`}
          onChange={(event) => setUnit(event.target.value)}
          className="min-h-10 w-full min-w-0 rounded-lg border border-slate-400 px-3 text-base focus-visible:outline-2 focus-visible:outline-indigo-600 sm:text-sm dark:border-slate-500"
        >
          <option value="">선택</option>
          <option value="new">새 능력단위</option>
          {units.map((unit) => (
            <option value={unit.id} key={unit.id}>
              {unit.name}
            </option>
          ))}
        </select>
        {unit === "new" && (
          <Input
            aria-label="새 단위명"
            value={name}
            maxLength={255}
            onChange={(event) => setName(event.target.value)}
          />
        )}
      </div>
      <Button
        variant="outline"
        className="justify-self-start"
        disabled={busy || !unit || (unit === "new" && !name.trim())}
        onClick={async () => {
          setBusy(true);
          try {
            await importMutate(
              `${importPath}/${jobId}/sections/${section.id}`,
              "put",
              unit === "new"
                ? { newUnitName: name.trim() }
                : { unitId: Number(unit) },
            );
            await onDone();
          } catch (error) {
            toast.error((error as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        과목 연결
      </Button>
    </div>
  );
}

function GroupRow({
  group,
  jobId,
  reload,
  select,
}: {
  group: ImportGroup;
  jobId: number;
  reload: () => Promise<void>;
  select: (id: number) => void;
}) {
  const [title, setTitle] = useState(group.title ?? "");
  const [passage, setPassage] = useState(group.passage ?? "");
  const [assets, setAssets] = useState(group.assetIds);
  const [ids, setIds] = useState(
    group.members?.map((member) => Number(member.id)) ?? [],
  );
  const [busy, setBusy] = useState(false);
  async function save(reorder = false) {
    setBusy(true);
    try {
      if (reorder)
        await itemOperation(jobId, {
          op: "REORDER_GROUP",
          groupId: Number(group.id),
          version: group.version,
          itemIds: ids,
        });
      else
        await importMutate(`${importPath}/${jobId}/groups/${group.id}`, "put", {
          version: group.version,
          title,
          passage,
          assetIds: assets,
        });
      await reload();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="space-y-2 rounded border p-3">
      <summary className="cursor-pointer font-medium">
        {group.title || "공통 자료"} · {group.members?.length ?? 0}문항
      </summary>
      <Input
        aria-label="세트 제목"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        disabled={Boolean(group.createdGroupId)}
      />
      <Textarea
        aria-label="세트 공통 지문"
        value={passage}
        onChange={(event) => setPassage(event.target.value)}
        disabled={Boolean(group.createdGroupId)}
      />
      {assets.map((id, index) => (
        <div key={id} className="flex items-center gap-2">
          <SignedImage
            jobId={jobId}
            asset={{ id }}
            label={`공통 그림 ${index + 1}`}
          />
          {!group.createdGroupId && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setAssets(assets.filter((asset) => asset !== id))}
            >
              제거
            </Button>
          )}
        </div>
      ))}
      {!group.createdGroupId && (
        <div className="flex gap-2">
          <AssetPicker
            jobId={jobId}
            onPick={(id) => {
              if (!assets.includes(id)) setAssets([...assets, id]);
            }}
          />
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => save()}
          >
            공통 자료 저장
          </Button>
        </div>
      )}
      <ol className="space-y-1">
        {ids.map((id, index) => (
          <li key={id} className="flex items-center gap-2 text-sm">
            <button className="underline" onClick={() => select(id)}>
              {
                group.members?.find((member) => Number(member.id) === id)
                  ?.sourceNumber
              }
              번
            </button>
            {!group.createdGroupId && (
              <Button
                size="sm"
                variant="ghost"
                disabled={index === 0}
                onClick={() => {
                  const order = [...ids];
                  [order[index - 1], order[index]] = [
                    order[index],
                    order[index - 1],
                  ];
                  setIds(order);
                }}
              >
                위로
              </Button>
            )}
          </li>
        ))}
      </ol>
      {!group.createdGroupId && (
        <Button
          size="sm"
          variant="outline"
          disabled={busy || ids.length < 2}
          onClick={() => save(true)}
        >
          순서 저장
        </Button>
      )}
    </details>
  );
}

export function SectionUnitStep({
  job,
  reload,
  onSelect,
  next,
}: {
  job: ImportJob;
  reload: () => Promise<void>;
  onSelect: (id: number) => void;
  next: () => void;
}) {
  const { units } = useUnits({ page: 1, limit: 1000 });
  const sections = job.sections.filter(
    (section) => section.kind === "QUESTIONS",
  );
  const [links, setLinks] = useState<Record<number, string>>({});
  const differences = job.reconciliation.filter(
    (row) =>
      row.expected !== row.found ||
      row.bodyOnly.length ||
      row.answerOnly.length,
  );
  async function add(sectionId: number, sourceNumber: string) {
    try {
      const result = await itemOperation(job.id, {
        op: "ADD_ITEM",
        sectionId: Number(sectionId),
        sourceNumber,
      });
      await reload();
      if (result.itemIds.length) onSelect(result.itemIds[0]);
    } catch (error) {
      toast.error((error as Error).message);
    }
  }
  async function link(sectionId: number, questionSectionId: string) {
    try {
      await itemOperation(job.id, {
        op: "LINK_ANSWER_REGION",
        sectionId: Number(sectionId),
        questionSectionId: Number(questionSectionId),
      });
      await reload();
      toast.success("정답표를 연결했습니다.");
    } catch (error) {
      toast.error((error as Error).message);
    }
  }
  return (
    <section className="grid min-w-0 gap-5" aria-label="과목 연결">
      <section
        className={cn(importPanel, "grid gap-3 p-4 sm:p-6")}
        aria-labelledby="reconciliation-title"
      >
        <h2
          id="reconciliation-title"
          className="flex items-center gap-2 text-lg font-semibold"
        >
          <ClipboardList
            aria-hidden="true"
            className="size-5 text-indigo-700 dark:text-indigo-300"
          />{" "}
          원문과 정답표 대조
        </h2>
        {!differences.length ? (
          <p className="text-sm text-muted-foreground">
            {job.reconciliation.length
              ? "정답표의 문제 수와 찾은 문제 수가 같아요."
              : "표시할 대조 결과가 없어요."}
          </p>
        ) : (
          <details className="space-y-2">
            <summary className="cursor-pointer text-sm">
              대조 결과가 다른 구간 {differences.length}개 보기
            </summary>
            <div
              className="overflow-x-auto rounded-lg border"
              tabIndex={0}
              role="region"
              aria-label="원문과 정답표 대조표"
            >
              <table className="w-full min-w-[32rem] text-sm tabular-nums">
                <thead>
                  <tr>
                    {[
                      "구간",
                      "정답표 문제 수",
                      "찾은 문제 수",
                      "본문과 정답 있음",
                      "본문만 있음",
                      "정답만 있음",
                      "등록할 수 없음",
                    ].map((h) => (
                      <th
                        key={h}
                        scope="col"
                        className="border-b px-3 py-2.5 text-start font-medium text-muted-foreground"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {differences.map((row) => (
                    <tr
                      key={row.sectionId}
                      className="border-b align-top last:border-0"
                    >
                      <th
                        scope="row"
                        className="max-w-64 px-3 py-2 text-start [overflow-wrap:anywhere] font-medium"
                      >
                        {row.label}
                      </th>
                      <td className="p-2">{row.expected}</td>
                      <td className="p-2">{row.found}</td>
                      <td className="p-2">{row.both}</td>
                      <td className="p-2">{row.bodyOnly.join(", ") || "–"}</td>
                      <td className="p-2">
                        {row.answerOnly.map((number) => (
                          <button
                            key={number}
                            className="me-2 min-h-8 text-indigo-800 underline underline-offset-4 dark:text-indigo-200"
                            onClick={() => add(row.sectionId, number)}
                          >
                            {number}번 추가
                          </button>
                        ))}
                        {!row.answerOnly.length && "–"}
                      </td>
                      <td className="p-2">{row.unsupported}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </section>
      <section
        className={cn(importPanel, "@container/units p-4 sm:p-6")}
        aria-labelledby="import-units-title"
      >
        <h2
          id="import-units-title"
          className="flex items-center gap-2 text-lg font-semibold"
        >
          <Layers3
            aria-hidden="true"
            className="size-5 text-indigo-700 dark:text-indigo-300"
          />{" "}
          과목 연결
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          문서의 각 부분을 어느 능력단위에 넣을지 골라 주세요.
        </p>
        <div className="mt-3 divide-y">
          {sections.map((section) => (
            <UnitRow
              key={section.id}
              jobId={job.id}
              section={section}
              units={units}
              onDone={reload}
            />
          ))}
        </div>
      </section>
      <details className={cn(importPanel, "space-y-3 p-4 sm:p-5")}>
        <summary className="cursor-pointer font-medium">
          정답표 연결과 문서 구성
        </summary>
        {job.sections
          .filter((section) => section.kind !== "QUESTIONS")
          .map((section) => (
            <div
              key={section.id}
              className="flex flex-wrap items-center gap-2 text-sm"
            >
              <span>
                {sectionKindLabels[section.kind] ?? "그 밖의 자료"} ·{" "}
                {section.label}
              </span>
              {section.kind === "ANSWER_KEY" && (
                <>
                  <select
                    aria-label={`${section.label} 연결 대상`}
                    className="min-h-9 max-w-full rounded-md border px-2 text-base sm:text-sm"
                    value={links[section.id] ?? ""}
                    onChange={(event) =>
                      setLinks({ ...links, [section.id]: event.target.value })
                    }
                  >
                    <option value="">문제 구간 선택</option>
                    {sections.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!links[section.id]}
                    onClick={() => link(section.id, links[section.id])}
                  >
                    정답표 연결
                  </Button>
                </>
              )}
            </div>
          ))}
      </details>
      <div className="space-y-2">
        {job.groups
          ?.filter((group) => group.members?.length)
          .map((group) => (
            <GroupRow
              key={`${group.id}-${group.version}`}
              jobId={job.id}
              group={group}
              reload={reload}
              select={onSelect}
            />
          ))}
      </div>
      <Button
        onClick={next}
        className="justify-self-end"
        disabled={sections.some(
          (section) => !section.unitId && !section.newUnitName,
        )}
      >
        문제 확인으로 이동 <ArrowRight aria-hidden="true" />
      </Button>
    </section>
  );
}
