import { DatabaseZap } from "lucide-react";

/** Shown in place of a Life OS page when its tables don't exist yet. */
export function LifeSchemaNotice() {
  return (
    <div className="mx-auto max-w-lg rounded-xl bg-elevated p-6 text-center shadow-card">
      <DatabaseZap className="mx-auto size-6 text-accent" strokeWidth={1.5} />
      <h2 className="mt-3 font-medium">One database update needed</h2>
      <p className="mt-1.5 text-sm text-secondary">
        Areas, check-ins and reviews need the Life OS migration. Apply it once and reload this page:
      </p>
      <pre className="mt-4 rounded-lg bg-surface-hover px-3 py-2 text-left text-xs">supabase db push</pre>
      <p className="mt-2 text-xs text-faint">Migration: 20261225000001_life_os.sql</p>
    </div>
  );
}
