import React from "react";
import { AdminPage } from "@/app/admin/_components/AdminPage";
import Exams from "./_components/Exams";

const AdminExamsPage: React.FC = () => {
  return (
    <AdminPage>
      <Exams />
    </AdminPage>
  );
};

export default AdminExamsPage;
