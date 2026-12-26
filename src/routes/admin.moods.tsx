import { createFileRoute } from "@tanstack/react-router";
import { SimpleCrud } from "@/components/app/simple-crud";

export const Route = createFileRoute("/admin/moods")({
  component: () => (
    <SimpleCrud
      table="moods"
      title="Moods"
      displayKey="name"
      fields={[
        { key: "name", label: "Name", required: true },
        { key: "slug", label: "slug", autoSlugFrom: "name" },
      ]}
    />
  ),
});
