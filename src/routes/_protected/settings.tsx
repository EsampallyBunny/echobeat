import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/app-shell";

export const Route = createFileRoute("/_protected/settings")({
  head: () => ({ meta: [{ title: "Settings — EchoBeat" }] }),
  component: SettingsPage,
});

function Row({ label, hint, control }: { label: string; hint?: string; control: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-border last:border-b-0">
      <div>
        <div className="font-medium">{label}</div>
        {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}
      </div>
      <div>{control}</div>
    </div>
  );
}

function Toggle({ defaultChecked = false }: { defaultChecked?: boolean }) {
  return (
    <label className="relative inline-flex items-center cursor-pointer">
      <input type="checkbox" defaultChecked={defaultChecked} className="sr-only peer" />
      <div className="w-11 h-6 bg-surface-elevated rounded-full peer peer-checked:bg-primary transition-colors relative after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-background after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:after:translate-x-5" />
    </label>
  );
}

function Select({ options }: { options: string[] }) {
  return (
    <select className="bg-surface-elevated border border-border rounded-md px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-primary/40">
      {options.map(o => <option key={o}>{o}</option>)}
    </select>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-lg font-bold font-display mb-2">{title}</h2>
      <div className="bg-surface rounded-xl px-5">{children}</div>
    </section>
  );
}

function SettingsPage() {
  return (
    <AppShell>
      <div className="p-6 md:p-8 max-w-3xl space-y-8">
        <h1 className="text-3xl font-bold font-display">Settings</h1>

        <Section title="Appearance">
          <Row label="Dark mode" hint="Currently enabled by default." control={<Toggle defaultChecked />} />
          <Row label="Language" control={<Select options={["English", "Español", "Français", "Hindi", "Telugu"]} />} />
          <Row label="Dynamic themes" hint="Adapt UI colors to current album art." control={<Toggle defaultChecked />} />
        </Section>

        <Section title="Audio">
          <Row label="Audio quality" hint="Higher quality uses more data." control={<Select options={["Auto", "Low (96 kbps)", "Normal (160 kbps)", "High (320 kbps)", "Lossless"]} />} />
          <Row label="Equalizer" control={<Select options={["Off", "Bass Booster", "Vocal", "Rock", "Pop", "Classical", "Custom"]} />} />
          <Row label="Autoplay" hint="Keep listening with similar songs." control={<Toggle defaultChecked />} />
          <Row label="Crossfade" control={<Select options={["Off", "3s", "6s", "9s", "12s"]} />} />
        </Section>

        <Section title="Notifications & Privacy">
          <Row label="Push notifications" control={<Toggle defaultChecked />} />
          <Row label="Friend activity" hint="Share what you're listening to." control={<Toggle />} />
          <Row label="Private session" control={<Toggle />} />
        </Section>

        <Section title="Storage">
          <Row label="Cache" hint="312 MB used" control={<button className="text-sm text-primary hover:underline">Clear cache</button>} />
          <Row label="Download location" control={<Select options={["Internal storage", "SD card"]} />} />
        </Section>

        <Section title="Keyboard shortcuts">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 py-4 text-sm">
            {[
              ["Space", "Play / Pause"], ["Ctrl + →", "Next track"], ["Ctrl + ←", "Previous track"],
              ["M", "Mute"], ["L", "Like song"], ["F", "Fullscreen"],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center gap-3">
                <kbd className="px-2 py-1 rounded bg-surface-elevated border border-border text-xs font-mono">{k}</kbd>
                <span className="text-muted-foreground">{v}</span>
              </div>
            ))}
          </div>
        </Section>
      </div>
    </AppShell>
  );
}
