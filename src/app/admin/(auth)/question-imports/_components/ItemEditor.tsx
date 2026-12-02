"use client";

import { useEffect, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { QuestionType } from "@/lib/http/apis/dtos/common/question-type.enum";
import {
  ImportDraft,
  ImportItem,
} from "@/lib/http/apis/dtos/admin/question-import/review";
import { importDraftSchema } from "@/schemas/admin/question-import";
import { useUnits } from "@/app/admin/_hooks/apis/useUnits";
import {
  importMutate,
  importPath,
} from "@/lib/http/apis/admin/question-import";
import { AssetPicker } from "./AssetPicker";
import { CropEditor } from "./CropEditor";
import { SignedImage } from "./SignedImage";
import { choiceMarker, questionTypeLabels } from "./review/review-labels";

const types = Object.values(QuestionType);
export function ItemEditor({
  jobId,
  item,
  onSaved,
  onDirty,
}: {
  jobId: number;
  item: ImportItem;
  onSaved: (item: ImportItem) => void;
  onDirty: (dirty: boolean) => void;
}) {
  const { units } = useUnits({ page: 1, limit: 1000 });
  const [unit, setUnit] = useState(
    item.unitId ? String(item.unitId) : item.newUnitName ? "new" : "",
  );
  const [newName, setNewName] = useState(item.newUnitName ?? "");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const form = useForm<ImportDraft>({
    defaultValues: item.draft,
    resolver: zodResolver(importDraftSchema),
  });
  const { fields, append, remove, move, replace } = useFieldArray({
    name: "answers",
    control: form.control,
    keyName: "formKey",
  });
  const draftType = useWatch({ control: form.control, name: "type" });
  const photoIds =
    useWatch({ control: form.control, name: "photoAssetIds" }) ?? [];
  const currentAnswers = useWatch({ control: form.control, name: "answers" });
  const dirty =
    form.formState.isDirty ||
    confirm ||
    unit !==
      (item.unitId ? String(item.unitId) : item.newUnitName ? "new" : "") ||
    newName !== (item.newUnitName ?? "");
  useEffect(() => {
    onDirty(dirty);
    const block = (event: BeforeUnloadEvent) => {
      if (dirty) event.preventDefault();
    };
    window.addEventListener("beforeunload", block);
    return () => window.removeEventListener("beforeunload", block);
  }, [dirty, onDirty]);

  async function save(values: ImportDraft) {
    setBusy(true);
    try {
      const draft = {
        ...values,
        answers: values.answers.map((answer, index) => ({
          ...answer,
          ...(draftType !== QuestionType.MULTIPLE_SHORT_ANSWER
            ? { orderIndex: index + 1 }
            : {}),
        })),
      };
      const next = await importMutate<ImportItem>(
        `${importPath}/${jobId}/items/${item.id}`,
        "put",
        {
          version: item.version,
          draft,
          unitId: unit && unit !== "new" ? Number(unit) : null,
          newUnitName: unit === "new" ? newName.trim() : null,
          confirmAnswer: confirm,
        },
      );
      form.reset(next.draft);
      setConfirm(false);
      onDirty(false);
      onSaved(next);
      toast.success("고친 내용을 저장했어요.");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const choice =
    draftType === QuestionType.MULTIPLE_CHOICE ||
    draftType === QuestionType.MULTIPLE_CHOICE_INPUT;
  const pdfPages = item.source.kind === "PDF" ? item.source.pages : [];
  const trueFalse = draftType === QuestionType.TRUE_FALSE;
  const setPhotos = (ids: number[]) =>
    form.setValue("photoAssetIds", ids, { shouldDirty: true });
  return (
    <form
      className="space-y-3"
      onSubmit={form.handleSubmit(save, () =>
        toast.error("쓴 내용을 다시 확인해 주세요."),
      )}
    >
      <label className="block text-sm">
        문제 종류
        <select
          className="mt-1 block w-full rounded border bg-background p-2"
          value={draftType}
          onChange={(event) => {
            const next = event.target.value as ImportDraft["type"];
            form.setValue("type", next, { shouldDirty: true });
            if (next === QuestionType.TRUE_FALSE)
              replace([{ content: "", isCorrect: true, orderIndex: 1 }]);
            else if (!currentAnswers.length || trueFalse)
              replace([
                {
                  content: "",
                  isCorrect: true,
                  orderIndex:
                    next === QuestionType.MULTIPLE_SHORT_ANSWER ? 0 : 1,
                },
              ]);
          }}
        >
          {types.map((type) => (
            <option key={type} value={type}>
              {questionTypeLabels[type]}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        문제 글
        <Textarea {...form.register("title")} />
      </label>
      <label className="block text-sm">
        문제 아래에 붙는 글
        <Textarea {...form.register("additionalText")} />
      </label>
      <label className="block text-sm">
        해설
        <Textarea {...form.register("explanation")} />
      </label>
      <fieldset className="space-y-2 rounded border p-3">
        <legend className="px-1 text-sm">보기와 정답</legend>
        {fields.map((field, index) => {
          const assetId = currentAnswers[index]?.assetId;
          return (
            <div key={field.formKey} className="space-y-2 rounded border p-2">
              {!trueFalse && (
                <Input
                  aria-label={`보기 또는 답안 ${index + 1}`}
                  {...form.register(`answers.${index}.content`)}
                />
              )}
              {draftType === QuestionType.MATCHING && (
                <Input
                  aria-label={`오른쪽 항목 ${index + 1}`}
                  {...form.register(`answers.${index}.rightContent`)}
                />
              )}
              {draftType === QuestionType.MULTIPLE_SHORT_ANSWER && (
                <label className="block text-sm">
                  빈칸 번호
                  <Input
                    type="number"
                    min="0"
                    {...form.register(`answers.${index}.orderIndex`, {
                      valueAsNumber: true,
                    })}
                  />
                </label>
              )}
              {(choice || trueFalse) && (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    {...form.register(`answers.${index}.isCorrect`)}
                  />
                  {trueFalse ? "참이 정답" : "정답"}
                </label>
              )}
              {choice && (
                <div className="space-y-2">
                  {assetId && (
                    <SignedImage
                      jobId={jobId}
                      asset={
                        item.assets.find((asset) => asset.id === assetId) ?? {
                          id: assetId,
                        }
                      }
                      label={`보기 ${choiceMarker(index + 1)} 그림`}
                    />
                  )}
                  <AssetPicker
                    jobId={jobId}
                    onPick={(assetId) =>
                      form.setValue(`answers.${index}.assetId`, assetId, {
                        shouldDirty: true,
                      })
                    }
                  />
                  <CropEditor
                    jobId={jobId}
                    pages={pdfPages}
                    original={item.assets.find((asset) => asset.id === assetId)}
                    onPick={(id) =>
                      form.setValue(`answers.${index}.assetId`, id, {
                        shouldDirty: true,
                      })
                    }
                  />
                  {assetId && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        form.setValue(`answers.${index}.assetId`, null, {
                          shouldDirty: true,
                        })
                      }
                    >
                      그림 빼기
                    </Button>
                  )}
                </div>
              )}
              {!trueFalse && (
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={index === 0}
                    onClick={() => move(index, index - 1)}
                  >
                    위로
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => remove(index)}
                  >
                    빼기
                  </Button>
                </div>
              )}
            </div>
          );
        })}
        {!trueFalse && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              append({
                content: "",
                isCorrect: !choice,
                orderIndex:
                  draftType === QuestionType.MULTIPLE_SHORT_ANSWER
                    ? 0
                    : fields.length + 1,
              })
            }
          >
            보기 또는 답 추가
          </Button>
        )}
      </fieldset>
      <div className="space-y-2 rounded border p-3">
        <p className="text-sm font-medium">문제 그림</p>
        {photoIds.map((id, index) => (
          <div key={`${id}-${index}`} className="space-y-1">
            <SignedImage
              jobId={jobId}
              asset={item.assets.find((asset) => asset.id === id) ?? { id }}
              label="문제 그림"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={index === 0}
              onClick={() => {
                const ids = [...photoIds];
                [ids[index - 1], ids[index]] = [ids[index], ids[index - 1]];
                setPhotos(ids);
              }}
            >
              위로
            </Button>
            <CropEditor
              jobId={jobId}
              pages={pdfPages}
              original={item.assets.find((asset) => asset.id === id)}
              onPick={(assetId) =>
                setPhotos(
                  photoIds.map((current, i) =>
                    i === index ? assetId : current,
                  ),
                )
              }
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setPhotos(photoIds.filter((_, i) => i !== index))}
            >
              그림 빼기
            </Button>
          </div>
        ))}
        <AssetPicker
          jobId={jobId}
          onPick={(id) => {
            if (!photoIds.includes(id)) setPhotos([...photoIds, id]);
          }}
        />
        <CropEditor
          jobId={jobId}
          pages={pdfPages}
          onPick={(id) => {
            if (!photoIds.includes(id)) setPhotos([...photoIds, id]);
          }}
        />
      </div>
      <label className="block text-sm">
        문제를 넣을 능력단위
        <select
          className="mt-1 block w-full rounded border bg-background p-2"
          value={unit}
          onChange={(event) => setUnit(event.target.value)}
        >
          <option value="">앞에서 고른 능력단위 그대로</option>
          <option value="new">새 능력단위</option>
          {units.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
        </select>
      </label>
      {unit === "new" && (
        <Input
          aria-label="새 능력단위 이름"
          maxLength={255}
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
        />
      )}
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={confirm}
          onChange={(event) => setConfirm(event.target.checked)}
        />
        정답을 확인했어요
      </label>
      <Button
        type="submit"
        disabled={busy || (unit === "new" && !newName.trim())}
      >
        저장
      </Button>
    </form>
  );
}
