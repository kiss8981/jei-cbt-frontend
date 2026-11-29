"use client";

import useSWR from "swr";
import { BaseResponse, httpSWR } from "@/lib/http/http";
import { GetExamTypeAppDto } from "@/lib/http/apis/dtos/app/exam/get-exam-type.app.dto";
import { GetExamAppDto } from "@/lib/http/apis/dtos/app/exam/get-exam.app.dto";
import { EXAM_ENABLED } from "@/utils/features";

// 시험 기능을 끈 환경에서는 서버에 묻지 않는다(키가 null이면 SWR이 요청하지 않는다).
export const useExamTypes = () => {
  const { data, isLoading, error, mutate } = useSWR<
    BaseResponse<GetExamTypeAppDto[]>
  >(EXAM_ENABLED ? "/exam-types" : null, httpSWR, {
    revalidateOnFocus: false,
    dedupingInterval: 1000,
  });

  return {
    examTypes: data?.data ?? [],
    isLoading,
    error,
    refetch: mutate,
  };
};

export const useExams = (type?: string | null) => {
  const swrKey = EXAM_ENABLED && type ? `/exams?type=${type}` : null;

  const { data, isLoading, error, mutate } = useSWR<BaseResponse<GetExamAppDto[]>>(
    swrKey,
    httpSWR,
    {
      revalidateOnFocus: false,
      dedupingInterval: 1000,
    }
  );

  return {
    exams: data?.data ?? [],
    isLoading,
    error,
    refetch: mutate,
  };
};
