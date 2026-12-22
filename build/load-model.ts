import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { parse } from "yaml";
import { z } from "zod";
import {
  chainSchema,
  segmentMetadataSchema,
  segmentVersionSchema,
  solutionCollectionSchema,
  type AppModel,
  type SegmentVersion,
} from "../src/domain/model.ts";

export interface LoadedModel {
  model: AppModel;
  files: string[];
}

export function loadLogisticsModel(root: string, requestedSegment: string | null): LoadedModel {
  const chainFile = join(root, "content", "chain.yaml");
  const files = [chainFile];
  const chain = parseFile(chainFile, chainSchema, root);
  const segmentIds = new Set(chain.segments.map((segment) => segment.id));

  if (requestedSegment && !segmentIds.has(requestedSegment)) {
    throw new Error(`Сегмент «${requestedSegment}» отсутствует в content/chain.yaml`);
  }

  const segments = requestedSegment
    ? chain.segments.filter((segment) => segment.id === requestedSegment)
    : chain.segments;
  const versions: SegmentVersion[] = [];
  const versionIds = new Set<string>();

  for (const chainSegment of segments) {
    const directory = join(root, "content", "segments", chainSegment.id);
    const segmentFile = join(directory, "segment.yaml");
    files.push(segmentFile);
    const segment = parseFile(segmentFile, segmentMetadataSchema, root);
    if (segment.id !== chainSegment.id) {
      throw new Error(`${relative(root, segmentFile)}: id должен быть «${chainSegment.id}»`);
    }

    const modelDirectories = readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => join(directory, entry.name))
      .sort();
    if (modelDirectories.length === 0) {
      throw new Error(`Для сегмента «${segment.id}» не найдено каталогов моделей`);
    }

    let defaultCount = 0;
    for (const modelDirectory of modelDirectories) {
      const loaded = loadVersion(root, modelDirectory, segment);
      files.push(...loaded.files);
      const { version } = loaded;
      if (versionIds.has(version.id)) {
        throw new Error(`${relative(root, loaded.files[0])}: повторяющаяся версия «${version.id}»`);
      }
      versionIds.add(version.id);
      defaultCount += Number(version.isDefault);
      versions.push(version);
    }
    if (defaultCount !== 1) {
      throw new Error(`Сегмент «${segment.id}» должен иметь ровно одну версию по умолчанию`);
    }
  }

  return {
    model: {
      chain: { ...chain, segments },
      segmentId: requestedSegment,
      versions,
    },
    files,
  };
}

function loadVersion(
  root: string,
  directory: string,
  segment: SegmentVersion["segment"],
): { version: SegmentVersion; files: string[] } {
  const modelFile = join(directory, "model.yaml");
  const solutionsFile = join(directory, "solutions.yaml");
  const files = [modelFile];
  const modelData = readYamlFile(modelFile, root);
  if (!isRecord(modelData)) {
    throw new Error(`${relative(root, modelFile)}: ожидается YAML-объект модели`);
  }

  const hasInlineSolutions = Object.hasOwn(modelData, "solutions");
  const hasSolutionsFile = existsSync(solutionsFile);
  if (hasInlineSolutions && hasSolutionsFile) {
    throw new Error(`${relative(root, modelFile)}: решения заданы и в model.yaml, и в solutions.yaml`);
  }

  let solutions = modelData.solutions;
  if (hasSolutionsFile) {
    files.push(solutionsFile);
    solutions = parseFile(solutionsFile, solutionCollectionSchema, root).solutions;
  }

  const result = segmentVersionSchema.safeParse({ ...modelData, segment, solutions });
  if (!result.success) {
    const solutionsHaveErrors = result.error.issues.some((issue) => issue.path[0] === "solutions");
    const errorFile = hasSolutionsFile && solutionsHaveErrors ? solutionsFile : modelFile;
    throw new Error(`${relative(root, errorFile)}\n${z.prettifyError(result.error)}`);
  }
  return { version: result.data, files };
}

function parseFile<Schema extends z.ZodType>(
  file: string,
  schema: Schema,
  root: string,
): z.infer<Schema> {
  const result = schema.safeParse(readYamlFile(file, root));
  if (!result.success) {
    throw new Error(`${relative(root, file)}\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

function readYamlFile(file: string, root: string): unknown {
  try {
    return parse(readFileSync(file, "utf8"));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`${relative(root, file)}\n${message}`);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
