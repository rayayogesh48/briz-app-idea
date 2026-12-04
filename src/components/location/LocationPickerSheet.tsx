import {
  Building2,
  Check,
  ChevronRight,
  Clock,
  EllipsisVertical,
  LocateFixed,
  MapPin,
  MapPinOff,
  MapPinned,
  Pencil,
  Plus,
  Search,
  SearchX,
  Trash2,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useSelectedLocation } from '../../location/LocationProvider';
import {
  DETECTED_LOCATION,
  NEARBY_LOCATIONS,
  getLocationLabel,
  searchLocations,
  type AppLocation,
} from '../../mocks/locations';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import { triggerHaptic } from '../../utils/haptics';
import { ChatText } from '../chat/primitives/ChatText';
import { MessageActionButton } from '../chat/primitives/MessageActionButton';
import { ActionSheet, type ActionSheetItem } from '../chat/shared/ActionSheet';
import { AddressDetailsStep, getAddressIcon } from './AddressDetailsStep';
import { BrandButtons } from './BrandButtons';
import { LocationMapStep } from './LocationMapStep';

/** How simulated detection ends. */
export type DetectionOutcome = 'granted' | 'denied' | 'unavailable';
/** Where the "current location" flow is. `idle` shows the normal picker. */
export type DetectionState = 'idle' | 'detecting' | 'denied' | 'unavailable';

/** Opens the sheet in a particular state, for previews. */
export interface LocationPickerPreset {
  query?: string;
  focusSearch?: boolean;
  /** Keeps the "searching" state on screen instead of showing results. */
  holdSearching?: boolean;
  /** `detecting` stays on screen instead of resolving. */
  detection?: DetectionState;
  /** Opens straight on a later step of the flow. */
  step?: 'map' | 'details';
  /** With `step: 'map'`, starts with the pin far from the user. */
  farAway?: boolean;
}

export interface LocationPickerSheetProps {
  visible: boolean;
  onClose: () => void;
  /** What "Use current location" resolves to. Simulated; no permission is requested. */
  detectionOutcome?: DetectionOutcome;
  preset?: LocationPickerPreset;
  topInset?: number;
  bottomInset?: number;
}

type Step = 'pick' | 'map' | 'details';
type SavedAction = 'edit' | 'delete';

const SAVED_ACTIONS: readonly ActionSheetItem<SavedAction>[] = [
  { id: 'edit', label: 'Edit details', icon: Pencil },
  { id: 'delete', label: 'Delete address', icon: Trash2, destructive: true },
];

const NOTICE_MS = 3200;
const DETECTION_MS = 1400;
/** Brief pause before results, standing in for a lookup. */
const SEARCH_MS = 300;

interface RowProps {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  /** Third line with a building icon: the floor or unit of a saved address. */
  detail?: string;
  /** Shown small under the icon, e.g. "342 m". */
  distance?: string;
  selected?: boolean;
  accent?: boolean;
  /** Shows a chevron: the row leads to another step rather than choosing a place. */
  leadsOn?: boolean;
  /** Opens a menu for the row. */
  onPressMenu?: () => void;
  onPress: () => void;
  testID?: string;
}

