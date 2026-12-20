import React from 'react';
import { View, Text } from 'react-native';
import { PatientSummary } from '../ai/summarize';
import { summaryLines } from './summaryLines';

export default function SummaryCard({ summary }: { summary: PatientSummary }) {
  return (
    <View>
      <Text>Your recent readings</Text>
      {summaryLines(summary).map((l, i) => (<Text key={i}>{l}</Text>))}
    </View>
  );
}
