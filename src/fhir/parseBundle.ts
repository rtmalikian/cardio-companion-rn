import { FhirBundle, ParsedBundle } from './types';

function codeOf(r: Record<string, unknown>): { code: string; display: string } {
  const cc = r.code as { coding?: { code?: string; display?: string }[] } | undefined;
  const coding = cc?.coding?.[0];
  return { code: coding?.code ?? 'unknown', display: coding?.display ?? 'Unknown' };
}

export function parseBundle(bundle: FhirBundle): ParsedBundle {
  const medications: ParsedBundle['medications'] = [];
  const observations: ParsedBundle['observations'] = [];
  const appointments: ParsedBundle['appointments'] = [];
  const resourceIds: string[] = [];
  for (const entry of bundle.entry ?? []) {
    const r = entry.resource as unknown as Record<string, unknown>;
    const id = String(r.id ?? '');
    resourceIds.push(id);
    if (r.resourceType === 'MedicationRequest' || r.resourceType === 'MedicationStatement') {
      const med = r.medicationCodeableConcept as { text?: string; coding?: { display?: string }[] } | undefined;
      const dosage = (r.dosageInstruction as { text?: string }[] | undefined)?.[0]?.text;
      medications.push({ id, name: med?.text ?? med?.coding?.[0]?.display ?? 'Unknown medication', dosage, status: String(r.status ?? 'unknown') });
    } else if (r.resourceType === 'Observation') {
      const { code, display } = codeOf(r);
      const vq = r.valueQuantity as { value?: number; unit?: string } | undefined;
      if (typeof vq?.value === 'number') {
        observations.push({ id, code, display, value: vq.value, unit: vq.unit ?? '', effective: String(r.effectiveDateTime ?? '') });
      }
    } else if (r.resourceType === 'Appointment') {
      appointments.push({ id, description: String(r.description ?? 'Appointment'), start: String(r.start ?? ''), status: String(r.status ?? 'unknown') });
    }
  }
  observations.sort((a, b) => a.effective.localeCompare(b.effective));
  return { medications, observations, appointments, resourceIds };
}
