import { createFileRoute } from "@tanstack/react-router";
import { SimpleCrud } from "@/components/app/simple-crud";

export const Route = createFileRoute("/admin/languages")({
  component: () => (
    <SimpleCrud
      table="languages"
      title="Languages"
      displayKey="name"
      fields={[
        { key: "name", label: "Name", required: true },
        { key: "code", label: "Code (e.g. en, hi)", required: true },
      ]}
    />
  ),
});
