import { getCurrentAdmin } from "@/lib/cms/auth";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "داشبورد مدیریت محتوا | پتروپالایش کنگان",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const user = await getCurrentAdmin();
  return <AdminDashboard initialUser={user} />;
}
