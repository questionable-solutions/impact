import { useState } from "react";
import type { SegmentVersion, SolutionStatus, Technology, TransportMode } from "../domain/model";
import { statusLabels } from "../domain/model";
import { KpiCard } from "./KpiCard";
import { ProcessDetails } from "./ProcessDetails";
import { ProcessGraph } from "./ProcessGraph";
import { SolutionsCatalog } from "./SolutionsCatalog";

interface SegmentViewProps {
  version: SegmentVersion;
  versions: SegmentVersion[];
  selectedProcessId: string | null;
  standalone: boolean;
  onVersionChange: (versionId: string) => void;
  onSelectProcess: (processId: string | null) => void;
  onBack: () => void;
}

export function SegmentView({
  version,
  versions,
  selectedProcessId,
  standalone,
  onVersionChange,
  onSelectProcess,
  onBack,
}: SegmentViewProps) {
  const [view, setView] = useState<"map" | "solutions">("map");
  const [transport, setTransport] = useState<TransportMode | "all">("all");
  const [technology, setTechnology] = useState<Technology | "all">("all");
  const [status, setStatus] = useState<SolutionStatus | "all">("all");
  const technologies = Array.from(new Set(version.solutions.flatMap((solution) => solution.technologies))).sort();
  const filteredSolutions = version.solutions.filter((solution) =>
    (technology === "all" || solution.technologies.includes(technology))
    && (status === "all" || solution.status === status));
  const hasFilters = transport !== "all" || technology !== "all" || status !== "all";
  const summaryKpis = version.summaryKpiIds.flatMap((id) => {
    const kpi = version.kpis.find((item) => item.id === id);
    return kpi ? [kpi] : [];
  });

  const resetFilters = () => {
    setTransport("all");
    setTechnology("all");
    setStatus("all");
  };

  const openProcess = (processId: string) => {
    onSelectProcess(processId);
    setView("map");
  };

  return (
    <div className="segment-view page-shell">
      <div className="segment-view__navigation">
        {!standalone && <button className="back-button" onClick={onBack}><span aria-hidden="true">←</span> Вся цепочка</button>}
        <span className="breadcrumb">Сегменты <b>/</b> {version.segment.shortName}</span>
      </div>

      <section className="segment-heading">
        <div>
          <span className="section-kicker">Модель сегмента · {version.processes.length} процесс</span>
          <h1>{version.segment.title}</h1>
          <p>{version.description}</p>
        </div>
        <label className="version-select">
          <span>Версия модели</span>
          <select value={version.id} onChange={(event) => onVersionChange(event.target.value)}>
            {versions.map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}
          </select>
          <small>{version.title}</small>
        </label>
      </section>

      {version.demo && (
        <div className="demo-notice">
          <strong>Демонстрационная модель</strong>
          <span>Значения иллюстрируют совокупное целевое состояние и не оценивают вклад отдельных решений.</span>
        </div>
      )}

      <section className="summary-section" aria-labelledby="summary-title">
        <div className="section-heading">
          <div><span className="section-kicker">Текущее → целевое</span><h2 id="summary-title">Ключевые показатели сегмента</h2></div>
        </div>
        <div className="kpi-grid kpi-grid--summary">
          {summaryKpis.map((kpi) => <KpiCard kpi={kpi} key={kpi.id} />)}
        </div>
      </section>

      <div className="workspace-heading">
        <div className="view-tabs" role="tablist" aria-label="Представление модели">
          <button role="tab" aria-selected={view === "map"} className={view === "map" ? "active" : ""} onClick={() => setView("map")}>
            Процессная карта
          </button>
          <button role="tab" aria-selected={view === "solutions"} className={view === "solutions" ? "active" : ""} onClick={() => setView("solutions")}>
            ИИ-решения <span>{version.solutions.length}</span>
          </button>
        </div>
      </div>

      <div className="filter-bar" aria-label="Фильтры модели">
        <label>
          <span>Транспорт</span>
          <select value={transport} onChange={(event) => setTransport(event.target.value as TransportMode | "all")}>
            <option value="all">Все направления</option>
            <option value="sea">Море</option>
            <option value="road">Автотранспорт</option>
            <option value="rail">Железная дорога</option>
          </select>
        </label>
        <label>
          <span>Технология</span>
          <select value={technology} onChange={(event) => setTechnology(event.target.value as Technology | "all")}>
            <option value="all">Все технологии</option>
            {technologies.map((item) => <option value={item} key={item}>{item}</option>)}
          </select>
        </label>
        <label>
          <span>Статус решения</span>
          <select value={status} onChange={(event) => setStatus(event.target.value as SolutionStatus | "all")}>
            <option value="all">Все статусы</option>
            {Object.entries(statusLabels).map(([id, label]) => <option value={id} key={id}>{label}</option>)}
          </select>
        </label>
        {hasFilters && <button className="reset-button" onClick={resetFilters}>Сбросить фильтры</button>}
        <span className="filter-result">Соответствует фильтрам: {filteredSolutions.length}</span>
      </div>

      {view === "map" ? (
        <div className="workspace">
          <section className="graph-panel" aria-label="Карта бизнес-процессов">
            <ProcessGraph
              version={version}
              transport={transport}
              solutions={filteredSolutions}
              selectedProcessId={selectedProcessId}
              onSelectProcess={onSelectProcess}
            />
          </section>
          <ProcessDetails version={version} processId={selectedProcessId} />
        </div>
      ) : (
        <SolutionsCatalog version={version} solutions={filteredSolutions} onSelectProcess={openProcess} />
      )}
    </div>
  );
}
