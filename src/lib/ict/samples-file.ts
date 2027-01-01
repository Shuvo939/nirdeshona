import { readFileSync } from "node:fs";

import { parseSamples, type CodeSample } from "./samples";
import { programFiles, type ProjectKind } from "./studio";

/** The sample files as the tests read them (the site fetches them). */
export const samplesOf = (kind: ProjectKind): CodeSample[] => parseSamples(kind, readFileSync(`public/code-samples/${kind}.txt`, "utf8"));
export const inputOf = (s: CodeSample) => s.files.find((f) => f.name === "input.txt")?.code ?? "";
export const codeOf = (s: CodeSample) => programFiles(s.kind, s.files);
