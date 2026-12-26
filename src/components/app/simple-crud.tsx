import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { slugify } from "@/lib/admin-helpers";

export type FieldDef = {
  key: string;
  label: string;
  type?: "text" | "textarea";
  required?: boolean;
  autoSlugFrom?: string; // key to derive from
};

type Row = Record<string, unknown> & { id: string };

export function SimpleCrud({
  table,
  title,
  fields,
  displayKey,
  extra,
}: {
  table: "artists" | "genres" | "languages" | "moods" | "albums";
  title: string;
  fields: FieldDef[];
  displayKey: string;
  extra?: ReactNode;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.from(table).select("*").order(displayKey);
    if (error) toast.error(error.message);
    setRows((data as Row[]) ?? []);
    setLoading(false);
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [table]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Record<string, string> = { ...form };
    for (const f of fields) {
      if (f.required && !payload[f.key]?.trim()) {
        toast.error(`${f.label} is required`);
        return;
      }
      if (f.autoSlugFrom && !payload[f.key]) {
        payload[f.key] = slugify(payload[f.autoSlugFrom] ?? "");
      }
    }
    setSaving(true);
    const { error } = await supabase.from(table).insert(payload as never);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Added");
    setForm({});
    load();
  };

  const del = async (id: string) => {
    if (!confirm("Delete?")) return;
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) return toast.error(error.message);
    load();
  };

  const inp = "w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40";

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold font-display">{title}</h1>
        <p className="text-sm text-muted-foreground mt-1">{loading ? "Loading…" : `${rows.length} total`}</p>
      </div>

      <form onSubmit={submit} className="bg-surface border border-border rounded-2xl p-4 md:p-5 space-y-3">
        <div className="grid md:grid-cols-2 gap-3">
          {fields.filter(f => !f.autoSlugFrom).map(f => (
            <div key={f.key}>
              <label className="text-xs uppercase tracking-wide text-muted-foreground mb-1.5 block">
                {f.label}{f.required ? " *" : ""}
              </label>
              {f.type === "textarea" ? (
                <textarea
                  value={form[f.key] ?? ""}
                  onChange={e => setForm(s => ({ ...s, [f.key]: e.target.value }))}
                  className={inp + " min-h-20"}
                />
              ) : (
                <input
                  value={form[f.key] ?? ""}
                  onChange={e => setForm(s => ({ ...s, [f.key]: e.target.value }))}
                  className={inp}
                  maxLength={200}
                />
              )}
            </div>
          ))}
        </div>
        {extra}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold hover:opacity-90 transition disabled:opacity-60"
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
            Add
          </button>
        </div>
      </form>

      <div className="bg-surface border border-border rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16"><Loader2 className="animate-spin size-5 text-muted-foreground" /></div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">No entries yet.</div>
        ) : (
          rows.map(r => (
            <div key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border last:border-0 text-sm">
              <div className="min-w-0">
                <div className="font-medium truncate">{String(r[displayKey] ?? "")}</div>
              </div>
              <button onClick={() => del(r.id)} aria-label="Delete" className="p-2 text-muted-foreground hover:text-destructive">
                <Trash2 className="size-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
