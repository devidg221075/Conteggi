export type IncomeStatusUI = "da_fatturare" | "fatturato" | "incassato";

const MAP: Record<IncomeStatusUI, { label: string; cls: string }> = {
  da_fatturare: { label: "Da fatturare", cls: "bg-warning/15 text-warning" },
  fatturato: { label: "Fatturato", cls: "bg-accent/15 text-accent" },
  incassato: { label: "Incassato", cls: "bg-positive/15 text-positive" },
};

export function StatusBadge({ status }: { status: IncomeStatusUI }) {
  const { label, cls } = MAP[status];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>{label}</span>;
}
