import React from "react";
import { AdminPage } from "@/app/admin/_components/AdminPage";
import LearnRecords from "./_components/LearnRecords";

const AdminLearnRecordsPage: React.FC = () => {
  return (
    <AdminPage>
      <LearnRecords />
    </AdminPage>
  );
};

export default AdminLearnRecordsPage;
