// import { createFileRoute } from "@tanstack/react-router";
// import { AppShell } from "@/components/app/app-shell";
// import { TrackList } from "@/components/app/track-list";
// import { useSongs } from "@/lib/catalog";
// import { AuthGuard } from "@/components/app/auth-guard";

// export const Route = createFileRoute("/_protected/songs")({
//   component: ProtectedSongsPage,
// });

// function ProtectedSongsPage() {
//   return (
//     <AuthGuard>
//       <SongsPage />
//     </AuthGuard>
//   );
// }

// function SongsPage() {
//   const { data: songs = [] } = useSongs();

//   return (
//     <AppShell>
//       <div className="p-6 md:p-8">
//         <h1 className="text-3xl font-bold font-display mb-6">
//           All Songs
//         </h1>

//         <TrackList tracks={songs} />
//       </div>
//     </AppShell>
//   );
// }

import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/app-shell";
import { TrackList } from "@/components/app/track-list";
import { useSongs } from "@/lib/catalog";
import { AuthGuard } from "@/components/app/auth-guard";

export const Route = createFileRoute("/_protected/songs")({
  component: ProtectedSongsPage,
});

function ProtectedSongsPage() {
  return (
    <AuthGuard>
      <SongsPage />
    </AuthGuard>
  );
}

function SongsPage() {
  const { data: songs = [] } = useSongs();

  return (
    <AppShell>
      <div className="w-full px-3 md:px-8">
        <h1 className="text-4xl font-bold mb-6">All Songs</h1>

        <TrackList tracks={songs} />
      </div>
    </AppShell>
  );
}