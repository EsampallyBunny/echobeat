import { createFileRoute } from "@tanstack/react-router";
import { SimpleCrud } from "@/components/app/simple-crud";

export const Route = createFileRoute("/admin/artists")({
  component: () => (
    <SimpleCrud
      table="artists"
      title="Artists"
      displayKey="name"
      fields={[
        { key: "name", label: "Name", required: true },
        { key: "slug", label: "slug", autoSlugFrom: "name" },
        { key: "biography", label: "Biography", type: "textarea" },
      ]}
    />
  ),
});
