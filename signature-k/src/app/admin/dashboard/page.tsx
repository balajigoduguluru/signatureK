import { redirect } from "next/navigation";

// /admin is the Command Center dashboard. Keep this legacy route pointing there
// so bookmarks/links to /admin/dashboard never render an empty shell.
export default function AdminDashboardPage() {
  redirect("/admin");
}
