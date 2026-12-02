"use client";
import useSWR from "swr";
import { useDebounce } from "@uidotdev/usehooks";
import {
  adminHttp,
  adminHttpSWR,
  BaseResponse,
  PaginationResponse,
} from "@/lib/http/admin-http";
import {
  GetQuestionListAdminDto,
  QuestionListRows,
} from "@/lib/http/apis/dtos/admin/question/get-question-list.admin.dto";
import { GetQuestionAdminUnionDto } from "@/lib/http/apis/dtos/admin/question/get-question.admin.dto";
import { useState } from "react";
import { toast } from "sonner";
import { UpdateQuestionAdminDto } from "@/lib/http/apis/dtos/admin/question/update-question.admin.dto";
import {
  CreateQuestionAdminDto,
  CreateQuestionResponseAdminDto,
} from "@/lib/http/apis/dtos/admin/question/create-question.admin.dto";
export interface UseQuestionsSearchParams {
  keyword?: string;
  page?: number;
  limit?: number;
  unitIds?: string;
  questionTypes?: string;
  sourceImportJobId?: number;
}

export function useQuestions(searchParams: UseQuestionsSearchParams) {
  const debouncedKeyword = useDebounce(searchParams.keyword || "", 1500);
  const buildQueryString = (params: UseQuestionsSearchParams): string => {
    const queryParams = new URLSearchParams();

    if (params.keyword)
      queryParams.append("keyword", params.keyword.toString());
    if (params.page) queryParams.append("page", params.page.toString());
    if (params.limit) queryParams.append("limit", params.limit.toString());
    if (params.unitIds) queryParams.append("unitIds", params.unitIds);
    if (params.sourceImportJobId) queryParams.append('sourceImportJobId', String(params.sourceImportJobId));
    if (params.questionTypes)
      queryParams.append("questionTypes", params.questionTypes);

    return queryParams.toString();
  };

  // SWR로 데이터 페칭
  const debouncedSearchParams = { ...searchParams, keyword: debouncedKeyword };
  const queryString = buildQueryString(debouncedSearchParams);
  const swrKey = queryString ? `/admin/questions?${queryString}` : null;

  const { data, isLoading, error, mutate } = useSWR<
    BaseResponse<PaginationResponse<GetQuestionListAdminDto>>
  >(swrKey, adminHttpSWR, {
    revalidateOnFocus: false,
    dedupingInterval: 1000,
  });

  const questions = data?.data?.items || [];
  const totalCount = data?.data?.totalCount || 0;

  return {
    questions,
    totalCount,
    isLoading,
    error,
    refetch: mutate,
  };
}

/** 세트를 한 줄로 세는 목록. 페이지는 줄 수로 나뉘고 세트는 페이지 사이에서 쪼개지지 않아요. */
export function useQuestionRows(searchParams: UseQuestionsSearchParams) {
  const debouncedKeyword = useDebounce(searchParams.keyword || "", 1500);
  const queryParams = new URLSearchParams({ view: "rows" });
  if (debouncedKeyword) queryParams.append("keyword", debouncedKeyword);
  if (searchParams.page) queryParams.append("page", String(searchParams.page));
  if (searchParams.limit) queryParams.append("limit", String(searchParams.limit));
  if (searchParams.unitIds) queryParams.append("unitIds", searchParams.unitIds);
  if (searchParams.sourceImportJobId)
    queryParams.append("sourceImportJobId", String(searchParams.sourceImportJobId));
  if (searchParams.questionTypes)
    queryParams.append("questionTypes", searchParams.questionTypes);

  const { data, isLoading, error, mutate } = useSWR<BaseResponse<QuestionListRows>>(
    `/admin/questions?${queryParams.toString()}`,
    adminHttpSWR,
    { revalidateOnFocus: false, dedupingInterval: 1000 }
  );

  return {
    rows: data?.data?.items ?? [],
    totalCount: data?.data?.totalCount ?? 0,
    totalQuestions: data?.data?.totalQuestions ?? 0,
    totalGroups: data?.data?.totalGroups ?? 0,
    isLoading,
    error,
    refetch: mutate,
  };
}

export const useQuestion = (questionId: number) => {
  const swrKey = questionId ? `/admin/questions/${questionId}` : null;

  const { data, isLoading, error, mutate } = useSWR<
    BaseResponse<GetQuestionAdminUnionDto>
  >(swrKey, adminHttpSWR, {
    revalidateOnFocus: false,
    dedupingInterval: 1000,
  });

  const question = data?.data || null;

  return {
    question,
    isLoading,
    error,
    refetch: mutate,
  };
};
export const useQuestionUpdate = (questionId: number) => {
  const [isUpdating, setIsUpdating] = useState(false);
  const { refetch } = useQuestion(questionId);

  const handleEdit = async (
    payload: UpdateQuestionAdminDto
  ): Promise<boolean> => {
    try {
      setIsUpdating(true);

      const { data } = await adminHttp.put<BaseResponse<any>>(
        `/admin/questions/${questionId}`,
        payload
      );

      if (data.code !== 200) {
        throw new Error(data.message || "문제 수정에 실패했습니다.");
      }

      // 데이터 갱신
      await refetch();

      toast.success("문제가 성공적으로 수정되었습니다.");
      return true; // 성공 시 true 반환
    } catch (error: any) {
      // 에러 메시지 추출 로직 강화
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "알 수 없는 오류가 발생했습니다.";
      toast.error(errorMessage);
      return false; // 실패 시 false 반환
    } finally {
      setIsUpdating(false);
    }
  };

  return {
    isUpdating, // isLoading 대신 구체적인 명칭 사용
    handleEdit,
  };
};

export const useQuestionCreate = () => {
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async (payload: CreateQuestionAdminDto) => {
    try {
      setIsCreating(true);
      const { data } = await adminHttp.post<
        BaseResponse<CreateQuestionResponseAdminDto>
      >("/admin/questions", payload);

      if (data.code !== 200) {
        throw new Error(data.message || "문제 등록에 실패했습니다.");
      }

      toast.success("문제가 성공적으로 등록되었습니다.");
      return data.data;
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "알 수 없는 오류가 발생했습니다.";
      toast.error(errorMessage);
      return null;
    } finally {
      setIsCreating(false);
    }
  };

  return { handleCreate, isCreating };
};
