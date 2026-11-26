import React from "react";
import { QuestionDetail } from "./_components/QuestionDetail";

const AdminQuestionDetailPage = async ({
  params,
}: {
  params: Promise<{ id: number }>;
}) => {
  const { id } = await params;

  return (
    <div className="flex flex-col px-8 py-4 gap-8">
      <QuestionDetail questionId={Number(id)} />
    </div>
  );
};

export default AdminQuestionDetailPage;
