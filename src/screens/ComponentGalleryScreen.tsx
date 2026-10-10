import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View, type ListRenderItem } from 'react-native';

import {
  ChatListItemRenderer,
  ChatText,
  MediaViewer,
  buildChatListItems,
  getMessageImages,
  useChatMessages,
  useThemedStyles,
  type ChatListItem,
  type ChatMessage,
  type ImageAsset,
  type Theme,
} from '..';
import { MAYA, PARTICIPANTS } from '../mocks/fixtures';
import {
  GALLERY_CATEGORIES,
  GALLERY_MESSAGES,
  GALLERY_SPECIMENS,
  isMessageEntry,
  type GalleryCategory,
  type GallerySpecimen,
} from '../mocks/gallery';
import { ChatListShowcase } from './gallery/ChatListShowcase';
import { SharedShowcase } from './gallery/SharedShowcase';
import { CallbackToast, useCallbackToast } from './shared/CallbackToast';
import { DemoMessageMenu } from './shared/DemoMessageMenu';
import { DemoOrderSheets, type OrderSheetTarget } from './shared/DemoOrderSheets';
import { demoReplyCaption } from './shared/replyCaption';
import { useDemoActionHandler, type MenuTarget } from './shared/useDemoActions';

/** Resolves a specimen's entries against live state. Deleted messages simply drop out. */
function resolveSpecimenItems(specimen: GallerySpecimen, byId: ReadonlyMap<string, ChatMessage>): ChatListItem[] {
  if (specimen.grouped) {
    const live = specimen.entries.filter(isMessageEntry).flatMap((entry) => byId.get(entry.id) ?? []);
    return buildChatListItems(live).filter((item) => item.kind === 'message');
  }
  return specimen.entries.flatMap((entry): ChatListItem[] => {
    if (!isMessageEntry(entry)) return [entry];
    const message = byId.get(entry.id);
    return message ? [{ kind: 'message', id: message.id, message, groupPosition: 'single' }] : [];
  });
}

export interface GalleryTarget {
  category: GalleryCategory;
  /** Specimen to scroll to within the category. */
  specimenId?: string;
}

export interface ComponentGalleryScreenProps {
  /** Where the gallery is showing. Change it to jump to a category or a specimen. */
  target: GalleryTarget;
  onChangeTarget: (target: GalleryTarget) => void;
}

