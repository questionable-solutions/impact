import type { Chain, SegmentVersion } from "../domain/model";
import { KpiCard } from "./KpiCard";

interface ChainOverviewProps {
  chain: Chain;
  versions: SegmentVersion[];
  onSelectSegment: (segmentId: string) => void;
}

export function ChainOverview({ chain, versions, onSelectSegment }: ChainOverviewProps) {
  const defaultVersions = chain.segments.map((segment) => ({
    segment,
    version: versions.find((version) => version.segment.id === segment.id && version.isDefault)
      ?? versions.find((version) => version.segment.id === segment.id),
  }));

  return (
    <div className="overview page-shell">
      <section className="hero">
        <div className="hero__eyebrow">Навигатор цифровизации · MVP</div>
        <h1>{chain.title}</h1>
        <p>{chain.description}</p>
        <div className="hero__flow" aria-label="Структура модели">
          <span>Бизнес-процесс</span><b>→</b><span>KPI</span><b>→</b><span>ИИ-решение</span><b>→</b><span>Целевой эффект</span>
        </div>
      </section>

      <section className="overview-section" aria-labelledby="segments-title">
        <div className="section-heading">
          <div>
            <span className="section-kicker">Единая модель</span>
            <h2 id="segments-title">Сегменты цепочки</h2>
          </div>
          <span className="muted-label">{chain.segments.length} сегмент · {versions.length} версии</span>
        </div>

        <div className="segment-list">
          {defaultVersions.map(({ segment, version }) => version && (
            <article className="segment-card" key={segment.id}>
              <div className="segment-card__intro">
                <div className="segment-icon" aria-hidden="true">
                  <svg viewBox="0 0 48 48"><path d="M7 31h34l-5 9H13l-6-9Z"/><path d="M13 31V16h21v15M18 16V9h12v7M8 13h6M35 12h7"/></svg>
                </div>
                <div>
                  <span className="section-kicker">Сегмент 01</span>
                  <h3>{version.segment.title}</h3>
                  <p>{version.segment.description}</p>
                </div>
              </div>
              <div className="segment-card__stats">
                <span><strong>{version.stages.length}</strong> групп процессов</span>
                <span><strong>{version.processes.length}</strong> процесс</span>
                <span><strong>{version.solutions.length}</strong> ИИ-решений</span>
              </div>
              <div className="kpi-grid kpi-grid--overview">
                {version.summaryKpiIds.slice(0, 3).map((id) => {
                  const kpi = version.kpis.find((item) => item.id === id);
                  return kpi ? <KpiCard kpi={kpi} key={id} /> : null;
                })}
              </div>
              <button className="primary-button segment-card__button" onClick={() => onSelectSegment(segment.id)}>
                Открыть модель сегмента
                <span aria-hidden="true">→</span>
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
