// The stage graphics from the Shapes SVGs on their 160 x 160 grid: the four
// shapes, and the idle, hello, rejected and offline states. Also the small
// icons: the meter tick (12 grid), the copy icon (16 grid) and the spinner.
// The same file is in each demo app.

import { Graphic } from './outcome';
import type { Mark } from './vector';
import type { Palette } from './theme';

export const STAGE_GRID = 160;

// The accessible label of each graphic
export function graphicLabel(graphic: string, title: string): string {
  switch (graphic) {
    case Graphic.CIRCLE:
    case Graphic.SQUARE:
    case Graphic.TRIANGLE:
    case Graphic.RECTANGLE:
      return title;
    case Graphic.HELLO:
      return 'Connected';
    case Graphic.REJECTED:
      return 'Request rejected';
    case Graphic.OFFLINE:
      return 'No response';
    default:
      return 'No shape yet';
  }
}

const outline = (c: Palette): Mark => ({ rect: [12, 12, 136, 136, 24], stroke: c.stageOutline, width: 4, dash: [12, 10] });

export function stageMarks(graphic: string, c: Palette): Mark[] {
  switch (graphic) {
    case Graphic.CIRCLE:
      return [{ circle: [80, 80, 72], fill: c.shapeCircle }];
    case Graphic.SQUARE:
      return [{ rect: [12, 12, 136, 136, 24], fill: c.shapeSquare }];
    case Graphic.RECTANGLE:
      return [{ rect: [4, 38, 152, 84, 18], fill: c.shapeRectangle }];
    case Graphic.TRIANGLE:
      return [
        {
          path: [['M', 80, 18], ['L', 148, 136], ['L', 12, 136], ['Z']],
          fill: c.shapeTriangle,
          stroke: c.shapeTriangle,
          width: 16,
        },
      ];
    case Graphic.HELLO:
      return [
        { circle: [80, 80, 66], stroke: c.markOk, width: 8 },
        { path: [['M', 52, 82], ['L', 72, 102], ['L', 110, 62]], stroke: c.markOk, width: 10 },
      ];
    case Graphic.REJECTED:
      return [
        outline(c),
        { path: [['M', 58, 58], ['L', 102, 102]], stroke: c.markError, width: 10 },
        { path: [['M', 102, 58], ['L', 58, 102]], stroke: c.markError, width: 10 },
      ];
    case Graphic.OFFLINE:
      return [
        outline(c),
        { path: [['M', 80, 50], ['L', 80, 92]], stroke: c.markNetwork, width: 10 },
        { circle: [80, 112, 6], fill: c.markNetwork },
      ];
    default:
      return [outline(c)];
  }
}

// The tick in a filled meter segment, on a 12 grid
export const tickMarks = (color: string): Mark[] => [
  { path: [['M', 2.5, 6.5], ['L', 5, 9], ['L', 9.5, 3.5]], stroke: color, width: 2.2 },
];

// The copy icon, on a 16 grid
export const copyMarks = (color: string): Mark[] => [
  { rect: [5.5, 5.5, 8, 8, 1.5], stroke: color, width: 1.8 },
  {
    path: [
      ['M', 10.5, 3.5],
      ['L', 10.5, 3],
      ['Q', 10.5, 1.5, 9, 1.5],
      ['L', 3, 1.5],
      ['Q', 1.5, 1.5, 1.5, 3],
      ['L', 1.5, 9],
      ['Q', 1.5, 10.5, 3, 10.5],
      ['L', 3.5, 10.5],
    ],
    stroke: color,
    width: 1.8,
  },
];

// The loading spinner, on a 16 grid: a ring with a gap that turns, or with
// reduce motion on, a still full ring (the screen shows it at 0.6 opacity)
export const spinnerMarks = (color: string, still: boolean): Mark[] =>
  still ? [{ circle: [8, 8, 7], stroke: color, width: 2 }] : [{ arc: [8, 8, 7, 45, 270], stroke: color, width: 2 }];
