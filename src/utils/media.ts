export interface Size {
  width: number;
  height: number;
}

export interface FitOptions {
  maxWidth: number;
  maxHeight?: number;
  minWidth?: number;
  minHeight?: number;
}

/**
 * Scales intrinsic media dimensions into a bubble: preserves aspect ratio where
 * possible, then clamps so extreme panoramas or tall screenshots stay usable.
 */
export function fitMediaSize(intrinsic: Size, options: FitOptions): Size {
  const { maxWidth, maxHeight = 320, minWidth = 140, minHeight = 100 } = options;
  const ratio = intrinsic.width > 0 && intrinsic.height > 0 ? intrinsic.width / intrinsic.height : 1;

  let width = maxWidth;
  let height = width / ratio;
  if (height > maxHeight) {
    height = maxHeight;
    width = height * ratio;
  }

  return {
    width: Math.round(Math.min(maxWidth, Math.max(minWidth, width))),
    height: Math.round(Math.max(minHeight, height)),
  };
}

/** Resamples `values` to exactly `count` entries by averaging buckets. */
export function resample(values: readonly number[], count: number): number[] {
  if (values.length === 0 || count <= 0) return [];
  return Array.from({ length: count }, (_, index) => {
    const start = Math.floor((index * values.length) / count);
    const end = Math.max(start + 1, Math.floor(((index + 1) * values.length) / count));
    const bucket = values.slice(start, end);
    return bucket.reduce((sum, value) => sum + value, 0) / bucket.length;
  });
}
