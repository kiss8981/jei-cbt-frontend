import axios from "axios";
import { adminHttp, BaseResponse } from "@/lib/http/admin-http";
import {
  ImportCreateResult,
  ImportJob,
  UploadFileInput,
  UploadTarget,
} from "../dtos/admin/question-import/question-import";
import type { ReviewBucket } from "../dtos/admin/question-import/review";
import { friendlyImportMessage } from "./question-import-messages";

export const importPath = "/admin/question-imports";
export function importItemPath(
  jobId: number,
  itemId: number,
  bucket?: ReviewBucket,
) {
  return `${importPath}/${jobId}/items/${itemId}${bucket ? `?bucket=${bucket}` : ""}`;
}

export class ImportRequestError extends Error {
  constructor(
    readonly code: number,
    message: string,
  ) {
    super(message);
  }
}

function unwrap<T>(response: BaseResponse<T>): T {
  if (response.code !== 200)
    throw new ImportRequestError(
      response.code,
      friendlyImportMessage(response.message),
    );
  return response.data;
}

export async function importGet<T>(path: string): Promise<T> {
  return unwrap((await adminHttp.get<BaseResponse<T>>(path)).data);
}

export async function importMutate<T>(
  path: string,
  method: "post" | "put" | "delete",
  data?: unknown,
): Promise<T> {
  return unwrap(
    (await adminHttp.request<BaseResponse<T>>({ url: path, method, data }))
      .data,
  );
}

export async function describeUpload(file: File): Promise<UploadFileInput> {
  const digest = globalThis.crypto?.subtle
    ? await crypto.subtle.digest("SHA-256", await file.arrayBuffer())
    : null;
  return {
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type,
    sha256: digest
      ? Array.from(new Uint8Array(digest), (byte) =>
          byte.toString(16).padStart(2, "0"),
        ).join("")
      : undefined,
  };
}

export const createImport = (
  questionFile: UploadFileInput,
  answerFile: UploadFileInput | null,
  defaultUnitId?: number,
) =>
  importMutate<ImportCreateResult>(importPath, "post", {
    questionFile,
    answerFile,
    defaultUnitId,
  });

export async function uploadImportFile(
  file: File,
  upload: UploadTarget,
  onProgress: (size: number) => void,
) {
  await axios.put(upload.url, file, {
    headers: { "Content-Type": upload.contentType },
    onUploadProgress: (progress) =>
      onProgress(Math.min(progress.loaded, file.size)),
  });
}

export const importJobAction = (
  id: number,
  action: "start" | "cancel" | "retry" | "complete",
) => importMutate<ImportJob>(`${importPath}/${id}/${action}`, "post");
