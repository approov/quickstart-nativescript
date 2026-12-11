// The Shapes screen, built with NativeScript's own views: header, protection
// meter, stage, result card and action bar. The styles are in shapes.css.
// The screen keeps no request state of its own: it draws what requests.ts
// holds, so it can be built again at any time.
// The same file is in each demo app.

import {
  AccessibilityLiveRegion,
  AccessibilityRole,
  Application,
  CoreTypes,
  GridLayout,
  isAndroid,
  Label,
  ScrollView,
  StackLayout,
  Utils,
  View,
} from '@nativescript/core';
import type { Animation, EventData, TouchGestureEventData } from '@nativescript/core';
import { Graphic, pathOf } from './outcome';
import type { Outcome, Reply } from './outcome';
import { protectionLabel, protectionOf } from './protection';
import * as requests from './requests';
import type { State } from './requests';
import { copyMarks, graphicLabel, spinnerMarks, STAGE_GRID, stageMarks, tickMarks } from './stage';
import { CARD_FADE_MS, dark, light, SHAPE_ENTER_MS, SPINNER_TURN_MS } from './theme';
import type { Palette } from './theme';
import { toDips, VectorView } from './vector';

export interface ScreenOptions {
  // the language and HTTP client, for example "NativeScript · Http"
  subtitle: string;
  helloUrl: string;
  shapesUrl: string;
  // sends one GET request with the app's headers: see requests.ts
  send: (url: string) => Promise<Reply>;
}

const COPY = {
  title: 'Shapes',
  meter: 'Protection',
  segments: ['API key', 'Approov', 'Signature'],
  hello: 'Say hello',
  shape: 'Get shape',
  hintLabel: 'What to check',
  idleCaption: 'Tap Get shape to call the API',
  loadingCaption: (path: string) => 'Calling ' + path + '…',
  copyLabel: 'Copy request ID',
  copied: 'Request ID copied',
};

const STAGE_MAX = 168;
const STAGE_MIN = 88;
// the stage padding (space-6 above, space-4 below) and the caption gap (space-3)
const STAGE_PADDING = 40;
const CAPTION_GAP = 12;
// the card's top margin (space-4)
const CARD_GAP = 16;
// the column width on tablets
const COLUMN_MAX = 480;

function label(className: string, text = '', wrap = false): Label {
  const view = new Label();
  view.className = className;
  view.text = text;
  view.textWrap = wrap;
  return view;
}

function stack(className: string, horizontal = false): StackLayout {
  const view = new StackLayout();
  view.className = className;
  if (horizontal) {
    view.orientation = 'horizontal';
  }
  return view;
}

function grid(className: string, columns: string, rows = 'auto'): GridLayout {
  const view = new GridLayout();
  view.className = className;
  (view as any).columns = columns;
  (view as any).rows = rows;
  return view;
}

function place(parent: GridLayout, child: View, row: number, column = 0): View {
  GridLayout.setRow(child, row);
  GridLayout.setColumn(child, column);
  parent.addChild(child);
  return child;
}

function show(view: View, visible: boolean) {
  view.visibility = visible ? 'visible' : 'collapse';
}

// Reduce motion: iOS has its own setting, Android turns animations off with
// the animator duration scale
function reduceMotion(): boolean {
  if (isAndroid) {
    const resolver = Utils.android.getApplicationContext().getContentResolver();
    return android.provider.Settings.Global.getFloat(resolver, android.provider.Settings.Global.ANIMATOR_DURATION_SCALE, 1) === 0;
  }
  return UIAccessibilityIsReduceMotionEnabled();
}

function palette(): Palette {
  return Application.systemAppearance() === 'dark' ? dark : light;
}

function copyText(text: string) {
  if (isAndroid) {
    const context = Utils.android.getApplicationContext();
    const clipboard = context.getSystemService(android.content.Context.CLIPBOARD_SERVICE) as android.content.ClipboardManager;
    clipboard.setPrimaryClip(android.content.ClipData.newPlainText('Request ID', text));
  } else {
    UIPasteboard.generalPasteboard.string = text;
  }
}

