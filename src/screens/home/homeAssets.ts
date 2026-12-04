/**
 * Static assets of the Briz home page, exported from the Figma file
 * (Batch Update 1.1, node 8063:7975). File names are the asset hashes Figma
 * assigned; the names here say what each one is.
 */

export const logo = require('../../../assets/home/e143c.svg');
export const heroCircles = require('../../../assets/home/77e9a.svg');
export const arrowRight = require('../../../assets/home/eda84.svg');
export const chevronRight = require('../../../assets/home/05df6.svg');
export const sliderDot = require('../../../assets/home/4bca6.svg');
export const star = require('../../../assets/home/d9ac2.svg');
export const mapPin = require('../../../assets/home/3fb8d.svg');

export const tabHome = require('../../../assets/home/b57c1.svg');
export const tabRequests = require('../../../assets/home/23b98.svg');
export const tabChats = require('../../../assets/home/7908f.svg');
export const tabProfile = require('../../../assets/home/a244e.svg');

export const growIcon = require('../../../assets/home/ceab5.svg');
export const feedbackIcon = require('../../../assets/home/6684b.svg');
export const shareIcon = require('../../../assets/home/5a7b0.svg');

/** Backdrop every product photo sits on in the design. */
export const productBackdrop = require('../../../assets/home/52e71.png');
export const productCreatine = require('../../../assets/home/17ed2.png');
export const productSpeaker = require('../../../assets/home/682f6.png');
export const productBangle = require('../../../assets/home/38e67.png');
export const productChair = require('../../../assets/home/2e588.png');
export const productCoolingPad = require('../../../assets/home/013de.png');

/** One vector layer of a category icon, placed by its inset (top, right, bottom, left) in percent of the 32pt icon. */
export interface IconLayer {
  source: number;
  inset: readonly [number, number, number, number];
}

const FULL = [0, 0, 0, 0] as const;
const layer = (source: number, inset: IconLayer['inset'] = FULL): IconLayer => ({ source, inset });

/** Category icons. Some are a single SVG; others are the stack of layers Figma exports them as. */
export const categoryIcons = {
  agriculture: [
    layer(require('../../../assets/home/6a8b2.svg'), [0.57, -0.01, 32.18, 38.31]),
    layer(require('../../../assets/home/220a6.svg'), [24.37, 53.62, 17.97, 0]),
    layer(require('../../../assets/home/83c9d.svg'), [49.96, 31.19, 12.01, 23.22]),
    layer(require('../../../assets/home/1adcd.svg'), [47.65, 1.6, 29.65, 68.19]),
    layer(require('../../../assets/home/2ff5f.svg'), [52.85, 7.56, 0.57, 45.86]),
  ],
  arts: [
    layer(require('../../../assets/home/34894.svg'), [0, 19.74, 17.94, 19.74]),
    layer(require('../../../assets/home/74caa.svg'), [39.13, 25.21, 44.22, 67.46]),
    layer(require('../../../assets/home/c78ce.svg'), [36.95, 53.31, 33.63, 25.21]),
    layer(require('../../../assets/home/39652.svg'), [37.78, 27.84, 25.14, 26.01]),
    // Metro rejects an SVG whose root width rounds to 0 (this hairline is 0.36pt wide), so the bundled
    // copy declares width 1. The viewBox is unchanged and the layer is stretched to its inset box,
    // so it draws exactly as the original a8d84.svg.
    layer(require('../../../assets/home/a8d84.metro.svg'), [60.46, 67.58, 34.06, 31.31]),
    layer(require('../../../assets/home/55201.svg'), [62.49, 35.98, 27.83, 54.22]),
    layer(require('../../../assets/home/4b9df.svg'), [61.98, 6.35, 11.59, 6.35]),
    layer(require('../../../assets/home/1d1b6.svg'), [61.98, 6.35, 11.59, 6.35]),
    layer(require('../../../assets/home/97262.svg'), [61.98, 6.35, 11.59, 6.35]),
    layer(require('../../../assets/home/696f5.svg'), [61.98, 6.35, 16.47, 75.91]),
    layer(require('../../../assets/home/c28ec.svg'), [61.98, 76.05, 16.52, 6.35]),
    layer(require('../../../assets/home/3283e.svg'), [52.65, 85.94, 0, 0]),
    layer(require('../../../assets/home/f1fb8.svg'), [52.65, 0, 0, 85.94]),
  ],
  bakery: [layer(require('../../../assets/home/772fb.svg'))],
  books: [layer(require('../../../assets/home/17d25.svg'))],
  clothing: [
    layer(require('../../../assets/home/bc2e6.svg'), [18.35, 0, 0, 0]),
    layer(require('../../../assets/home/3cbdd.svg'), [0, 37.72, 72.33, 37.73]),
    layer(require('../../../assets/home/b7b42.svg'), [7.89, 5.01, 12.8, 4.96]),
  ],
  beauty: [
    layer(require('../../../assets/home/2011e.svg'), [14.92, 58.79, 61.41, 12.18]),
    layer(require('../../../assets/home/fed6e.svg'), [35.96, 64.66, 0, 18.18]),
    layer(require('../../../assets/home/40705.svg'), [35.96, 64.67, 52.99, 23.91]),
    layer(require('../../../assets/home/b117c.svg'), [19.29, 12.18, 0, 69.13]),
    layer(require('../../../assets/home/4b46c.svg'), [-0.02, 25.11, 65.72, 35.34]),
    layer(require('../../../assets/home/0460b.svg'), [33.24, 34.65, 0, 44.84]),
  ],
  computers: [layer(require('../../../assets/home/89d5c.svg'))],
  viewAll: [layer(require('../../../assets/home/7f97c.svg'))],
} satisfies Record<string, IconLayer[]>;

export type CategoryIconId = keyof typeof categoryIcons;
