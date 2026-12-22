import { z } from "zod";

export const transportModeSchema = z.enum(["sea", "road", "rail"]);
export const kpiDirectionSchema = z.enum(["higher_is_better", "lower_is_better"]);
export const solutionStatusSchema = z.enum(["concept", "planned", "pilot", "implemented"]);
export const technologySchema = z.enum(["ML", "CV", "NLP/LLM", "Optimization", "IoT"]);

const layoutSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
  width: z.number().finite().positive(),
  height: z.number().finite().positive(),
});

export const kpiSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  unit: z.string().min(1),
  current: z.number().finite(),
  target: z.number().finite(),
  direction: kpiDirectionSchema,
});

export const systemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kind: z.enum(["core", "external", "sensor", "ai"]),
  description: z.string().min(1),
});

export const stageSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  layout: layoutSchema,
});

export const processSchema = z.object({
  id: z.string().min(1),
  stageId: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  transportModes: z.array(transportModeSchema).min(1),
  systemIds: z.array(z.string().min(1)),
  dataAttributes: z.array(z.string().min(1)),
  kpiIds: z.array(z.string().min(1)).min(1),
  layout: layoutSchema,
});

export const edgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  label: z.string().min(1).optional(),
  transportModes: z.array(transportModeSchema).min(1).optional(),
});

export const solutionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().min(1),
  technologies: z.array(technologySchema).min(1),
  status: solutionStatusSchema,
  processIds: z.array(z.string().min(1)).min(1),
  kpiIds: z.array(z.string().min(1)).min(1),
  effect: z.string().min(1),
  requiredData: z.array(z.string().min(1)).min(1),
  parameters: z.record(z.string(), z.union([z.string(), z.number().finite(), z.boolean()])),
});

const segmentSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  shortName: z.string().min(1),
  description: z.string().min(1),
});

export const segmentMetadataSchema = segmentSchema.extend({
  schemaVersion: z.literal(1),
});

export const solutionCollectionSchema = z.object({
  solutions: z.array(solutionSchema).min(1),
});

export const segmentVersionSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  isDefault: z.boolean(),
  demo: z.boolean(),
  segment: segmentSchema,
  layout: z.object({
    width: z.number().finite().positive(),
    height: z.number().finite().positive(),
  }),
  summaryKpiIds: z.array(z.string().min(1)).min(1),
  stages: z.array(stageSchema).min(1),
  processes: z.array(processSchema).min(1),
  edges: z.array(edgeSchema),
  systems: z.array(systemSchema).min(1),
  kpis: z.array(kpiSchema).min(1),
  solutions: z.array(solutionSchema).min(1),
}).superRefine((version, context) => {
  const collections = [
    ["stages", version.stages],
    ["processes", version.processes],
    ["edges", version.edges],
    ["systems", version.systems],
    ["kpis", version.kpis],
    ["solutions", version.solutions],
  ] as const;

  for (const [path, items] of collections) {
    const ids = new Set<string>();
    items.forEach((item, index) => {
      if (ids.has(item.id)) {
        context.addIssue({
          code: "custom",
          message: `Повторяющийся идентификатор «${item.id}»`,
          path: [path, index, "id"],
        });
      }
      ids.add(item.id);
    });
  }

  const stageIds = new Set(version.stages.map((stage) => stage.id));
  const processIds = new Set(version.processes.map((process) => process.id));
  const systemIds = new Set(version.systems.map((system) => system.id));
  const kpiIds = new Set(version.kpis.map((kpi) => kpi.id));

  version.processes.forEach((process, processIndex) => {
    if (!stageIds.has(process.stageId)) {
      context.addIssue({
        code: "custom",
        message: `Неизвестный этап «${process.stageId}»`,
        path: ["processes", processIndex, "stageId"],
      });
    }
    process.systemIds.forEach((id, index) => {
      if (!systemIds.has(id)) {
        context.addIssue({
          code: "custom",
          message: `Неизвестная система «${id}»`,
          path: ["processes", processIndex, "systemIds", index],
        });
      }
    });
    process.kpiIds.forEach((id, index) => {
      if (!kpiIds.has(id)) {
        context.addIssue({
          code: "custom",
          message: `Неизвестный KPI «${id}»`,
          path: ["processes", processIndex, "kpiIds", index],
        });
      }
    });
  });

  version.edges.forEach((edge, edgeIndex) => {
    for (const field of ["source", "target"] as const) {
      if (!processIds.has(edge[field])) {
        context.addIssue({
          code: "custom",
          message: `Неизвестный процесс «${edge[field]}»`,
          path: ["edges", edgeIndex, field],
        });
      }
    }
  });

  version.summaryKpiIds.forEach((id, index) => {
    if (!kpiIds.has(id)) {
      context.addIssue({
        code: "custom",
        message: `Неизвестный укрупнённый KPI «${id}»`,
        path: ["summaryKpiIds", index],
      });
    }
  });

  version.solutions.forEach((solution, solutionIndex) => {
    solution.processIds.forEach((id, index) => {
      if (!processIds.has(id)) {
        context.addIssue({
          code: "custom",
          message: `Неизвестный процесс «${id}»`,
          path: ["solutions", solutionIndex, "processIds", index],
        });
      }
    });
    solution.kpiIds.forEach((id, index) => {
      if (!kpiIds.has(id)) {
        context.addIssue({
          code: "custom",
          message: `Неизвестный KPI «${id}»`,
          path: ["solutions", solutionIndex, "kpiIds", index],
        });
      }
    });
  });
});

export const chainSchema = z.object({
  schemaVersion: z.literal(1),
  title: z.string().min(1),
  description: z.string().min(1),
  segments: z.array(z.object({
    id: z.string().min(1),
  })).min(1),
}).superRefine((chain, context) => {
  const ids = new Set<string>();
  chain.segments.forEach((segment, index) => {
    if (ids.has(segment.id)) {
      context.addIssue({
        code: "custom",
        message: `Повторяющийся сегмент «${segment.id}»`,
        path: ["segments", index, "id"],
      });
    }
    ids.add(segment.id);
  });
});

export type TransportMode = z.infer<typeof transportModeSchema>;
export type KpiDirection = z.infer<typeof kpiDirectionSchema>;
export type SolutionStatus = z.infer<typeof solutionStatusSchema>;
export type Technology = z.infer<typeof technologySchema>;
export type Kpi = z.infer<typeof kpiSchema>;
export type ProcessModel = z.infer<typeof processSchema>;
export type Solution = z.infer<typeof solutionSchema>;
export type SegmentVersion = z.infer<typeof segmentVersionSchema>;
export type Chain = z.infer<typeof chainSchema>;

export interface AppModel {
  chain: Chain;
  segmentId: string | null;
  versions: SegmentVersion[];
}

export const transportLabels: Record<TransportMode, string> = {
  sea: "Море",
  road: "Авто",
  rail: "ЖД",
};

export const statusLabels: Record<SolutionStatus, string> = {
  concept: "Концепция",
  planned: "Запланировано",
  pilot: "Пилот",
  implemented: "Внедрено",
};
