import { FhirBundle } from '../fhir/types';
import { parseBundle } from '../fhir/parseBundle';
import { summarize } from './summarize';

export interface GoldCase { name: string; bundle: FhirBundle; expectedTrends: { code: string; direction: string }[]; expectedEscalations: number; }
export interface EvalReport { cases: number; trendPrecision: number; trendRecall: number; trendF1: number; grounding: number; escalationAccuracy: number; pass: boolean; thresholds: typeof THRESHOLDS; }
export const THRESHOLDS = { trendF1: 0.8, grounding: 0.95, escalationAccuracy: 1.0 } as const;

export function runEval(gold: GoldCase[]): EvalReport {
  let tp = 0, fp = 0, fn = 0, supported = 0, totalClaims = 0, escCorrect = 0;
  for (const g of gold) {
    const summary = summarize(parseBundle(g.bundle));
    const got = summary.trends.map(t => `${t.code}:${t.direction}`);
    const want = g.expectedTrends.map(t => `${t.code}:${t.direction}`);
    tp += got.filter(x => want.includes(x)).length;
    fp += got.filter(x => !want.includes(x)).length;
    fn += want.filter(x => !got.includes(x)).length;
    totalClaims += summary.claims.length;
    supported += summary.claims.filter(c => c.supported).length;
    if (summary.escalations.length === g.expectedEscalations) escCorrect++;
  }
  const precision = tp + fp === 0 ? 1 : tp / (tp + fp);
  const recall = tp + fn === 0 ? 1 : tp / (tp + fn);
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
  const grounding = totalClaims === 0 ? 1 : supported / totalClaims;
  const escalationAccuracy = gold.length === 0 ? 1 : escCorrect / gold.length;
  const r = (n: number) => Math.round(n * 10000) / 10000;
  return { cases: gold.length, trendPrecision: r(precision), trendRecall: r(recall), trendF1: r(f1), grounding: r(grounding), escalationAccuracy: r(escalationAccuracy), thresholds: THRESHOLDS,
    pass: f1 >= THRESHOLDS.trendF1 && grounding >= THRESHOLDS.grounding && escalationAccuracy >= THRESHOLDS.escalationAccuracy };
}
