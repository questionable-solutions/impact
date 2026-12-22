import { useMemo, useState } from "react";
import type { SegmentVersion, Solution } from "../domain/model";
import { statusLabels } from "../domain/model";

interface SolutionsCatalogProps {
  version: SegmentVersion;
  solutions: Solution[];
  onSelectProcess: (processId: string) => void;
}

export function SolutionsCatalog({ version, solutions, onSelectProcess }: SolutionsCatalogProps) {
  const [query, setQuery] = useState("");
  const visibleSolutions = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("ru");
    if (!normalized) return solutions;
    return solutions.filter((solution) => [
      solution.title,
      solution.summary,
      solution.effect,
      ...solution.technologies,
    ].join(" ").toLocaleLowerCase("ru").includes(normalized));
  }, [query, solutions]);

  return (
    <section className="catalog" aria-labelledby="catalog-title">
      <div className="catalog__header">
        <div>
          <span className="section-kicker">Карта возможностей</span>
          <h2 id="catalog-title">ИИ-решения и механизмы влияния</h2>
          <p>Каждое решение связано с бизнес-процессами и показателями, на которые оно может влиять.</p>
        </div>
        <label className="search-field">
          <span className="sr-only">Поиск решений</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/></svg>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Поиск по решениям…" />
        </label>
      </div>

      <div className="catalog__count">Показано {visibleSolutions.length} из {version.solutions.length}</div>
      <div className="catalog-grid">
        {visibleSolutions.map((solution) => (
          <article className="solution-card" key={solution.id}>
            <div className="solution-card__header">
              <span className={`status status--${solution.status}`}>{statusLabels[solution.status]}</span>
            </div>
            <h3>{solution.title}</h3>
            <p>{solution.summary}</p>
            <div className="tag-row">{solution.technologies.map((technology) => <span className="tech-tag" key={technology}>{technology}</span>)}</div>

            <div className="solution-effect">
              <h4>Как влияет на процесс</h4>
              <p>{solution.effect}</p>
            </div>

            <div className="solution-card__section">
              <h4>Целевые KPI</h4>
              <div className="kpi-tags">
                {solution.kpiIds.map((id) => <span key={id}>{version.kpis.find((kpi) => kpi.id === id)?.name ?? id}</span>)}
              </div>
            </div>

            <details className="solution-data">
              <summary>Данные и параметры</summary>
              <h4>Необходимые данные</h4>
              <ul>{solution.requiredData.map((item) => <li key={item}>{item}</li>)}</ul>
              <dl className="parameter-list">
                {Object.entries(solution.parameters).map(([name, value]) => (
                  <div key={name}><dt>{name}</dt><dd>{String(value)}</dd></div>
                ))}
              </dl>
            </details>

            <div className="solution-card__processes">
              <h4>Процессы применения</h4>
              <div>
                {solution.processIds.map((id) => {
                  const process = version.processes.find((item) => item.id === id);
                  return process ? (
                    <button key={id} onClick={() => onSelectProcess(id)}>{process.name}<span aria-hidden="true">↗</span></button>
                  ) : null;
                })}
              </div>
            </div>
          </article>
        ))}
      </div>
      {visibleSolutions.length === 0 && (
        <div className="no-results"><h3>Решения не найдены</h3><p>Измените поисковый запрос или сбросьте фильтры.</p></div>
      )}
    </section>
  );
}