function Row({
  icon: Icon,
  title,
  subtitle,
  detail,
  distance,
  selected = false,
  accent = false,
  leadsOn = false,
  onPressMenu,
  onPress,
  testID,
}: RowProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  // The menu button sits beside the row's own button, not inside it, so neither is nested in the other.
  return (
    <View style={styles.rowFrame}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={`${title}${subtitle ? `, ${subtitle}` : ''}${distance ? `, ${distance} away` : ''}${selected ? ', selected' : ''}`}
        testID={testID}
        style={({ pressed }) => [styles.row, styles.fill, pressed && styles.rowPressed]}
      >
        <View style={styles.rowLead}>
          <View style={[styles.rowIcon, accent && { backgroundColor: colors.accentPrimaryContainer }]}>
            <Icon size={20} color={accent || selected ? colors.accentPrimary : colors.textSecondary} strokeWidth={2} />
          </View>
          {distance ? (
            <ChatText variant="caption" color="textSecondary" numberOfLines={1} allowFontScaling={false}>
              {distance}
            </ChatText>
          ) : null}
        </View>
        <View style={styles.rowText}>
          <ChatText variant="titleSmall" numberOfLines={1} color={accent ? 'accentPrimary' : 'textPrimary'}>
            {title}
          </ChatText>
          {subtitle ? (
            <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={1}>
              {subtitle}
            </ChatText>
          ) : null}
          {detail ? (
            <View style={styles.rowDetail}>
              <Building2 size={12} color={colors.textSecondary} strokeWidth={2} />
              <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={1} style={styles.fill}>
                {detail}
              </ChatText>
            </View>
          ) : null}
        </View>
        {/* A check as well as colour, so selection doesn't rely on colour alone. */}
        {selected ? <Check size={20} color={colors.accentPrimary} strokeWidth={2.5} /> : null}
        {leadsOn ? <ChevronRight size={20} color={colors.textSecondary} strokeWidth={2} /> : null}
      </Pressable>
      {onPressMenu ? (
        <Pressable
          onPress={onPressMenu}
          accessibilityRole="button"
          accessibilityLabel={`More options for ${title}`}
          testID={testID ? `${testID}-menu` : undefined}
          style={({ pressed }) => [styles.rowMenu, pressed && styles.rowPressed]}
        >
          <EllipsisVertical size={20} color={colors.textSecondary} strokeWidth={2} />
        </Pressable>
      ) : null}
    </View>
  );
}

interface NoticeProps {
  icon: LucideIcon;
  title: string;
  description: string;
  testID: string;
  children?: React.ReactNode;
}

function Notice({ icon: Icon, title, description, testID, children }: NoticeProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <Animated.View entering={FadeIn.duration(180)} style={styles.notice} testID={testID}>
      <View style={styles.noticeIcon}>
        <Icon size={24} color={colors.textSecondary} strokeWidth={1.75} />
      </View>
      <ChatText variant="title" style={styles.centered}>
        {title}
      </ChatText>
      <ChatText variant="bodySmall" color="textSecondary" style={styles.centered}>
        {description}
      </ChatText>
      {children ? (
        <BrandButtons>
          <View style={styles.noticeActions}>{children}</View>
        </BrandButtons>
      ) : null}
    </Animated.View>
  );
}

/**
 * The location flow. It opens as a bottom sheet: search, set on map, use
 * current location, saved addresses, nearby and recent places. Picking a row
 * updates the shared location and closes the sheet, with no confirm step.
 * "Set on map" and "Add new address" continue full-screen to a pin step and
 * then to address details. Detection and the map are simulated end to end.
 */
