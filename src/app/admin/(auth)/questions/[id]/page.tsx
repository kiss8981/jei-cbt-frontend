import React from "react";
import { AdminPage } from "@/app/admin/_components/AdminPage";
import { QuestionDetail } from "./_components/QuestionDetail";

const AdminQuestionDetailPage = async ({
  params,
}: {
  params: Promise<{ id: number }>;
}) => {
  const { id } = await params;

  return (
    <AdminPage>
      <QuestionDetail questionId={Number(id)} />
    </AdminPage>
  );
};

export default AdminQuestionDetailPage;
