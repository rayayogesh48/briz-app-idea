/** A rectangle in window coordinates, as reported by `measureInWindow`. */
export interface AnchorRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PopoverLayoutInput {
  /** The pressed bubble. */
  anchor: AnchorRect;
  window: { width: number; height: number };
  /** Safe-area insets to keep clear of. */
  insets?: { top: number; bottom: number };
  /** Height of the element placed above the bubble (the reaction bar), or 0 when absent. */
  aboveHeight: number;
  /** Height of the element placed below the bubble (the action list). */
  belowHeight: number;
  /** Space between the bubble and the elements around it. */
  gap?: number;
  /** Minimum distance from the screen edges. */
  margin?: number;
}

export interface PopoverLayout {
  /** Where the lifted copy of the bubble is drawn. */
  previewTop: number;
  /** May be shorter than the bubble when a long message doesn't fit; the copy is clipped. */
  previewHeight: number;
  aboveTop: number;
  belowTop: number;
}

const MIN_PREVIEW_HEIGHT = 56;

/**
 * Stacks [above, bubble, below] vertically. The bubble stays where it was
 * pressed when everything fits; otherwise the stack slides just far enough to
 * stay on screen, and a very tall bubble is clipped.
 */
export function computePopoverLayout({
  anchor,
  window,
  insets = { top: 0, bottom: 0 },
  aboveHeight,
  belowHeight,
  gap = 8,
  margin = 12,
}: PopoverLayoutInput): PopoverLayout {
  const aboveSpace = aboveHeight > 0 ? aboveHeight + gap : 0;
  const belowSpace = belowHeight > 0 ? belowHeight + gap : 0;
  const minTop = insets.top + margin + aboveSpace;
  const maxBottom = window.height - insets.bottom - margin - belowSpace;

  const available = Math.max(MIN_PREVIEW_HEIGHT, maxBottom - minTop);
  const previewHeight = Math.min(anchor.height, available);
  const previewTop = Math.min(Math.max(anchor.y, minTop), Math.max(minTop, maxBottom - previewHeight));

  return {
    previewTop,
    previewHeight,
    aboveTop: previewTop - aboveSpace,
    belowTop: previewTop + previewHeight + gap,
  };
}
