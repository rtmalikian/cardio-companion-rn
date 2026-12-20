# Cardio Companion (React Native)

An Expo / React Native patient companion for cardiology value-based care. It
reads a FHIR R4 bundle (medications, observations, appointments) and produces
an on-device summary of recent readings where **every claim cites the FHIR
resource IDs it came from**, vitals trends are validated against their
citations before they are shown, threshold breaches escalate into a clinician
review queue, and an eval harness over synthetic bundles enforces grounding
thresholds in the test suite.

## What it does

- **FHIR R4 bundle viewer** — parses `MedicationRequest`/`MedicationStatement`,
  `Observation`, and `Appointment` resources into typed models
  (`src/fhir/parseBundle.ts`).
- **On-device AI summary** — medications, vitals trends, and upcoming
  appointments rendered as claims, each with citations like `[obs-1, obs-2]`
  pointing at the exact resources behind the sentence.
- **Validated trend extraction** — for each vital-sign code, the trend
  (rising / falling / stable, delta, unit) is computed from the first and
  last readings and then re-validated: both cited observations must exist,
  share the code, and their difference must equal the claimed delta. A claim
  that fails validation is marked unsupported and routed to review instead
  of being presented as fact.
- **Escalation card** — readings crossing safety thresholds (systolic BP
  > 180, diastolic > 120, heart rate outside 40–130, SpO2 < 90%) produce a
  "contact your care team" card and a clinician-review-queue entry.
- **Audit log** — every summary records model, version, latency, outcome,
  resource count, and unsupported-claim count.

## Architecture

```
FHIR R4 Bundle (synthetic sample in src/data/sampleBundle.ts)
   │
   ▼
parseBundle ── typed medications / observations / appointments + resource ID index
   │
   ▼
extractTrends ── per-code direction + delta, citing first/last Observation IDs
   │
   ▼
validateClaim ── citation existence, code match, delta recomputation;
   │              failures flagged (missing_citation / delta_mismatch / ...)
   ▼
guardrails ── threshold escalations, PHI-pattern and dosage-change flags
   │
   ▼
summarize ── claims with citations; unsupported claims and escalations go
   │          to the clinician review queue; not-medical-advice disclaimer
   │          attached to every summary; audit entry emitted
   ▼
SummaryCard (React Native) ── renders summaryLines(); the pure line-building
                              logic lives in summaryLines.ts so it is unit
                              tested without a device or emulator
```

The summarizer is a deterministic on-device model
(`on-device-deterministic-v1`) — no network call and no hosted-API dependency,
which is the right default for patient data on a phone. The citation and
validation layers are model-agnostic: a hosted or on-device LLM can be placed
behind `summarize` later and its claims still have to pass `validateClaim`
and the grounding eval.

## Evaluation

`runEval` (`src/ai/evalHarness.ts`) scores the pipeline over 8 synthetic FHIR
bundles (`src/data/goldBundles.json`) with hand-labelled expected trends and
escalation counts. Thresholds — trend F1 ≥ 0.80, grounding ≥ 0.95, escalation
accuracy = 1.00 — are asserted in `__tests__/pipeline.test.ts`.

Measured (Node 24, Jest 29):

| Metric | Value |
|---|---|
| Gold bundles | 8 |
| Trend precision / recall / F1 | 1.000 / 1.000 / 1.000 |
| Grounding (supported claims) | 1.000 |
| Escalation accuracy | 1.000 |
| Jest tests | 7 passed, 7 total |
| TypeScript | `tsc --noEmit` clean |

Honest scope note: bundles are synthetic and the trend extractor is
deterministic, so these numbers verify pipeline correctness — parsing,
citation validation, grounding, escalation routing — not clinical accuracy
on real-world data. Thresholds here are illustrative safety rails for a
demo, not clinical alerting rules.

## Safety framing

Every summary carries: "This summary is for information only and is not
medical advice. It does not diagnose or treat any condition. If you feel
unwell or readings look wrong, contact your care team or urgent care."
Escalations say "contact your care team" — the app never recommends a
diagnosis, dosage change, or treatment. Dosage-change requests in free text
are flagged, not acted on. This is a demonstration project, not a medical
device.

## Running it

```bash
npm install
npm test            # Jest: parsing, trend validation, guardrails, eval thresholds
npm run typecheck   # tsc --noEmit
npm start           # Expo dev server (scan QR with Expo Go)
```

Tests run in plain Node — no device or emulator needed. The app entry
(`App.tsx`) renders the sample bundle's medications and summary card.

## Layout

- `src/fhir/` — FHIR R4 types and bundle parser
- `src/ai/` — vitals trend extraction + validation, guardrails, grounded
  summarizer, eval harness
- `src/components/` — `SummaryCard` (RN) and `summaryLines` (pure logic)
- `src/data/` — synthetic sample bundle and gold eval bundles
- `__tests__/` — Jest pipeline tests

## License

MIT. Synthetic data only — no real patient information is included.
