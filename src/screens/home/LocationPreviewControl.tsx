import { Eye, X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ChatText, useTheme, useThemedStyles, type Theme } from '../..';
import type { DetectionOutcome } from '../../components/location/LocationPickerSheet';

/** A state of the location switch that can be opened directly. */
export type LocationPreviewId =
  | 'default-location'
  | 'picker-open'
  | 'searching'
  | 'search-results'
  | 'no-results'
  | 'location-changed'
  | 'long-address'
  | 'permission-denied'
  | 'location-unavailable'
  | 'content-updated'
  | 'out-of-area'
  | 'set-on-map'
  | 'map-far-away'
  | 'address-details';

export const LOCATION_PREVIEWS: readonly { id: LocationPreviewId; label: string }[] = [
  { id: 'default-location', label: 'Default location' },
  { id: 'picker-open', label: 'Location picker open' },
  { id: 'searching', label: 'Searching locations' },
  { id: 'search-results', label: 'Search results' },
  { id: 'no-results', label: 'No results' },
  { id: 'location-changed', label: 'Location changed' },
  { id: 'long-address', label: 'Long address' },
  { id: 'permission-denied', label: 'Current location: permission denied' },
  { id: 'location-unavailable', label: 'Location unavailable' },
  { id: 'content-updated', label: 'Homepage with updated discovery content' },
  { id: 'out-of-area', label: 'Search result outside the service area' },
  { id: 'set-on-map', label: 'Set on map: move the pin' },
  { id: 'map-far-away', label: 'Set on map: far from current location' },
  { id: 'address-details', label: 'Address details: name and save' },
];

/** How the homepage app bar is drawn. */
export type AppBarStyle = 'surface' | 'filled' | 'tinted' | 'transparent' | 'blended' | 'contained';

export const APP_BAR_STYLES: readonly { id: AppBarStyle; label: string; description: string }[] = [
  { id: 'surface', label: 'White bar', description: 'White background with a hairline underneath.' },
  { id: 'filled', label: 'With background', description: 'Solid brand blue; text and icons turn white.' },
  { id: 'tinted', label: 'Soft tint', description: 'A pale wash of the brand blue.' },
  { id: 'transparent', label: 'Without background', description: 'No bar: the switch sits on the page.' },
  { id: 'blended', label: 'Blended with homepage', description: 'One blue block with the greeting and search.' },
  { id: 'contained', label: 'Location pill', description: 'The switch in its own rounded container.' },
];

/** Headline wording for the blended header. `{name}` is replaced with the shopper's first name. */
export type HeadlineId = 'need-today-name' | 'looking-for' | 'find-it-near' | 'need-today';

export const HEADLINES: readonly { id: HeadlineId; text: string; tone: string }[] = [
  { id: 'need-today-name', text: 'What do you need today, {name}?', tone: 'Warm, direct' },
  { id: 'looking-for', text: 'Hi {name}, what are you looking for?', tone: 'Friendlier, slower' },
  { id: 'find-it-near', text: 'Find it near you, {name}', tone: 'Benefit-led' },
  { id: 'need-today', text: 'What do you need today?', tone: 'Neutral, no name' },
];

export function getHeadline(id: HeadlineId, name: string): string {
  const headline = HEADLINES.find((entry) => entry.id === id) ?? HEADLINES[0];
  return (headline?.text ?? '').replace('{name}', name);
}

const OUTCOMES: readonly { id: DetectionOutcome; label: string }[] = [
  { id: 'granted', label: 'Found' },
  { id: 'denied', label: 'Denied' },
  { id: 'unavailable', label: 'Unavailable' },
];

export interface LocationPreviewControlProps {
  onSelect: (preview: LocationPreviewId) => void;
  /** What tapping "Use current location" leads to. */
  detectionOutcome: DetectionOutcome;
  onChangeDetectionOutcome: (outcome: DetectionOutcome) => void;
  appBarStyle: AppBarStyle;
  onChangeAppBarStyle: (style: AppBarStyle) => void;
  headline: HeadlineId;
  /** Picking a headline also switches to the blended header, the only one that shows it. */
  onChangeHeadline: (headline: HeadlineId) => void;
  /** Name used when listing the headlines. */
  shopperName: string;
  /** Distance from the bottom edge, to clear the tab bar. */
  bottom: number;
}

/**
 * Development-only switcher for the location states. It is not part of the
 * product UI and renders nothing in a production build.
 */
