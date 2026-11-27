import { redirect } from "next/navigation";

export default function RemovedAccountsPage() {
  redirect("/admin/orgs");
}
