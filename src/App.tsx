import { useEffect, useMemo, useState } from "react";
import virtualModel from "virtual:logistics-model";
import { ChainOverview } from "./components/ChainOverview";
import { SegmentView } from "./components/SegmentView";
import type { AppModel } from "./domain/model";

const model: AppModel = virtualModel;

function getInitialState() {
  const params = new URLSearchParams(window.location.search);
  const requestedSegment = model.segmentId ?? params.get("segment");
  const segmentId = model.versions.some((version) => version.segment.id === requestedSegment)
    ? requestedSegment
    : model.segmentId;
  const segmentVersions = model.versions.filter((version) => version.segment.id === segmentId);
  const requestedVersion = params.get("version");
  const version = segmentVersions.find((item) => item.id === requestedVersion)
    ?? segmentVersions.find((item) => item.isDefault)
    ?? segmentVersions[0];
  const requestedProcess = params.get("process");
  const processId = version?.processes.some((process) => process.id === requestedProcess)
    ? requestedProcess
    : null;
  return { segmentId, versionId: version?.id ?? null, processId };
}

export default function App() {
  const [initial] = useState(getInitialState);
  const [segmentId, setSegmentId] = useState<string | null>(initial.segmentId);
  const [versionId, setVersionId] = useState<string | null>(initial.versionId);
  const [processId, setProcessId] = useState<string | null>(initial.processId);

  const segmentVersions = useMemo(
    () => model.versions.filter((version) => version.segment.id === segmentId),
    [segmentId],
  );
  const activeVersion = segmentVersions.find((version) => version.id === versionId)
    ?? segmentVersions.find((version) => version.isDefault)
    ?? segmentVersions[0];

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (segmentId) params.set("segment", segmentId);
    else params.delete("segment");
    if (activeVersion && segmentId) params.set("version", activeVersion.id);
    else params.delete("version");
    if (processId && activeVersion) params.set("process", processId);
    else params.delete("process");
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
  }, [segmentId, activeVersion, processId]);

  useEffect(() => {
    const restore = () => {
      const state = getInitialState();
      setSegmentId(state.segmentId);
      setVersionId(state.versionId);
      setProcessId(state.processId);
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  const selectSegment = (id: string) => {
    const defaultVersion = model.versions.find((version) => version.segment.id === id && version.isDefault);
    setSegmentId(id);
    setVersionId(defaultVersion?.id ?? null);
    setProcessId(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goToOverview = () => {
    setSegmentId(null);
    setVersionId(null);
    setProcessId(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="app">
      <header className="app-header">
        <button className="brand" onClick={model.segmentId ? undefined : goToOverview} aria-label="На обзор цепочки">
          <span className="brand__mark" aria-hidden="true">∿</span>
          <span><strong>INTERMODAL CHAIN AI</strong><small>Эффективность логистики</small></span>
        </button>
        <div className="app-header__meta">
          <span className="demo-badge"><i />Демонстрационные данные</span>
          <span className="build-label">{model.segmentId ? `Сборка: ${model.segmentId}` : "Полная модель"}</span>
        </div>
      </header>

      <main>
        {activeVersion ? (
          <SegmentView
            key={activeVersion.id}
            version={activeVersion}
            versions={segmentVersions}
            selectedProcessId={processId}
            standalone={Boolean(model.segmentId)}
            onVersionChange={(id) => {
              setVersionId(id);
              setProcessId(null);
            }}
            onSelectProcess={setProcessId}
            onBack={goToOverview}
          />
        ) : (
          <ChainOverview chain={model.chain} versions={model.versions} onSelectSegment={selectSegment} />
        )}
      </main>
    </div>
  );
}
