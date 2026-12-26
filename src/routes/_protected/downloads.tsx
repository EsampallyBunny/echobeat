import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/app-shell";
import { Download } from "lucide-react";
import { AuthGuard } from "@/components/app/auth-guard";

export const Route = createFileRoute("/_protected/downloads")({
  head: () => ({ meta: [{ title: "Downloads — EchoBeat" }] }),
  component: ProtectedDownloadsPage,
});

function ProtectedDownloadsPage() {
  return (
    <AuthGuard>
      <DownloadsPage />
    </AuthGuard>
  );
}

function DownloadsPage() {
  return (
    <AppShell>
      <div className="p-6 md:p-8 flex flex-col items-center justify-center min-h-[60vh] text-center">
        <Download className="size-16 text-primary mb-4" />

        <h1 className="text-3xl font-bold font-display">
          Downloads
        </h1>

        <p className="text-muted-foreground mt-2 max-w-md">
          Save playlists, albums, and liked songs for offline listening.
        </p>

        <button className="mt-6 px-6 py-2.5 rounded-full bg-primary text-primary-foreground font-semibold hover:bg-primary-glow transition-colors">
          Enable offline mode
        </button>
      </div>
    </AppShell>
  );
}

// import { createFileRoute } from "@tanstack/react-router";
// import { AppShell } from "@/components/app/app-shell";
// import { Download } from "lucide-react";
// import { AuthGuard } from "@/components/app/auth-guard";



// function ProtectedDownloadsPage() {
//   return (
//     <AuthGuard>
//       <DownloadsPage />
//     </AuthGuard>
//   );
// }

// // export const Route = createFileRoute("/downloads")({
// //   head: () => ({ meta: [{ title: "Downloads — EchoBeat" }] }),
// //   component: () => (
// export const Route = createFileRoute("/downloads")({
//   head: () => ({ meta: [{ title: "Downloads — EchoBeat" }] }),
//   component: ProtectedDownloadsPage,
// });
//     <AppShell>
//       <div className="p-6 md:p-8 flex flex-col items-center justify-center min-h-[60vh] text-center">
//         <Download className="size-16 text-primary mb-4" />
//         <h1 className="text-3xl font-bold font-display">Downloads</h1>
//         <p className="text-muted-foreground mt-2 max-w-md">Save playlists, albums, and liked songs for offline listening.</p>
//         <button className="mt-6 px-6 py-2.5 rounded-full bg-primary text-primary-foreground font-semibold hover:bg-primary-glow transition-colors">Enable offline mode</button>
//       </div>
//     </AppShell>
//   ),
// });
