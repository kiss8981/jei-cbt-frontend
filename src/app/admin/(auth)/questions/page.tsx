import Questions from "./_components/Questions";

async function AdminQuestionsPage({ searchParams }: { searchParams: Promise<{ sourceImportJobId?: string }> }) {
  const id = Number((await searchParams).sourceImportJobId);
  const sourceImportJobId = Number.isSafeInteger(id) && id > 0 ? id : undefined;
  return (
    <div className="flex flex-col px-8 py-4 gap-8">
      <Questions sourceImportJobId={sourceImportJobId} />
    </div>
  );
}

export default AdminQuestionsPage;
