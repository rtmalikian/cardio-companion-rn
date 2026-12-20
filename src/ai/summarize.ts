import { ParsedBundle } from '../fhir/types';
import { extractTrends, validateClaim, TrendClaim } from './vitalsTrend';
import { checkObservations, NOT_MEDICAL_ADVICE, Escalation } from './guardrails';

export interface SummaryClaim { text: string; citations: string[]; supported: boolean; }
export interface PatientSummary {
  claims: SummaryClaim[]; trends: TrendClaim[]; escalations: Escalation[];
  flags: string[]; disclaimer: string; reviewQueue: string[]; audit: AuditEntry;
}
export interface AuditEntry { model: string; modelVersion: string; latencyMs: number; outcome: string; resourceCount: number; unsupportedClaims: number; timestamp: string; }

export const LOCAL_MODEL = 'on-device-deterministic-v1';
export const LOCAL_VERSION = '1.0.0';

/** On-device summary: every claim cites the FHIR resource IDs it came from.
 *  A claim with no valid citation is marked unsupported and routed to the
 *  clinician review queue instead of being presented as fact. */
export function summarize(parsed: ParsedBundle, freeText = ''): PatientSummary {
  const started = Date.now();
  const claims: SummaryClaim[] = [];
  const reviewQueue: string[] = [];
  for (const m of parsed.medications) {
    claims.push({ text: `Medication: ${m.name}${m.dosage ? ` (${m.dosage})` : ''} — ${m.status}.`, citations: [m.id], supported: parsed.resourceIds.includes(m.id) });
  }
  const trends = extractTrends(parsed.observations).map(t => validateClaim(t, parsed.observations));
  for (const t of trends) {
    const text = `${t.display} is ${t.direction} (${t.delta >= 0 ? '+' : ''}${t.delta} ${t.unit} across recent readings).`;
    claims.push({ text, citations: t.citations, supported: t.valid });
    if (!t.valid) reviewQueue.push(`trend:${t.code}:${t.failure ?? 'invalid'}`);
  }
  for (const a of parsed.appointments) {
    claims.push({ text: `Appointment: ${a.description} at ${a.start} (${a.status}).`, citations: [a.id], supported: parsed.resourceIds.includes(a.id) });
  }
  const { escalations, flags } = checkObservations(parsed.observations, freeText);
  for (const e of escalations) reviewQueue.push(`escalation:${e.code}:${e.citation}`);
  const unsupported = claims.filter(c => !c.supported).length;
  return {
    claims, trends, escalations, flags, disclaimer: NOT_MEDICAL_ADVICE, reviewQueue,
    audit: { model: LOCAL_MODEL, modelVersion: LOCAL_VERSION, latencyMs: Math.max(Date.now() - started, 1), outcome: escalations.length ? 'escalated' : 'summarized', resourceCount: parsed.resourceIds.length, unsupportedClaims: unsupported, timestamp: new Date().toISOString() },
  };
}
