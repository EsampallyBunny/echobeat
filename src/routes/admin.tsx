import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AdminShell } from "@/components/app/admin-shell";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin Console — EchoBeat" }] }),
  component: () => (
    <AdminShell>
      <Outlet />
    </AdminShell>
  ),
});
