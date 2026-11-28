import { AdminPage } from "@/app/admin/_components/AdminPage";
import { NoticeForm } from "../_components/NoticeForm";

export default async function AdminNoticeEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminPage><NoticeForm noticeId={Number(id)} /></AdminPage>;
}
