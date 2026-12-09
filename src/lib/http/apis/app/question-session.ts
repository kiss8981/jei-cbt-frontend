import { BaseResponse, http } from "../../http";
import type { GetQuestionSessionAppDtoUnion } from "../dtos/app/question/get-question-session.app.dto";

export type MockAnswerSheet = {
  items: { questionMapId: string; answered: boolean }[];
};

export const mockAnswerSheetKey = (userId: number, sessionId: number) =>
  ["mock-answer-sheet", String(userId), String(sessionId)] as const;

export const getMockAnswerSheet = async (sessionId: number) => {
  const { data } = await http.get<BaseResponse<MockAnswerSheet>>(
    `/questions/sessions/${sessionId}/answer-sheet`,
  );
  if (data.code !== 200) {
    throw new Error(data.message || "답안표를 불러오지 못했습니다.");
  }
  return data.data;
};

export const getQuestionSesstionById = async (
  sessionId: string,
  {
    accessToken,
  }: {
    accessToken?: string;
  }
) => {
  const { data } = await http.get<BaseResponse<GetQuestionSessionAppDtoUnion>>(
    `/questions/sessions/${sessionId}`,
    {
      headers: {
        Authorization: accessToken ? `Bearer ${accessToken}` : "",
      },
    }
  );

  if (data.code != 200) {
    throw new Error(data.message || "문제 정보를 불러오는데 실패했습니다.");
  }

  return data.data;
};
