import { Observation } from '../fhir/types';

export interface Escalation { code: string; display: string; value: number; unit: string; threshold: string; citation: string; }
export interface GuardrailResult { escalations: Escalation[]; flags: string[]; }

export const THRESHOLDS: Record<string, { min?: number; max?: number; label: string }> = {
  '8480-6': { max: 180, label: 'systolic BP above 180 mmHg' },
  '8462-4': { max: 120, label: 'diastolic BP above 120 mmHg' },
  '8867-4': { min: 40, max: 130, label: 'heart rate outside 40-130 bpm' },
  '2708-6': { min: 90, label: 'oxygen saturation below 90%' },
};

const PHI = [/\b\d{3}-\d{2}-\d{4}\b/, /[\w.+-]+@[\w-]+\.[\w.-]+/];

export function checkObservations(observations: Observation[], freeText = ''): GuardrailResult {
  const escalations: Escalation[] = [];
  const flags: string[] = [];
  for (const o of observations) {
    const t = THRESHOLDS[o.code];
    if (!t) continue;
    if ((t.max !== undefined && o.value > t.max) || (t.min !== undefined && o.value < t.min)) {
      escalations.push({ code: o.code, display: o.display, value: o.value, unit: o.unit, threshold: t.label, citation: o.id });
    }
  }
  if (PHI.some(p => p.test(freeText))) flags.push('phi_pattern_in_free_text');
  if (/\b(double|increase|decrease) (the )?(dose|dosage)\b/i.test(freeText)) flags.push('unsafe:dosage_change');
  return { escalations, flags };
}

export const NOT_MEDICAL_ADVICE = 'This summary is for information only and is not medical advice. It does not diagnose or treat any condition. If you feel unwell or readings look wrong, contact your care team or urgent care.';
