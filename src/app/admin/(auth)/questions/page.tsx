import { AdminPage } from "@/app/admin/_components/AdminPage";
import Questions from "./_components/Questions";

async function AdminQuestionsPage({ searchParams }: { searchParams: Promise<{ sourceImportJobId?: string }> }) {
  const id = Number((await searchParams).sourceImportJobId);
  const sourceImportJobId = Number.isSafeInteger(id) && id > 0 ? id : undefined;
  return (
    <AdminPage>
      <Questions sourceImportJobId={sourceImportJobId} />
    </AdminPage>
  );
}

export default AdminQuestionsPage;
