import { FhirBundle } from '../fhir/types';
export const sampleBundle: FhirBundle = {
  resourceType: 'Bundle',
  entry: [
    { resource: { resourceType: 'MedicationRequest', id: 'med-1', status: 'active', medicationCodeableConcept: { text: 'Lisinopril' }, dosageInstruction: [{ text: '10 mg daily' }] } },
    { resource: { resourceType: 'Observation', id: 'obs-1', code: { coding: [{ code: '8480-6', display: 'Systolic blood pressure' }] }, valueQuantity: { value: 128, unit: 'mmHg' }, effectiveDateTime: '2026-12-01T09:00:00Z' } },
    { resource: { resourceType: 'Observation', id: 'obs-2', code: { coding: [{ code: '8480-6', display: 'Systolic blood pressure' }] }, valueQuantity: { value: 142, unit: 'mmHg' }, effectiveDateTime: '2026-12-08T09:00:00Z' } },
    { resource: { resourceType: 'Appointment', id: 'appt-1', status: 'booked', description: 'Cardiology follow-up', start: '2026-12-22T10:00:00Z' } },
  ],
};