// Phones are portrait only. iOS sets this in Info.plist; on Android a tablet
// (smallest width 600 or more) may turn.
function portraitOnPhones() {
  if (!isAndroid) {
    return;
  }
  const activity = Application.android.foregroundActivity || Application.android.startActivity;
  if (activity && activity.getResources().getConfiguration().smallestScreenWidthDp < 600) {
    activity.setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
  }
}

interface ButtonParts {
  view: GridLayout;
  spinner: VectorView;
  primary: boolean;
  animation: Animation | null;
}

// A full-width rounded button with room for a spinner before its label.
// While a request is in flight both buttons stay enabled and ignore taps.
function button(text: string, primary: boolean, onTap: () => void): ButtonParts {
  const view = grid('sa-btn ' + (primary ? 'sa-btn-primary' : 'sa-btn-secondary'), '*', '*');
  view.accessible = true;
  view.accessibilityRole = AccessibilityRole.Button;
  view.accessibilityLabel = text;
  const content = stack('sa-btn-content', true);
  content.horizontalAlignment = 'center';
  content.verticalAlignment = 'middle';
  const spinner = new VectorView(16);
  spinner.view.className = 'sa-spinner';
  spinner.view.verticalAlignment = 'middle';
  show(spinner.view, false);
  content.addChild(spinner.view);
  const name = label('sa-btn-label', text);
  name.verticalAlignment = 'middle';
  content.addChild(name);
  place(view, content, 0);
  view.on('tap', onTap);
  // pressed: 0.98 scale and a darker look
  view.on('touch', (args: EventData) => {
    const down = (args as TouchGestureEventData).action === 'down';
    view.scaleX = view.scaleY = down ? 0.98 : 1;
    view.opacity = down ? 0.85 : 1;
  });
  return { view, spinner, primary, animation: null };
}

