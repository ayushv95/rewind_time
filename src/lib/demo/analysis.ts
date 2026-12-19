import "server-only";
import { cache } from "react";
import { getDemoFiles } from "./dataset";
import { buildDemoAnalysis } from "./curated";
export const getDemoAnalysis = cache(async () => buildDemoAnalysis(await getDemoFiles()));
