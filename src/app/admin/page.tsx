import { requireAdminSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AdminRootPage() {
  await requireAdminSession();
  redirect("/admin/dashboard");
}
