import type { Plugin } from "vite";
import { loadLogisticsModel } from "./load-model.ts";

const virtualModuleId = "virtual:logistics-model";
const resolvedVirtualModuleId = `\0${virtualModuleId}`;

export function logisticsModelPlugin(): Plugin {
  const watchedFiles = new Set<string>();

  return {
    name: "logistics-model",
    resolveId(id) {
      if (id === virtualModuleId) {
        return resolvedVirtualModuleId;
      }
    },
    load(id) {
      if (id !== resolvedVirtualModuleId) {
        return;
      }
      const segment = process.env.VITE_SEGMENT?.trim() || null;
      const { model, files } = loadLogisticsModel(process.cwd(), segment);
      files.forEach((file) => {
        watchedFiles.add(file);
        this.addWatchFile(file);
      });
      return `export default ${JSON.stringify(model)};`;
    },
    handleHotUpdate({ file, server }) {
      if (!watchedFiles.has(file)) {
        return;
      }
      const module = server.moduleGraph.getModuleById(resolvedVirtualModuleId);
      if (module) {
        server.moduleGraph.invalidateModule(module);
      }
      server.ws.send({ type: "full-reload", path: "*" });
      return [];
    },
  };
}
