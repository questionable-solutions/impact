import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from "react";
import { formatValue } from "../domain/calculations";
import type { ProcessModel, SegmentVersion, Solution, TransportMode } from "../domain/model";

interface ProcessGraphProps {
  version: SegmentVersion;
  transport: TransportMode | "all";
  solutions: Solution[];
  selectedProcessId: string | null;
  onSelectProcess: (processId: string) => void;
}

interface ViewState {
  x: number;
  y: number;
  scale: number;
}

export function ProcessGraph({ version, transport, solutions, selectedProcessId, onSelectProcess }: ProcessGraphProps) {
  const graphRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ clientX: number; clientY: number; x: number; y: number } | null>(null);
  const [size, setSize] = useState({ width: 1200, height: 760 });
  const [view, setView] = useState<ViewState>({ x: 0, y: 0, scale: 0.75 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState(false);
  const processMap = useMemo(
    () => new Map(version.processes.map((process) => [process.id, process])),
    [version.processes],
  );
  const solutionFilterActive = solutions.length !== version.solutions.length;

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === graphRef.current);
      setFullscreenError(false);
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || document.fullscreenElement !== graphRef.current) return;
      event.preventDefault();
      void document.exitFullscreen().catch(() => setFullscreenError(true));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    setView({ x: 0, y: 0, scale: 0.75 });
  }, [version.id]);

  useEffect(() => {
    if (!selectedProcessId) return;
    const process = processMap.get(selectedProcessId);
    if (!process) return;
    setView((current) => {
      const width = size.width / current.scale;
      const height = size.height / current.scale;
      const visible = process.layout.x >= current.x
        && process.layout.y >= current.y
        && process.layout.x + process.layout.width <= current.x + width
        && process.layout.y + process.layout.height <= current.y + height;
      if (visible) return current;
      return {
        ...current,
        x: Math.max(0, process.layout.x + process.layout.width / 2 - width / 2),
        y: Math.max(0, process.layout.y + process.layout.height / 2 - height / 2),
      };
    });
  }, [selectedProcessId, size, processMap]);

  const fitToScreen = () => {
    const scale = Math.min(size.width / version.layout.width, size.height / version.layout.height) * 0.96;
    setView({
      scale,
      x: (version.layout.width - size.width / scale) / 2,
      y: (version.layout.height - size.height / scale) / 2,
    });
  };

  const zoom = (factor: number, clientX?: number, clientY?: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    setView((current) => {
      const scale = Math.min(1.8, Math.max(0.25, current.scale * factor));
      const pointX = rect && clientX !== undefined ? clientX - rect.left : size.width / 2;
      const pointY = rect && clientY !== undefined ? clientY - rect.top : size.height / 2;
      const worldX = current.x + pointX / current.scale;
      const worldY = current.y + pointY / current.scale;
      return { scale, x: worldX - pointX / scale, y: worldY - pointY / scale };
    });
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || (event.target as Element).closest("[data-process], button")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { clientX: event.clientX, clientY: event.clientY, x: view.x, y: view.y };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const origin = dragRef.current;
    if (!origin) return;
    setView((current) => ({
      ...current,
      x: origin.x - (event.clientX - origin.clientX) / current.scale,
      y: origin.y - (event.clientY - origin.clientY) / current.scale,
    }));
  };

  const stopDragging = () => {
    dragRef.current = null;
  };

  const onWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    zoom(event.deltaY > 0 ? 0.9 : 1.1, event.clientX, event.clientY);
  };

  const toggleFullscreen = async () => {
    setFullscreenError(false);
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await graphRef.current?.requestFullscreen();
      }
    } catch {
      setFullscreenError(true);
    }
  };

  return (
    <div className="graph-wrap" ref={graphRef}>
      <div className="graph-controls" aria-label="Управление картой">
        <button onClick={() => zoom(0.85)} aria-label="Уменьшить">−</button>
        <span>{Math.round(view.scale * 100)}%</span>
        <button onClick={() => zoom(1.15)} aria-label="Увеличить">+</button>
        <button className="graph-controls__fit" onClick={fitToScreen}>Вписать</button>
        <button
          type="button"
          className="graph-controls__fullscreen"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? "Выйти из полноэкранного режима" : "Открыть карту на весь экран"}
          aria-pressed={isFullscreen}
          title={isFullscreen ? "Выйти из полноэкранного режима (Esc)" : "На весь экран"}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={isFullscreen ? "M8 3v5H3 M16 3v5h5 M8 21v-5H3 M16 21v-5h5" : "M3 8h5V3 M21 8h-5V3 M3 16h5v5 M21 16h-5v5"} />
          </svg>
        </button>
      </div>
      <div
        className="graph-canvas"
        ref={containerRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
        onWheel={onWheel}
        role="region"
        aria-label="Интерактивная карта процессов. Перемещайте схему мышью и масштабируйте колесом."
      >
        <svg
          viewBox={`${view.x} ${view.y} ${size.width / view.scale} ${size.height / view.scale}`}
          width="100%"
          height="100%"
          aria-label={`Процессы: ${version.title}`}
        >
          <defs>
            <marker id="graph-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" className="graph-arrow" />
            </marker>
            <filter id="selected-shadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="5" stdDeviation="7" floodColor="#0f172a" floodOpacity="0.2" />
            </filter>
          </defs>

          {version.stages.map((stage) => (
            <g key={stage.id}>
              <rect
                x={stage.layout.x}
                y={stage.layout.y}
                width={stage.layout.width}
                height={stage.layout.height}
                rx="18"
                className="stage-background"
                style={{ stroke: stage.accent }}
              />
              <rect
                x={stage.layout.x}
                y={stage.layout.y}
                width="7"
                height={stage.layout.height}
                rx="3.5"
                fill={stage.accent}
              />
              <text x={stage.layout.x + 25} y={stage.layout.y + 35} className="stage-title" fill={stage.accent}>{stage.title}</text>
              <text x={stage.layout.x + 25} y={stage.layout.y + 58} className="stage-description">{stage.description}</text>
            </g>
          ))}

          <g className="graph-edges">
            {version.edges.map((edge) => {
              const source = processMap.get(edge.source);
              const target = processMap.get(edge.target);
              if (!source || !target) return null;
              const matchesTransport = transport === "all"
                || !edge.transportModes
                || edge.transportModes.includes(transport);
              const path = getEdgePath(source, target);
              return (
                <g key={edge.id} className={matchesTransport ? "" : "graph-muted"}>
                  <path d={path.d} markerEnd="url(#graph-arrow)" />
                  {edge.label && <text x={path.labelX} y={path.labelY - 7} className="edge-label">{edge.label}</text>}
                </g>
              );
            })}
          </g>

          {version.processes.map((process) => {
            const matchesTransport = transport === "all" || process.transportModes.includes(transport);
            const processSolutions = solutions.filter((solution) => solution.processIds.includes(process.id));
            const matchesSolutions = !solutionFilterActive || processSolutions.length > 0;
            const selected = process.id === selectedProcessId;
            const processKpis = process.kpiIds.flatMap((id) => {
              const kpi = version.kpis.find((item) => item.id === id);
              return kpi ? [kpi] : [];
            });
            const activate = () => onSelectProcess(process.id);
            const onKeyDown = (event: KeyboardEvent<SVGGElement>) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                activate();
              }
            };

            return (
              <g
                key={process.id}
                data-process={process.id}
                className={`process-node ${selected ? "process-node--selected" : ""} ${!matchesTransport || !matchesSolutions ? "graph-muted" : ""}`}
                role="button"
                tabIndex={0}
                aria-pressed={selected}
                aria-label={`${process.name}. ${processKpis.length} показателя, ${processSolutions.length} решения.`}
                onClick={activate}
                onKeyDown={onKeyDown}
              >
                <title>{process.description}</title>
                <rect
                    x={process.layout.x}
                    y={process.layout.y}
                    width={process.layout.width}
                    height={process.layout.height}
                    rx="13"
                    filter={selected ? "url(#selected-shadow)" : undefined}
                />
                <foreignObject
                  x={process.layout.x + 13}
                  y={process.layout.y + 12}
                  width={process.layout.width - 26}
                  height={process.layout.height - 24}
                  pointerEvents="none"
                >
                  <div className="process-node-body">
                    <div className="process-node-title">{process.name}</div>
                    <div className="process-node-kpis">
                      {processKpis.slice(0, 2).map((kpi) => (
                        <div className="process-node-kpi" key={kpi.id}>
                          <span>{kpi.name}</span>
                          <strong>{formatValue(kpi.current, kpi.unit)} <i>→</i> {formatValue(kpi.target, kpi.unit)}</strong>
                        </div>
                      ))}
                      {processKpis.length > 2 && <span className="process-node-more">Ещё {processKpis.length - 2} KPI в карточке процесса</span>}
                    </div>
                  </div>
                </foreignObject>
                {processSolutions.length > 0 && (
                  <g className="solution-count" transform={`translate(${process.layout.x + process.layout.width - 23} ${process.layout.y + 17})`}>
                    <title>Применимых ИИ-решений: {processSolutions.length}</title>
                    <rect x="-16" y="-13" width="32" height="26" rx="13" />
                    <text textAnchor="middle" dominantBaseline="central">{processSolutions.length}</text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="graph-hint" aria-live="polite">
        {fullscreenError
          ? "Полноэкранный режим недоступен в этом браузере"
          : `Перетаскивание — перемещение · Колесо — масштаб · Enter — выбор процесса${isFullscreen ? " · Esc — выход" : ""}`}
      </div>
    </div>
  );
}

function getEdgePath(source: ProcessModel, target: ProcessModel) {
  const a = source.layout;
  const b = target.layout;
  let startX: number;
  let startY: number;
  let endX: number;
  let endY: number;
  let d: string;

  if (b.x >= a.x + a.width - 5 || a.x >= b.x + b.width - 5) {
    const forward = b.x >= a.x + a.width;
    startX = forward ? a.x + a.width : a.x;
    startY = a.y + a.height / 2;
    endX = forward ? b.x : b.x + b.width;
    endY = b.y + b.height / 2;
    const middleX = (startX + endX) / 2;
    d = `M ${startX} ${startY} H ${middleX} V ${endY} H ${endX}`;
  } else {
    const downward = b.y >= a.y + a.height;
    startX = a.x + a.width / 2;
    startY = downward ? a.y + a.height : a.y;
    endX = b.x + b.width / 2;
    endY = downward ? b.y : b.y + b.height;
    const middleY = (startY + endY) / 2;
    d = `M ${startX} ${startY} V ${middleY} H ${endX} V ${endY}`;
  }

  return { d, labelX: (startX + endX) / 2, labelY: (startY + endY) / 2 };
}
