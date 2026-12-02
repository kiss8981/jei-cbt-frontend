import { ImportProgress } from "../_components/ImportProgress";

export default async function ImportJobPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { jobId } = await params;
  return <ImportProgress id={Number(jobId)} />;
}
