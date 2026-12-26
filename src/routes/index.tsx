import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Radio } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "EchoBeat — Loading" },
      { name: "description", content: "Launching EchoBeat." },
      { property: "og:title", content: "EchoBeat — Loading" },
      { property: "og:description", content: "Launching EchoBeat." },
    ],
  }),
  component: SplashPage,
});

// function SplashPage() {
//   const navigate = useNavigate();

//   useEffect(() => {
//     const timer = window.setTimeout(() => {
//       navigate({ to: "/login", replace: true });
//     }, 2400);

//     return () => window.clearTimeout(timer);
//   }, [navigate]);

//   return (
//     <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 text-center">
//       <div className="relative">
//         <div className="size-20 rounded-2xl bg-primary flex items-center justify-center shadow-2xl shadow-primary/40 animate-fade-up">
//           <Radio className="size-10 text-primary-foreground" />
//         </div>
//         <div className="absolute inset-0 rounded-2xl bg-primary animate-ping opacity-20" />
//       </div>
//       <h1 className="mt-6 text-5xl font-bold font-display tracking-tight text-gradient-primary">EchoBeat</h1>
//       <div className="mt-8 flex items-end gap-1 h-6">
//         {[0, 0.15, 0.3, 0.45, 0.6].map((d) => (
//           <span
//             key={d}
//             className="w-1 bg-primary rounded-full eq-bar"
//             style={{ animationDelay: `${d}s`, height: "100%" }}
//           />
//         ))}
//       </div>
//       <p className="mt-4 text-xs text-muted-foreground uppercase tracking-[0.3em]">Loading...</p>
//     </div>
//   );
function SplashPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    const timer = window.setTimeout(() => {
      if (user) {
        navigate({ to: "/home", replace: true });
      } else {
        navigate({ to: "/login", replace: true });
      }
    }, 2400);

    return () => window.clearTimeout(timer);
  }, [loading, user, navigate]);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 text-center">
      <div className="relative">
        <div className="size-20 rounded-2xl bg-primary flex items-center justify-center shadow-2xl shadow-primary/40 animate-fade-up">
          <Radio className="size-10 text-primary-foreground" />
        </div>
        <div className="absolute inset-0 rounded-2xl bg-primary animate-ping opacity-20" />
      </div>

      <h1 className="mt-6 text-5xl font-bold font-display tracking-tight text-gradient-primary">
        EchoBeat
      </h1>

      <div className="mt-8 flex items-end gap-1 h-6">
        {[0, 0.15, 0.3, 0.45, 0.6].map((d) => (
          <span
            key={d}
            className="w-1 bg-primary rounded-full eq-bar"
            style={{
              animationDelay: `${d}s`,
              height: "100%",
            }}
          />
        ))}
      </div>

      <p className="mt-4 text-xs text-muted-foreground uppercase tracking-[0.3em]">
        Loading...
      </p>
    </div>
  );
}
