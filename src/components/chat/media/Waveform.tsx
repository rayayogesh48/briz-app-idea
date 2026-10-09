import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { resample } from '../../../utils/media';

export interface WaveformProps {
  /** Normalised amplitudes, 0–1. */
  samples: readonly number[];
  /** 0–1 share of bars drawn in the played color. */
  progress: number;
  playedColor: string;
  unplayedColor: string;
  width: number;
  height?: number;
}

const BAR_WIDTH = 3;
const BAR_GAP = 2;
const MIN_BAR_HEIGHT = 3;

/** Bar waveform. Samples are resampled to however many bars fit the width. */
export function Waveform({ samples, progress, playedColor, unplayedColor, width, height = 28 }: WaveformProps) {
  const barCount = Math.max(1, Math.floor((width + BAR_GAP) / (BAR_WIDTH + BAR_GAP)));
  const bars = useMemo(() => resample(samples, barCount), [samples, barCount]);
  const playedBars = Math.round(progress * bars.length);

  return (
    <View style={[styles.row, { width, height }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {bars.map((amplitude, index) => (
        <View
          key={index}
          style={{
            width: BAR_WIDTH,
            height: Math.max(MIN_BAR_HEIGHT, Math.min(1, amplitude) * height),
            borderRadius: BAR_WIDTH / 2,
            backgroundColor: index < playedBars ? playedColor : unplayedColor,
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: BAR_GAP, overflow: 'hidden' },
});