/** Interactive explorer: every message type and shared primitive, grouped by category. */
export function ComponentGalleryScreen({ target, onChangeTarget }: ComponentGalleryScreenProps) {
  const styles = useThemedStyles(createStyles);
  const { category, specimenId } = target;
  const [menuTarget, setMenuTarget] = useState<MenuTarget>();
  const [orderSheet, setOrderSheet] = useState<OrderSheetTarget>();
  const [reportId, setReportId] = useState<string>();
  const { messages, dispatch } = useChatMessages(GALLERY_MESSAGES);
  const { message: toast, notify } = useCallbackToast();
  const listRef = useRef<FlatList<GallerySpecimen>>(null);

  const byId = useMemo(() => new Map(messages.map((message) => [message.id, message])), [messages]);

  const [viewer, setViewer] = useState<{ images: ImageAsset[]; index: number }>();
  const byIdRef = useRef(byId);
  useEffect(() => {
    byIdRef.current = byId;
  }, [byId]);
  const openMedia = useCallback(
    (messageId: string, index: number) => {
      const message = byIdRef.current.get(messageId);
      const images = message ? getMessageImages(message) : [];
      if (images.length === 0) return notify('Open the video player');
      setViewer({ images, index });
    },
    [notify, setViewer],
  );

  const onAction = useDemoActionHandler({
    onOpenMedia: openMedia,
    messages,
    dispatch,
    notify,
    onOpenMenu: setMenuTarget,
    onOpenOrderSheet: setOrderSheet,
    onReportMessage: setReportId,
    onReply: (messageId) => notify(`Reply to ${messageId} — try it in the Playground`),
  });

  const selectCategory = (next: GalleryCategory) => {
    onChangeTarget({ category: next });
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  };

  // Arriving with a specimen in the target scrolls it to the top. Rows have no fixed
  // height, so the offset is the sum of the measured specimens above it.
  const specimenHeights = useRef(new Map<string, number>());
  useEffect(() => {
    if (!specimenId || category === 'shared' || category === 'chat-list') return;
    const specimens = GALLERY_SPECIMENS[category];
    const index = specimens.findIndex((specimen) => specimen.id === specimenId);
    if (index <= 0) return;
    // Wait a beat so the rows above have been laid out.
    const timer = setTimeout(() => {
      const offset = specimens
        .slice(0, index)
        .reduce((sum, specimen) => sum + (specimenHeights.current.get(specimen.id) ?? 0), 0);
      listRef.current?.scrollToOffset({ offset, animated: false });
    }, 400);
    return () => clearTimeout(timer);
  }, [category, specimenId]);

  const renderSpecimen = useCallback<ListRenderItem<GallerySpecimen>>(
    ({ item: specimen }) => (
      <View
        style={styles.specimen}
        onLayout={(event) => specimenHeights.current.set(specimen.id, event.nativeEvent.layout.height)}
      >
        {specimen.section ? (
          <View style={styles.section} accessibilityRole="header">
            <ChatText variant="title">{specimen.section.title}</ChatText>
            <ChatText variant="bodySmall" color="textSecondary">
              {specimen.section.description}
            </ChatText>
          </View>
        ) : null}
        <View style={styles.specimenHeader}>
          <ChatText variant="titleSmall">{specimen.title}</ChatText>
          {specimen.description ? (
            <ChatText variant="bodyXSmall" color="textSecondary">
              {specimen.description}
            </ChatText>
          ) : null}
        </View>
        <View style={styles.stage}>
          {resolveSpecimenItems(specimen, byId).map((item) => (
            <ChatListItemRenderer
              key={item.id}
              item={item}
              sender={item.kind === 'message' ? PARTICIPANTS[item.message.senderId] : undefined}
              lifted={item.id === menuTarget?.messageId}
        formatReplyCaption={demoReplyCaption}
              onAction={onAction}
            />
          ))}
        </View>
      </View>
    ),
    [byId, menuTarget, onAction, styles],
  );

  return (
    <View style={styles.screen}>
      <View style={styles.tabs}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContent}
          accessibilityRole="tablist"
        >
          {GALLERY_CATEGORIES.map((entry) => {
            const selected = entry.id === category;
            return (
              <Pressable
                key={entry.id}
                onPress={() => selectCategory(entry.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={entry.label}
                hitSlop={{ top: 6, bottom: 6 }}
                style={({ pressed }) => [styles.tab, selected && styles.tabSelected, pressed && styles.pressed]}
              >
                <ChatText variant="labelMedium" color={selected ? 'textOnAccent' : 'textSecondary'}>
                  {entry.label}
                </ChatText>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {category === 'shared' || category === 'chat-list' ? (
        <ScrollView contentContainerStyle={styles.listContent}>
          {category === 'shared' ? <SharedShowcase notify={notify} /> : null}
          {category === 'chat-list' ? <ChatListShowcase notify={notify} /> : null}
        </ScrollView>
      ) : (
        <FlatList
          ref={listRef}
          data={GALLERY_SPECIMENS[category]}
          keyExtractor={(specimen) => specimen.id}
          renderItem={renderSpecimen}
          contentContainerStyle={styles.listContent}
          initialNumToRender={GALLERY_SPECIMENS[category].length}
          windowSize={21}
        />
      )}

      <DemoMessageMenu
        message={menuTarget ? byId.get(menuTarget.messageId) : undefined}
        anchor={menuTarget?.anchor}
        reportTarget={reportId ? byId.get(reportId) : undefined}
        onChangeReportTarget={(message) => setReportId(message?.id)}
        reportName={MAYA.name}
        dispatch={dispatch}
        notify={notify}
        onClose={() => setMenuTarget(undefined)}
        onReply={(message) => notify(`Reply to ${message.id} — try it in the Playground`)}
      />
      <DemoOrderSheets
        target={orderSheet}
        message={orderSheet ? byId.get(orderSheet.messageId) : undefined}
        onAction={onAction}
        dispatch={dispatch}
        notify={notify}
        onClose={() => setOrderSheet(undefined)}
      />
      <MediaViewer
        visible={viewer !== undefined}
        images={viewer?.images ?? []}
        initialIndex={viewer?.index}
        onClose={() => setViewer(undefined)}
      />
      <CallbackToast message={toast} />
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: theme.colors.surfaceDim },
    tabs: {
      backgroundColor: theme.colors.surface,
      borderBottomWidth: theme.layout.borderWidth,
      borderBottomColor: theme.colors.outline,
    },
    tabsContent: { paddingHorizontal: theme.spacing.xl, paddingVertical: theme.spacing.md, gap: theme.spacing.md },
    tab: {
      minHeight: 32,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.surfaceContainer,
    },
    tabSelected: { backgroundColor: theme.colors.accentPrimary },
    pressed: { opacity: 0.7 },
    listContent: { paddingTop: theme.spacing.xl, paddingBottom: 96 },
    // Padding, not margin, so a specimen's measured height includes the gap below it.
    specimen: { paddingBottom: theme.spacing.xxl },
    section: {
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.xl,
      gap: theme.spacing.xxs,
    },
    specimenHeader: { paddingHorizontal: theme.spacing.xl, paddingBottom: theme.spacing.md, gap: theme.spacing.xxs },
    stage: {
      backgroundColor: theme.colors.background,
      borderTopWidth: theme.layout.borderWidth,
      borderBottomWidth: theme.layout.borderWidth,
      borderColor: theme.colors.outline,
      paddingTop: theme.spacing.xs,
      paddingBottom: theme.spacing.md,
    },
  });
