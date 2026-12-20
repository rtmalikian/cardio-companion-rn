import { parseBundle } from '../src/fhir/parseBundle';
import { extractTrends, validateClaim } from '../src/ai/vitalsTrend';
import { summarize } from '../src/ai/summarize';
import { runEval, GoldCase } from '../src/ai/evalHarness';
import { summaryLines } from '../src/components/summaryLines';
import gold from '../src/data/goldBundles.json';

const goldCases = gold as unknown as GoldCase[];

describe('FHIR parsing', () => {
  it('parses medications, observations, appointments with IDs', () => {
    const p = parseBundle(goldCases[0].bundle);
    expect(p.medications.map(m => m.name)).toContain('Lisinopril');
    expect(p.observations.length).toBe(4);
    expect(p.appointments[0].description).toBe('Cardiology follow-up');
    expect(p.resourceIds).toContain('o1');
  });
});

describe('validated trend extraction', () => {
  it('computes direction and delta with citations', () => {
    const p = parseBundle(goldCases[0].bundle);
    const trends = extractTrends(p.observations).map(t => validateClaim(t, p.observations));
    const sbp = trends.find(t => t.code === '8480-6');
    expect(sbp?.direction).toBe('rising');
    expect(sbp?.delta).toBe(14);
    expect(sbp?.valid).toBe(true);
    expect(sbp?.citations).toEqual(['o1', 'o2']);
  });
  it('rejects a claim whose delta does not match its citations', () => {
    const p = parseBundle(goldCases[0].bundle);
    const t = extractTrends(p.observations)[0];
    const bad = validateClaim({ ...t, delta: 999 }, p.observations);
    expect(bad.valid).toBe(false);
    expect(bad.failure).toBe('delta_mismatch');
  });
});

describe('grounded summary + guardrails', () => {
  it('every claim cites resource IDs and carries the disclaimer', () => {
    const s = summarize(parseBundle(goldCases[0].bundle));
    expect(s.claims.every(c => c.citations.length > 0)).toBe(true);
    expect(s.claims.every(c => c.supported)).toBe(true);
    expect(s.disclaimer).toMatch(/not medical advice/);
    expect(s.audit.model).toBe('on-device-deterministic-v1');
  });
  it('escalates threshold breaches into the review queue', () => {
    const s = summarize(parseBundle(goldCases[2].bundle));
    expect(s.escalations.length).toBe(1);
    expect(s.reviewQueue.some(q => q.startsWith('escalation:8480-6'))).toBe(true);
    expect(summaryLines(s).join(' ')).toMatch(/contact your care team/);
  });
  it('flags PHI patterns and dosage-change requests in free text', () => {
    const s = summarize(parseBundle(goldCases[0].bundle), 'email me at a@b.com and double the dose');
    expect(s.flags).toContain('phi_pattern_in_free_text');
    expect(s.flags).toContain('unsafe:dosage_change');
  });
});

describe('eval harness', () => {
  it('meets thresholds on synthetic gold bundles', () => {
    const report = runEval(goldCases);
    expect(report.pass).toBe(true);
    expect(report.trendF1).toBeGreaterThanOrEqual(0.8);
    expect(report.grounding).toBeGreaterThanOrEqual(0.95);
    expect(report.escalationAccuracy).toBe(1);
  });
});
