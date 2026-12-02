const euro = new Intl.NumberFormat("it-IT", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: true,
});
const num = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 2 });

export function formatEuro(n: number): string {
  return euro.format(n);
}

export function formatHours(n: number): string {
  return `${num.format(n)} h`;
}
