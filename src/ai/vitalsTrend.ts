import { Observation } from '../fhir/types';

export interface TrendClaim {
  code: string; display: string;
  direction: 'rising' | 'falling' | 'stable';
  delta: number; unit: string;
  citations: string[]; // Observation resource IDs supporting the claim
  valid: boolean;      // validated: cited observations exist and bracket the delta
  failure?: string;
}

const STABLE_BAND: Record<string, number> = { '8480-6': 5, '8462-4': 3, '8867-4': 3, '29463-7': 0.5 };

export function extractTrends(observations: Observation[]): TrendClaim[] {
  const byCode = new Map<string, Observation[]>();
  for (const o of observations) {
    const list = byCode.get(o.code) ?? [];
    list.push(o); byCode.set(o.code, list);
  }
  const claims: TrendClaim[] = [];
  for (const [code, list] of byCode) {
    if (list.length < 2) continue;
    const sorted = [...list].sort((a, b) => a.effective.localeCompare(b.effective));
    const first = sorted[0]; const last = sorted[sorted.length - 1];
    const delta = Math.round((last.value - first.value) * 100) / 100;
    const band = STABLE_BAND[code] ?? Math.abs(first.value) * 0.05;
    const direction = Math.abs(delta) <= band ? 'stable' : delta > 0 ? 'rising' : 'falling';
    claims.push({ code, display: last.display, direction, delta, unit: last.unit, citations: [first.id, last.id], valid: true });
  }
  return claims;
}

/** A claim is valid only if both cited observations exist, share the code,
 *  and their value difference equals the claimed delta. */
export function validateClaim(claim: TrendClaim, observations: Observation[]): TrendClaim {
  const byId = new Map(observations.map(o => [o.id, o]));
  const [a, b] = claim.citations.map(id => byId.get(id));
  if (!a || !b) return { ...claim, valid: false, failure: 'missing_citation' };
  if (a.code !== claim.code || b.code !== claim.code) return { ...claim, valid: false, failure: 'citation_code_mismatch' };
  const actual = Math.round((b.value - a.value) * 100) / 100;
  if (Math.abs(actual - claim.delta) > 0.01) return { ...claim, valid: false, failure: 'delta_mismatch' };
  return { ...claim, valid: true };
}