export function LocationPickerSheet({
  visible,
  onClose,
  detectionOutcome = 'granted',
  preset,
  topInset = 0,
  bottomInset = 0,
}: LocationPickerSheetProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { selected, recents, savedAddresses, selectLocation, saveAddress, deleteAddress } = useSelectedLocation();
  const [step, setStep] = useState<Step>(preset?.step ?? 'pick');
  /** The address on the details step, and whether it is an existing one being edited. */
  const [draft, setDraft] = useState<{ address: AppLocation; editing: boolean } | undefined>(
    preset?.step === 'details'
      ? {
          address: { ...DETECTED_LOCATION, id: 'preview-draft' },
          editing: false,
        }
      : undefined,
  );
  const [menuFor, setMenuFor] = useState<AppLocation>();
  const [notice, setNotice] = useState<string>();
  const noticeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [query, setQuery] = useState(preset?.query ?? '');
  const [detection, setDetection] = useState<DetectionState>(preset?.detection ?? 'idle');
  const [searching, setSearching] = useState(preset?.holdSearching === true);
  const inputRef = useRef<TextInput>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearTimeout(searchTimer.current);
      clearTimeout(noticeTimer.current);
    },
    [],
  );

  const changeQuery = (text: string) => {
    setQuery(text);
    // Typing is a manual choice, so it leaves any detection notice.
    if (detection !== 'idle') setDetection('idle');
    clearTimeout(searchTimer.current);
    if (!text.trim()) return setSearching(false);
    setSearching(true);
    searchTimer.current = setTimeout(() => setSearching(false), SEARCH_MS);
  };

  // Focus after the sheet has slid in; focusing earlier is dropped on some platforms.
  useEffect(() => {
    if (!visible || !preset?.focusSearch) return;
    const focus = setTimeout(() => inputRef.current?.focus(), 350);
    return () => clearTimeout(focus);
  }, [preset?.focusSearch, visible]);

  const close = useCallback(() => {
    clearTimeout(timer.current);
    clearTimeout(searchTimer.current);
    setQuery('');
    setSearching(false);
    setDetection('idle');
    setStep('pick');
    setDraft(undefined);
    setNotice(undefined);
    onClose();
  }, [onClose]);

  const choose = (location: AppLocation) => {
    if (location.serviceable === false) {
      // Found, but out of area: say so and keep the picker open for another choice.
      setNotice('Briz isn’t available here yet. Please choose a different location.');
      clearTimeout(noticeTimer.current);
      noticeTimer.current = setTimeout(() => setNotice(undefined), NOTICE_MS);
      return;
    }
    triggerHaptic('selection');
    selectLocation(location);
    close();
  };

  const detect = () => {
    setDetection('detecting');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (detectionOutcome !== 'granted') return setDetection(detectionOutcome);
      selectLocation(DETECTED_LOCATION);
      close();
    }, DETECTION_MS);
  };

  const searchManually = () => {
    setDetection('idle');
    inputRef.current?.focus();
  };

  const trimmed = query.trim();
  const results = searchLocations(query);

  const renderBody = () => {
    if (detection === 'denied') {
      return (
        <Notice
          icon={MapPinOff}
          title="Location access is off"
          description="Choose an area manually to find nearby products and stores."
          testID="location-denied"
        >
          <MessageActionButton label="Choose location" variant="primary" onPress={searchManually} />
        </Notice>
      );
    }
    if (detection === 'unavailable') {
      return (
        <Notice
          icon={MapPinOff}
          title="Couldn’t detect your location"
          description="Try again or search for your area instead."
          testID="location-unavailable"
        >
          <MessageActionButton label="Try again" variant="primary" onPress={detect} />
          <MessageActionButton label="Search location" variant="secondary" onPress={searchManually} />
        </Notice>
      );
    }
    if (trimmed && searching) {
      return (
        <View style={styles.row} accessibilityRole="progressbar" testID="location-searching">
          <View style={styles.rowIcon}>
            <ActivityIndicator size="small" color={colors.textSecondary} />
          </View>
          <ChatText variant="bodySmall" color="textSecondary" accessibilityLiveRegion="polite">
            Searching locations...
          </ChatText>
        </View>
      );
    }
    if (trimmed) {
      if (results.length === 0) {
        return (
          <Notice
            icon={SearchX}
            title="No locations found"
            description="Try another area, city, or address."
            testID="location-no-results"
          />
        );
      }
      return (
        <Animated.View entering={FadeIn.duration(160)}>
          {results.map((location) => (
            <Row
              key={location.id}
              icon={MapPin}
              title={getLocationLabel(location)}
              subtitle={location.address}
              distance={location.distance}
              selected={location.id === selected.id}
              onPress={() => choose(location)}
              testID={`location-result-${location.id}`}
            />
          ))}
        </Animated.View>
      );
    }
    const savedIds = new Set(savedAddresses.map((address) => address.id));
    const otherRecents = recents.filter((location) => !savedIds.has(location.id));
    const nearby = NEARBY_LOCATIONS.filter((location) => !savedIds.has(location.id));

    return (
      <>
        <Row
          icon={MapPinned}
          title="Set on map"
          subtitle="Drop a pin on your exact spot."
          leadsOn
          onPress={() => setStep('map')}
          testID="location-set-on-map"
        />
        {detection === 'detecting' ? (
          <View style={styles.row} accessibilityRole="progressbar" testID="location-detecting">
            <View style={[styles.rowIcon, { backgroundColor: colors.accentPrimaryContainer }]}>
              <ActivityIndicator size="small" color={colors.accentPrimary} />
            </View>
            <ChatText variant="titleSmall" color="accentPrimary" accessibilityLiveRegion="polite">
              Finding your location...
            </ChatText>
          </View>
        ) : (
          <Row
            icon={LocateFixed}
            title="Use current location"
            subtitle="Find what’s nearby."
            accent
            onPress={detect}
            testID="location-use-current"
          />
        )}

        <ChatText variant="labelMedium" color="textSecondary" style={styles.heading} accessibilityRole="header">
          Saved addresses
        </ChatText>
        {savedAddresses.map((address) => (
          <Row
            key={address.id}
            icon={getAddressIcon(address.kind)}
            title={getLocationLabel(address)}
            subtitle={address.address}
            detail={address.unit ?? 'Add floor / unit no.'}
            selected={address.id === selected.id}
            onPress={() => choose(address)}
            onPressMenu={() => setMenuFor(address)}
            testID={`location-saved-${address.id}`}
          />
        ))}
        <Row
          icon={Plus}
          title="Add new address"
          accent
          leadsOn
          onPress={() => setStep('map')}
          testID="location-add-address"
        />

        {nearby.length > 0 ? (
          <>
            <ChatText variant="labelMedium" color="textSecondary" style={styles.heading} accessibilityRole="header">
              Nearby locations
            </ChatText>
            {nearby.map((location) => (
              <Row
                key={location.id}
                icon={MapPin}
                title={getLocationLabel(location)}
                subtitle={location.address}
                distance={location.distance}
                selected={location.id === selected.id}
                onPress={() => choose(location)}
                testID={`location-nearby-${location.id}`}
              />
            ))}
          </>
        ) : null}

        {otherRecents.length > 0 ? (
          <>
            <ChatText variant="labelMedium" color="textSecondary" style={styles.heading} accessibilityRole="header">
              Recent locations
            </ChatText>
            {otherRecents.map((location) => (
              <Row
                key={location.id}
                icon={Clock}
                title={getLocationLabel(location)}
                subtitle={location.address}
                distance={location.distance}
                selected={location.id === selected.id}
                onPress={() => choose(location)}
                testID={`location-recent-${location.id}`}
              />
            ))}
          </>
        ) : null}
      </>
    );
  };

  if (step === 'map') {
    return (
      <Modal visible={visible} animationType="slide" onRequestClose={() => setStep('pick')} statusBarTranslucent>
        <LocationMapStep
          startFarAway={preset?.farAway}
          topInset={topInset}
          bottomInset={bottomInset}
          onBack={() => setStep('pick')}
          onChangeAddress={() => {
            setStep('pick');
            setTimeout(() => inputRef.current?.focus(), 350);
          }}
          onSave={(spot) => {
            setDraft({
              address: {
                ...spot,
                id: `saved-${Date.now()}`,
                farAwayKm: undefined,
              },
              editing: false,
            });
            setStep('details');
          }}
          onUseOnce={choose}
        />
      </Modal>
    );
  }

  if (step === 'details' && draft) {
    return (
      <Modal
        visible={visible}
        animationType="slide"
        onRequestClose={() => setStep(draft.editing ? 'pick' : 'map')}
        statusBarTranslucent
      >
        <AddressDetailsStep
          address={draft.address}
          topInset={topInset}
          bottomInset={bottomInset}
          onBack={() => setStep(draft.editing ? 'pick' : 'map')}
          onSave={(address) => {
            saveAddress(address);
            // Editing only updates the saved entry; a new address is also what the user now shops from.
            if (draft.editing) return setStep('pick');
            selectLocation(address);
            close();
          }}
        />
      </Modal>
    );
  }

  return (
    <>
      <Modal visible={visible} transparent animationType="slide" onRequestClose={close} statusBarTranslucent>
        <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Pressable style={styles.scrim} onPress={close} accessibilityLabel="Close location picker" />
          <View style={styles.sheet} accessibilityViewIsModal testID="location-picker">
            <View style={styles.handle} />
            <View style={styles.header}>
              <View style={styles.headerText}>
                <ChatText variant="titleLarge" accessibilityRole="header">
                  Choose your location
                </ChatText>
                <ChatText variant="bodySmall" color="textSecondary">
                  Find products and stores near the area you choose.
                </ChatText>
              </View>
              <Pressable
                onPress={close}
                accessibilityRole="button"
                accessibilityLabel="Close location picker"
                testID="location-picker-close"
                style={({ pressed }) => [styles.close, pressed && styles.rowPressed]}
              >
                <X size={20} color={colors.textPrimary} strokeWidth={2} />
              </Pressable>
            </View>

            <View style={styles.search}>
              <Search size={18} color={colors.textSecondary} strokeWidth={2} />
              <TextInput
                ref={inputRef}
                value={query}
                onChangeText={changeQuery}
                placeholder="Search area, city, or address"
                placeholderTextColor={colors.textSecondary}
                accessibilityLabel="Search area, city, or address"
                autoCorrect={false}
                returnKeyType="search"
                testID="location-search"
                style={styles.searchInput}
              />
              {query ? (
                <Pressable
                  onPress={() => changeQuery('')}
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                  hitSlop={12}
                  testID="location-search-clear"
                >
                  <X size={18} color={colors.textSecondary} strokeWidth={2} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView
              style={styles.scroll}
              contentContainerStyle={{
                paddingBottom: styles.content.paddingBottom + bottomInset,
              }}
              keyboardShouldPersistTaps="handled"
            >
              {renderBody()}
            </ScrollView>

            {notice ? (
              <Animated.View
                entering={FadeIn.duration(160)}
                style={[styles.toast, { bottom: toastBottom(bottomInset) }]}
                accessibilityRole="alert"
                testID="location-notice"
              >
                <ChatText variant="bodySmall" color="textOnAccent" style={styles.centered}>
                  {notice}
                </ChatText>
              </Animated.View>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <ActionSheet
        visible={menuFor !== undefined}
        title={menuFor ? getLocationLabel(menuFor) : undefined}
        items={SAVED_ACTIONS}
        bottomInset={bottomInset}
        onSelect={(action) => {
          const address = menuFor;
          setMenuFor(undefined);
          if (!address) return;
          if (action === 'delete') return deleteAddress(address.id);
          setDraft({ address, editing: true });
          setStep('details');
        }}
        onClose={() => setMenuFor(undefined)}
      />
    </>
  );
}

const toastBottom = (bottomInset: number) => 16 + bottomInset;

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    backdrop: { flex: 1, justifyContent: 'flex-end' },
    scrim: { ...StyleSheet.absoluteFill, backgroundColor: theme.colors.scrim },
    sheet: {
      maxHeight: '88%',
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: theme.radius.xl,
      borderTopRightRadius: theme.radius.xl,
      boxShadow: theme.shadows.lg,
    },
    handle: {
      alignSelf: 'center',
      width: 36,
      height: 4,
      marginTop: theme.spacing.md,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.outline,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.lg,
      paddingStart: theme.spacing.xl,
      paddingEnd: theme.spacing.xs,
      paddingTop: theme.spacing.lg,
    },
    headerText: { flex: 1, gap: theme.spacing.xxs },
    close: {
      width: theme.layout.touchTarget,
      height: theme.layout.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.pill,
    },
    search: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: theme.layout.touchTarget,
      marginHorizontal: theme.spacing.xl,
      marginTop: theme.spacing.lg,
      marginBottom: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surfaceContainer,
    },
    searchInput: {
      flex: 1,
      minHeight: theme.layout.touchTarget,
      color: theme.colors.textPrimary,
      ...theme.typography.bodySmall,
    },
    scroll: { flexGrow: 0 },
    content: { paddingBottom: theme.spacing.xl },
    heading: {
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.lg,
      paddingBottom: theme.spacing.xs,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      minHeight: 56,
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.md,
    },
    rowPressed: { backgroundColor: theme.colors.surfaceContainer },
    rowIcon: {
      width: 40,
      height: 40,
      borderRadius: theme.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surfaceContainer,
    },
    rowText: { flex: 1, gap: theme.spacing.xxs },
    // Icon with the distance beneath it, at a fixed width so titles line up.
    rowLead: { width: 44, alignItems: 'center', gap: theme.spacing.xxs },
    rowDetail: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    rowFrame: { flexDirection: 'row', alignItems: 'stretch' },
    rowMenu: {
      width: theme.layout.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
    },
    fill: { flex: 1 },
    toast: {
      position: 'absolute',
      start: theme.spacing.xl,
      end: theme.spacing.xl,
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.lg,
      borderRadius: theme.radius.xl,
      backgroundColor: theme.colors.textPrimary,
      boxShadow: theme.shadows.lg,
    },
    notice: {
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.xxl,
      paddingVertical: theme.spacing.xxl,
    },
    noticeIcon: {
      width: 56,
      height: 56,
      borderRadius: theme.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surfaceContainer,
    },
    noticeActions: {
      alignSelf: 'stretch',
      gap: theme.spacing.md,
      paddingTop: theme.spacing.md,
    },
    centered: { textAlign: 'center' },
  });
