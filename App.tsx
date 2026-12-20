import React, { useMemo } from 'react';
import { ScrollView, Text } from 'react-native';
import { parseBundle } from './src/fhir/parseBundle';
import { summarize } from './src/ai/summarize';
import { sampleBundle } from './src/data/sampleBundle';
import SummaryCard from './src/components/SummaryCard';

export default function App() {
  const parsed = useMemo(() => parseBundle(sampleBundle), []);
  const summary = useMemo(() => summarize(parsed), [parsed]);
  return (
    <ScrollView>
      <Text>Cardio Companion</Text>
      <Text>Medications: {parsed.medications.map(m => m.name).join(', ')}</Text>
      <SummaryCard summary={summary} />
    </ScrollView>
  );
}
