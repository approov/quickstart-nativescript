// The colours of the vector drawings (shapes, state graphics and icons) in the
// light and dark themes, from the Shapes spec tokens. Everything else is
// styled in shapes.css, which has the same values.
// The same file is in each demo app.

export interface Palette {
  ink: string;
  inkMuted: string;
  onActionPrimary: string;
  shapeCircle: string;
  shapeSquare: string;
  shapeTriangle: string;
  shapeRectangle: string;
  stageOutline: string;
  markOk: string;
  markError: string;
  markNetwork: string;
}

export const light: Palette = {
  ink: '#16161a',
  inkMuted: '#55555f',
  onActionPrimary: '#faf9f6',
  shapeCircle: '#ffc01f',
  shapeSquare: '#ef4136',
  shapeTriangle: '#2f6bff',
  shapeRectangle: '#12a873',
  stageOutline: '#b9b5aa',
  markOk: '#0b7a53',
  markError: '#c42b23',
  markNetwork: '#9a5a06',
};

export const dark: Palette = {
  ink: '#f1efe9',
  inkMuted: '#a3a3ad',
  onActionPrimary: '#111114',
  shapeCircle: '#ffc01f',
  shapeSquare: '#ef4136',
  shapeTriangle: '#4d82ff',
  shapeRectangle: '#1dba82',
  stageOutline: '#4a4a52',
  markOk: '#3ccb8f',
  markError: '#ff6b61',
  markNetwork: '#e59a3a',
};

// Motion, in milliseconds
export const SHAPE_ENTER_MS = 180;
export const CARD_FADE_MS = 120;
export const SPINNER_TURN_MS = 800;