// Builds the screen. Put the returned view in a page.
export function createShapesScreen(options: ScreenOptions): View {
  const shapesPath = pathOf(options.shapesUrl);

  const root = grid('sa-root', '*', '*');
  // keep the content inside the system bars on Android (edge-to-edge)
  root.androidOverflowEdge = 'none';
  const column = grid('sa-column', '*', 'auto, auto, *, auto');
  place(root, column, 0);

  // Header
  const header = stack('sa-header');
  const title = label('sa-title', COPY.title);
  title.accessibilityRole = AccessibilityRole.Header;
  header.addChild(title);
  header.addChild(label('sa-subtitle', options.subtitle, true));
  place(column, header, 0);

  // Protection meter: one accessibility element
  const meter = stack('sa-prot');
  meter.accessible = true;
  const meterTop = grid('sa-prot-top', '*, auto');
  place(meterTop, label('sa-prot-label', COPY.meter), 0, 0);
  const pathLabel = label('sa-prot-path', 'GET ' + shapesPath);
  place(meterTop, pathLabel, 0, 1);
  meter.addChild(meterTop);
  const track = grid('sa-prot-track', '*, 4, *, 4, *');
  const segments = COPY.segments.map((name, index) => {
    const position = index === 0 ? 'sa-seg-first' : index === 2 ? 'sa-seg-last' : 'sa-seg-middle';
    const segment = grid('sa-seg ' + position, '*', '*');
    const content = stack('sa-seg-content', true);
    content.horizontalAlignment = 'center';
    content.verticalAlignment = 'middle';
    const tick = new VectorView(12);
    tick.view.className = 'sa-seg-tick';
    tick.view.verticalAlignment = 'middle';
    content.addChild(tick.view);
    const text = label('sa-seg-label', name);
    text.verticalAlignment = 'middle';
    content.addChild(text);
    place(segment, content, 0);
    place(track, segment, 0, index * 2);
    return { segment, tick, position };
  });
  meter.addChild(track);
  const note = label('sa-prot-note', '', true);
  meter.addChild(note);
  [meterTop, track, note].forEach((part) => (part.accessibilityHidden = true));
  place(column, meter, 1);

  // Stage and result card share the free space
  const middle = grid('sa-middle', '*', '*, auto');
  const stage = stack('sa-stage');
  stage.verticalAlignment = 'middle';
  const graphic = new VectorView(STAGE_GRID);
  graphic.view.className = 'sa-graphic';
  graphic.view.horizontalAlignment = 'center';
  graphic.view.accessible = true;
  graphic.view.accessibilityRole = AccessibilityRole.Image;
  stage.addChild(graphic.view);
  const caption = label('sa-stage-caption', '', true);
  stage.addChild(caption);
  place(middle, stage, 0);
  const toast = label('sa-toast', COPY.copied);
  toast.verticalAlignment = 'bottom';
  toast.horizontalAlignment = 'center';
  toast.opacity = 0;
  toast.isUserInteractionEnabled = false;
  place(middle, toast, 0);

  const cardScroll = new ScrollView();
  cardScroll.className = 'sa-card-scroll';
  const card = stack('sa-card');
  card.accessibilityLiveRegion = AccessibilityLiveRegion.Polite;
  const meta = stack('sa-card-meta', true);
  const pill = label('sa-pill');
  pill.verticalAlignment = 'middle';
  meta.addChild(pill);
  const code = label('sa-code sa-card-code');
  code.verticalAlignment = 'middle';
  meta.addChild(code);
  card.addChild(meta);
  const cardTitle = label('sa-card-title', '', true);
  card.addChild(cardTitle);
  const cardBody = label('sa-card-body', '', true);
  card.addChild(cardBody);
  const hint = stack('sa-hint');
  hint.addChild(label('sa-hint-label', COPY.hintLabel));
  const hintText = label('sa-hint-text', '', true);
  hint.addChild(hintText);
  card.addChild(hint);
  const foot = grid('sa-card-foot', '*, auto');
  const requestLabel = label('sa-code sa-request', '', true);
  requestLabel.verticalAlignment = 'middle';
  place(foot, requestLabel, 0, 0);
  const copyTarget = grid('sa-copy-target', '*', '*');
  copyTarget.accessible = true;
  copyTarget.accessibilityRole = AccessibilityRole.Button;
  copyTarget.accessibilityLabel = COPY.copyLabel;
  const copyButton = grid('sa-copy', '*', '*');
  copyButton.horizontalAlignment = 'center';
  copyButton.verticalAlignment = 'middle';
  const copyIcon = new VectorView(16);
  copyIcon.view.horizontalAlignment = 'center';
  copyIcon.view.verticalAlignment = 'middle';
  place(copyButton, copyIcon.view, 0);
  place(copyTarget, copyButton, 0);
  place(foot, copyTarget, 0, 1);
  card.addChild(foot);
  cardScroll.content = card;
  place(middle, cardScroll, 1);
  place(column, middle, 2);

  // Action bar
  const actions = grid('sa-actions', '*, 12, *');
  const helloButton = button(COPY.hello, false, () => requests.startRequest('hello', options.helloUrl, options.send));
  const shapeButton = button(COPY.shape, true, () => requests.startRequest('shape', options.shapesUrl, options.send));
  place(actions, helloButton.view, 0, 0);
  place(actions, shapeButton.view, 0, 2);
  place(column, actions, 3);

  // What is drawn now, so that a render only changes what changed
  let drawnGraphic = '';
  let drawnShown = Graphic.IDLE;
  let drawnTheme = '';
  let drawnOutcome: Outcome | null = null;
  let stageSize = STAGE_MAX;
  let toastTimer: any = null;

  const copyRequestId = () => {
    const outcome = requests.getState().outcome;
    if (!outcome || !outcome.requestId) {
      return;
    }
    copyText(outcome.requestId);
    console.log('Shapes request ID ' + outcome.requestId);
    copyTarget.accessibilityAnnouncement(COPY.copied);
    // Android 13 and later show their own message when an app copies
    if (isAndroid && android.os.Build.VERSION.SDK_INT >= 33) {
      return;
    }
    toast.opacity = 1;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast.opacity = 0), 2000);
  };
  copyTarget.on('tap', copyRequestId);

  function drawMeter(state: State, c: Palette) {
    const level = protectionOf(shapesPath, state.installSignature);
    const on = [level.apiKey, level.approov, level.signature];
    segments.forEach((part, index) => {
      part.segment.className = 'sa-seg ' + part.position + (on[index] ? ' sa-seg-on' : ' sa-seg-off');
      show(part.tick.view, on[index]);
      part.tick.draw(tickMarks(c.onActionPrimary), 12);
    });
    show(track, level.sentence !== null);
    show(note, level.sentence !== null);
    note.text = level.sentence || '';
    meter.accessibilityLabel = level.sentence !== null ? protectionLabel(level) : 'GET ' + shapesPath;
  }

  function drawStage(state: State, c: Palette, theme: string) {
    const outcome = state.busy ? null : state.outcome;
    const shown = outcome ? outcome.graphic : Graphic.IDLE;
    let text: string | null = null;
    if (state.busy) {
      text = COPY.loadingCaption(pathOf(state.busy === 'hello' ? options.helloUrl : options.shapesUrl));
    } else if (!outcome) {
      text = COPY.idleCaption;
    }
    show(caption, text !== null);
    caption.text = text || '';
    graphic.view.accessibilityLabel = graphicLabel(shown, outcome ? outcome.title : '');

    const key = shown + '|' + (outcome ? outcome.title : '');
    const changed = key !== drawnGraphic;
    if (changed || theme !== drawnTheme) {
      graphic.draw(stageMarks(shown, c), stageSize);
      drawnShown = shown;
    }
    if (changed) {
      drawnGraphic = key;
      const isShape = [Graphic.CIRCLE, Graphic.SQUARE, Graphic.TRIANGLE, Graphic.RECTANGLE].indexOf(shown) >= 0;
      if (isShape) {
        // the shape enters: scale 0.92 to 1 and fade in, no scale with reduce motion
        const still = reduceMotion();
        graphic.view.opacity = 0;
        graphic.view.scaleX = graphic.view.scaleY = still ? 1 : 0.92;
        graphic.view
          .animate({ opacity: 1, scale: { x: 1, y: 1 }, duration: SHAPE_ENTER_MS, curve: CoreTypes.AnimationCurve.easeOut })
          .catch(() => {});
      } else {
        graphic.view.opacity = 1;
        graphic.view.scaleX = graphic.view.scaleY = 1;
      }
    }
  }

  function drawCard(state: State) {
    const outcome = state.outcome;
    show(cardScroll, outcome !== null);
    if (!outcome || outcome === drawnOutcome) {
      return;
    }
    drawnOutcome = outcome;
    pill.text = outcome.pill;
    pill.className = 'sa-pill sa-pill-' + outcome.tone;
    show(code, outcome.code !== null);
    code.text = outcome.code || '';
    cardTitle.text = outcome.title;
    show(cardBody, outcome.body !== null);
    cardBody.text = outcome.body || '';
    show(hint, outcome.hint !== null);
    hintText.text = outcome.hint || '';
    show(foot, outcome.requestId !== null);
    requestLabel.text = outcome.requestId ? 'Request ' + outcome.requestId.slice(0, 8) : '';
    cardScroll.scrollToVerticalOffset(0, false);
    // the card fades in, and screen readers hear the new result
    card.opacity = 0;
    card.animate({ opacity: 1, duration: CARD_FADE_MS }).catch(() => {});
    if (!isAndroid) {
      card.accessibilityAnnouncement([outcome.pill, outcome.code, outcome.title, outcome.body, outcome.hint].filter((part) => part).join('. '));
    }
  }

  function drawButton(parts: ButtonParts, busy: boolean, c: Palette) {
    const color = parts.primary ? c.onActionPrimary : c.ink;
    if (!busy) {
      if (parts.animation) {
        parts.animation.cancel();
        parts.animation = null;
      }
      show(parts.spinner.view, false);
      return;
    }
    // a turning ring, or a still ring at 0.6 opacity with reduce motion
    const still = reduceMotion();
    parts.spinner.draw(spinnerMarks(color, still), 16);
    parts.spinner.view.opacity = still ? 0.6 : 1;
    show(parts.spinner.view, true);
    if (!still && !parts.animation) {
      parts.spinner.view.rotate = 0;
      parts.animation = parts.spinner.view.createAnimation({
        rotate: 360,
        duration: SPINNER_TURN_MS,
        iterations: Number.POSITIVE_INFINITY,
        curve: CoreTypes.AnimationCurve.linear,
      });
      parts.animation.play().catch(() => {});
    }
  }

  function render(state: State) {
    const c = palette();
    const theme = c === dark ? 'dark' : 'light';
    drawMeter(state, c);
    drawStage(state, c, theme);
    drawCard(state);
    drawButton(helloButton, state.busy === 'hello', c);
    drawButton(shapeButton, state.busy === 'shape', c);
    if (theme !== drawnTheme) {
      copyIcon.draw(copyMarks(c.ink), 16);
      drawnTheme = theme;
    }
    scheduleFit();
  }

  // The stage takes the free space, from 168 down to 88 when the card is
  // tall. When the card needs more room than that leaves, it scrolls.
  let fitPending = false;
  function scheduleFit() {
    if (!fitPending) {
      fitPending = true;
      setTimeout(fit, 0);
    }
  }
  function fit() {
    fitPending = false;
    const rootWidth = root.getActualSize().width;
    if (rootWidth > COLUMN_MAX + 40) {
      column.width = COLUMN_MAX;
      column.horizontalAlignment = 'center';
    } else {
      column.width = 'auto';
      column.horizontalAlignment = 'stretch';
    }
    const space = middle.getActualSize();
    if (space.height <= 0) {
      return;
    }
    const captionHeight = caption.visibility === 'visible' ? toDips(caption.getMeasuredHeight()) + CAPTION_GAP : 0;
    const cardHeight = cardScroll.visibility === 'visible' ? toDips(card.getMeasuredHeight()) + CARD_GAP : 0;
    const cardRoom = Math.max(0, space.height - STAGE_PADDING - captionHeight - STAGE_MIN);
    const cardShown = Math.min(cardHeight, cardRoom);
    const scrollHeight = cardHeight > cardRoom ? Math.max(0, cardRoom - CARD_GAP) : 'auto';
    if (cardScroll.height !== scrollHeight) {
      cardScroll.height = scrollHeight;
    }
    const room = space.height - cardShown - STAGE_PADDING - captionHeight;
    const size = Math.round(Math.max(STAGE_MIN, Math.min(STAGE_MAX, room, space.width - 40)));
    if (size !== stageSize) {
      stageSize = size;
      graphic.draw(stageMarks(drawnShown, palette()), stageSize);
    }
  }

  // Draw on load and after every change; stop when the screen goes away
  let unsubscribe: (() => void) | null = null;
  const onAppearance = () => render(requests.getState());
  root.on('loaded', () => {
    portraitOnPhones();
    drawnGraphic = drawnTheme = '';
    drawnOutcome = null;
    unsubscribe = requests.subscribe(render);
    Application.on(Application.systemAppearanceChangedEvent, onAppearance);
    render(requests.getState());
  });
  root.on('unloaded', () => {
    if (unsubscribe) {
      unsubscribe();
      unsubscribe = null;
    }
    Application.off(Application.systemAppearanceChangedEvent, onAppearance);
    clearTimeout(toastTimer);
  });
  middle.on('layoutChanged', scheduleFit);
  card.on('layoutChanged', scheduleFit);
  return root;
}
