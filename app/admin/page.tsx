import { redirect } from "next/navigation";

import { getAdminDashboardData } from "@/actions/admin";
import AdminDashboard from "@/components/admin/AdminDashboard";
import { auth } from "@/lib/auth";

export default async function AdminPage() {
  if ((await auth())?.user.role !== "admin") redirect("/");

  return <AdminDashboard data={await getAdminDashboardData()} />;
}
