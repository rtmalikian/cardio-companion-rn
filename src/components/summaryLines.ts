import { PatientSummary } from '../ai/summarize';

/** Pure presentation logic, separated from the RN component so it is
 *  testable in Jest without a device or emulator. */
export function summaryLines(summary: PatientSummary): string[] {
  const lines = summary.claims.map(c => `${c.text} [${c.citations.join(', ')}]${c.supported ? '' : ' (needs clinician review)'}`);
  for (const e of summary.escalations) lines.push(`Please contact your care team: ${e.display} ${e.value} ${e.unit} (${e.threshold}). [${e.citation}]`);
  lines.push(summary.disclaimer);
  return lines;
}
