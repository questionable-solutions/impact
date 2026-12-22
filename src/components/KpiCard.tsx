import { formatDelta, formatValue, getKpiDelta } from "../domain/calculations";
import type { Kpi } from "../domain/model";

interface KpiCardProps {
  kpi: Kpi;
  detailed?: boolean;
}

export function KpiCard({ kpi, detailed = false }: KpiCardProps) {
  const delta = getKpiDelta(kpi);
  const tone = delta.absolute === 0 ? "neutral" : delta.improved ? "positive" : "negative";
  const directionLabel = kpi.direction === "higher_is_better" ? "Рост улучшает показатель" : "Снижение улучшает показатель";

  return (
    <article className={`kpi-card ${detailed ? "kpi-card--detailed" : ""}`}>
      <div className="kpi-card__heading">
        <h4>{kpi.name}</h4>
        <span className={`delta delta--${tone}`} title={directionLabel}>
          {formatDelta(delta.absolute, kpi.unit === "%" ? "п.п." : kpi.unit)}
          {delta.relative !== null && <small>{formatDelta(delta.relative, "%")}</small>}
        </span>
      </div>
      {detailed && <p className="kpi-card__description">{kpi.description}</p>}
      <div className="kpi-comparison">
        <div>
          <span>Текущее</span>
          <strong>{formatValue(kpi.current, kpi.unit)}</strong>
        </div>
        <span className="kpi-comparison__arrow" aria-hidden="true">→</span>
        <div className="kpi-comparison__target">
          <span>Целевое</span>
          <strong>{formatValue(kpi.target, kpi.unit)}</strong>
        </div>
      </div>
    </article>
  );
}
