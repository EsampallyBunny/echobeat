import { createFileRoute } from "@tanstack/react-router";
import { SimpleCrud } from "@/components/app/simple-crud";

export const Route = createFileRoute("/admin/genres")({
  component: () => (
    <SimpleCrud
      table="genres"
      title="Genres"
      displayKey="name"
      fields={[
        { key: "name", label: "Name", required: true },
        { key: "slug", label: "slug", autoSlugFrom: "name" },
      ]}
    />
  ),
});
