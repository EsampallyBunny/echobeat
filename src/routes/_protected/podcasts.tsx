import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/app-shell";
import { Podcast } from "lucide-react";

export const Route = createFileRoute("/_protected/podcasts")({
  head: () => ({ meta: [{ title: "Podcasts — EchoBeat" }] }),
  component: () => (
    <AppShell>
      <div className="p-6 md:p-8 flex flex-col items-center justify-center min-h-[60vh] text-center">
        <Podcast className="size-16 text-primary mb-4" />
        <h1 className="text-3xl font-bold font-display">Podcasts</h1>
        <p className="text-muted-foreground mt-2 max-w-md">Discover talks, stories, and shows. Podcast library coming soon.</p>
      </div>
    </AppShell>
  ),
});