export function LocationPreviewControl({
  onSelect,
  detectionOutcome,
  onChangeDetectionOutcome,
  appBarStyle,
  onChangeAppBarStyle,
  headline,
  onChangeHeadline,
  shopperName,
  bottom,
}: LocationPreviewControlProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [open, setOpen] = useState(false);

  if (!__DEV__) return null;

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Preview location states"
        testID="location-preview-open"
        style={({ pressed }) => [styles.trigger, { bottom }, pressed && styles.pressed]}
      >
        <Eye size={16} color={colors.textOnAccent} strokeWidth={2} />
        <ChatText variant="labelMedium" color="textOnAccent">
          Preview
        </ChatText>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <Pressable style={styles.scrim} onPress={() => setOpen(false)} accessibilityLabel="Close preview states" />
          <View style={styles.panel}>
            <View style={styles.header}>
              <View style={styles.headerText}>
                <ChatText variant="title">Preview states</ChatText>
                <ChatText variant="bodyXSmall" color="textSecondary">
                  Development only. App bar and location switch.
                </ChatText>
              </View>
              <Pressable
                onPress={() => setOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={12}
              >
                <X size={20} color={colors.textPrimary} strokeWidth={2} />
              </Pressable>
            </View>
            <ScrollView>
              <ChatText variant="labelMedium" color="textSecondary" style={styles.groupTitle}>
                App bar style
              </ChatText>
              {APP_BAR_STYLES.map((style) => {
                const selected = style.id === appBarStyle;
                return (
                  <Pressable
                    key={style.id}
                    onPress={() => {
                      setOpen(false);
                      onChangeAppBarStyle(style.id);
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    testID={`app-bar-style-${style.id}`}
                    style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
                  >
                    <View style={[styles.radio, selected && { borderColor: colors.accentPrimary }]}>
                      {selected ? <View style={[styles.radioDot, { backgroundColor: colors.accentPrimary }]} /> : null}
                    </View>
                    <View style={styles.fill}>
                      <ChatText variant="titleSmall">{style.label}</ChatText>
                      <ChatText variant="bodyXSmall" color="textSecondary">
                        {style.description}
                      </ChatText>
                    </View>
                  </Pressable>
                );
              })}
              <ChatText variant="labelMedium" color="textSecondary" style={styles.groupTitle}>
                Headline copy (blended header)
              </ChatText>
              {HEADLINES.map((entry, index) => {
                const selected = entry.id === headline;
                return (
                  <Pressable
                    key={entry.id}
                    onPress={() => {
                      setOpen(false);
                      onChangeHeadline(entry.id);
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    testID={`headline-${entry.id}`}
                    style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
                  >
                    <View style={[styles.radio, selected && { borderColor: colors.accentPrimary }]}>
                      {selected ? <View style={[styles.radioDot, { backgroundColor: colors.accentPrimary }]} /> : null}
                    </View>
                    <View style={styles.fill}>
                      <ChatText variant="titleSmall">
                        {String.fromCharCode(65 + index)} · {getHeadline(entry.id, shopperName)}
                      </ChatText>
                      <ChatText variant="bodyXSmall" color="textSecondary">
                        {entry.tone}
                      </ChatText>
                    </View>
                  </Pressable>
                );
              })}
              <ChatText variant="labelMedium" color="textSecondary" style={styles.groupTitle}>
                Location states
              </ChatText>
              {LOCATION_PREVIEWS.map((preview, index) => (
                <Pressable
                  key={preview.id}
                  onPress={() => {
                    setOpen(false);
                    onSelect(preview.id);
                  }}
                  accessibilityRole="button"
                  testID={`location-preview-${preview.id}`}
                  style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
                >
                  <ChatText variant="labelMedium" color="textSecondary" style={styles.number}>
                    {index + 1}
                  </ChatText>
                  <ChatText variant="bodySmall" style={styles.fill}>
                    {preview.label}
                  </ChatText>
                </Pressable>
              ))}
              <View style={styles.setting}>
                <ChatText variant="bodyXSmall" color="textSecondary">
                  “Use current location” ends as
                </ChatText>
                <View style={styles.segments} accessibilityRole="radiogroup">
                  {OUTCOMES.map((outcome) => {
                    const selected = outcome.id === detectionOutcome;
                    return (
                      <Pressable
                        key={outcome.id}
                        onPress={() => onChangeDetectionOutcome(outcome.id)}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected }}
                        testID={`location-outcome-${outcome.id}`}
                        style={[styles.segment, selected && styles.segmentSelected]}
                      >
                        <ChatText variant="labelMedium" color={selected ? 'textPrimary' : 'textSecondary'}>
                          {outcome.label}
                        </ChatText>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    trigger: {
      position: 'absolute',
      end: theme.spacing.lg,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      height: 32,
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.textPrimary,
      boxShadow: theme.shadows.lg,
    },
    pressed: { opacity: 0.7 },
    backdrop: { flex: 1, justifyContent: 'center', padding: theme.spacing.xl },
    scrim: { ...StyleSheet.absoluteFill, backgroundColor: theme.colors.scrim },
    panel: {
      maxHeight: '86%',
      borderRadius: theme.radius.xl,
      backgroundColor: theme.colors.surface,
      overflow: 'hidden',
      boxShadow: theme.shadows.lg,
    },
    header: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.lg, padding: theme.spacing.xl },
    headerText: { flex: 1, gap: theme.spacing.xxs },
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      minHeight: theme.layout.touchTarget,
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.md,
    },
    itemPressed: { backgroundColor: theme.colors.surfaceContainer },
    number: { width: 18, textAlign: 'right' },
    groupTitle: { paddingHorizontal: theme.spacing.xl, paddingTop: theme.spacing.md, paddingBottom: theme.spacing.xs },
    radio: {
      width: 18,
      height: 18,
      borderRadius: 9,
      borderWidth: 2,
      borderColor: theme.colors.textSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioDot: { width: 8, height: 8, borderRadius: 4 },
    fill: { flex: 1 },
    setting: { gap: theme.spacing.md, padding: theme.spacing.xl },
    segments: {
      flexDirection: 'row',
      padding: theme.spacing.xxs,
      borderRadius: theme.radius.md + theme.spacing.xxs,
      backgroundColor: theme.colors.surfaceContainer,
    },
    segment: { flex: 1, minHeight: 32, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radius.md },
    segmentSelected: { backgroundColor: theme.colors.surface, boxShadow: theme.shadows.sm },
  });
