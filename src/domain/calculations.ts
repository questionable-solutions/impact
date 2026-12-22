import type { Kpi } from "./model";

const numberFormatter = new Intl.NumberFormat("ru-RU", {
  maximumFractionDigits: 2,
});

export function getKpiDelta(kpi: Kpi) {
  const absolute = kpi.target - kpi.current;
  const relative = kpi.current === 0 ? null : absolute / Math.abs(kpi.current) * 100;
  const improved = kpi.direction === "higher_is_better" ? absolute > 0 : absolute < 0;
  return { absolute, relative, improved };
}

export function formatValue(value: number, unit: string) {
  return `${numberFormatter.format(value)} ${unit}`;
}

export function formatDelta(value: number, unit?: string) {
  const formatted = numberFormatter.format(Math.abs(value));
  const sign = value > 0 ? "+" : value < 0 ? "−" : "±";
  return `${sign}${formatted}${unit ? ` ${unit}` : ""}`;
}
