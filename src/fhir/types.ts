export interface FhirResource { resourceType: string; id: string; [k: string]: unknown; }
export interface FhirBundle { resourceType: 'Bundle'; entry?: { resource: FhirResource }[]; }
export interface Medication { id: string; name: string; dosage?: string; status: string; }
export interface Observation { id: string; code: string; display: string; value: number; unit: string; effective: string; }
export interface Appointment { id: string; description: string; start: string; status: string; }
export interface ParsedBundle { medications: Medication[]; observations: Observation[]; appointments: Appointment[]; resourceIds: string[]; }
