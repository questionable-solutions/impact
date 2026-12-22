import type { SegmentVersion } from "../domain/model";
import { statusLabels, transportLabels } from "../domain/model";
import { KpiCard } from "./KpiCard";

interface ProcessDetailsProps {
  version: SegmentVersion;
  processId: string | null;
}

export function ProcessDetails({ version, processId }: ProcessDetailsProps) {
  const process = version.processes.find((item) => item.id === processId);

  if (!process) {
    return (
      <aside className="details-panel details-panel--empty">
        <div className="empty-illustration" aria-hidden="true">↖</div>
        <h3>Карточка процесса</h3>
        <p>Выберите процесс на схеме, чтобы увидеть показатели, системы, данные и применимые ИИ-решения.</p>
        <div className="empty-legend"><span className="mini-solution-count">3</span> Количество ИИ-решений на схеме</div>
      </aside>
    );
  }

  const stage = version.stages.find((item) => item.id === process.stageId);
  const kpis = process.kpiIds.flatMap((id) => {
    const kpi = version.kpis.find((item) => item.id === id);
    return kpi ? [kpi] : [];
  });
  const systems = process.systemIds.flatMap((id) => {
    const system = version.systems.find((item) => item.id === id);
    return system ? [system] : [];
  });
  const solutions = version.solutions.filter((solution) => solution.processIds.includes(process.id));

  return (
    <aside className="details-panel" aria-label={`Процесс: ${process.name}`}>
      <div className="details-panel__topline">
        <span className="section-kicker" style={{ color: stage?.accent }}>{stage?.title}</span>
        <div className="tag-row">
          {process.transportModes.map((mode) => <span className={`transport-tag transport-tag--${mode}`} key={mode}>{transportLabels[mode]}</span>)}
        </div>
      </div>
      <h2>{process.name}</h2>
      <p className="details-panel__description">{process.description}</p>

      <section className="detail-section">
        <h3>Показатели эффективности <span>{kpis.length}</span></h3>
        <div className="kpi-grid kpi-grid--details">
          {kpis.map((kpi) => <KpiCard kpi={kpi} detailed key={kpi.id} />)}
        </div>
      </section>

      <section className="detail-section">
        <h3>Системы и данные</h3>
        <div className="system-list">
          {systems.map((system) => <span key={system.id} title={system.description}>{system.name}</span>)}
        </div>
        <ul className="attribute-list">
          {process.dataAttributes.map((attribute) => <li key={attribute}>{attribute}</li>)}
        </ul>
      </section>

      <section className="detail-section">
        <h3>Применимые ИИ-решения <span>{solutions.length}</span></h3>
        <div className="solution-accordion">
          {solutions.map((solution) => (
            <details key={solution.id}>
              <summary>
                <span>{solution.title}</span>
                <small className={`status status--${solution.status}`}>{statusLabels[solution.status]}</small>
              </summary>
              <div className="solution-detail-body">
                <p>{solution.summary}</p>
                <div className="tag-row">{solution.technologies.map((technology) => <span className="tech-tag" key={technology}>{technology}</span>)}</div>
                <h4>Механизм влияния</h4>
                <p>{solution.effect}</p>
                <h4>Необходимые данные</h4>
                <ul>{solution.requiredData.map((item) => <li key={item}>{item}</li>)}</ul>
                <h4>Параметры</h4>
                <dl className="parameter-list">
                  {Object.entries(solution.parameters).map(([name, value]) => (
                    <div key={name}><dt>{name}</dt><dd>{String(value)}</dd></div>
                  ))}
                </dl>
              </div>
            </details>
          ))}
        </div>
      </section>
    </aside>
  );
}
