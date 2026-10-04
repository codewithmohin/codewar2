import { redirect } from "next/navigation";
import { DashboardView } from "@/components/dashboard-view";
import { getDashboardData } from "@/lib/data";
import type { DashboardData } from "@/lib/types";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const data = await getDashboardData();
  if (!data) redirect("/login");
  return <DashboardView data={data as DashboardData} />;
}
