import React from "react";
import { redirect } from "next/navigation";
import { AdminPage } from "@/app/admin/_components/AdminPage";
import { EXAM_ENABLED } from "@/utils/features";
import Exams from "./_components/Exams";

const AdminExamsPage: React.FC = () => {
  // 시험 기능을 끈 환경에서는 주소로 직접 들어와도 첫 화면으로 보낸다.
  if (!EXAM_ENABLED) redirect("/admin");

  return (
    <AdminPage>
      <Exams />
    </AdminPage>
  );
};

export default AdminExamsPage;
