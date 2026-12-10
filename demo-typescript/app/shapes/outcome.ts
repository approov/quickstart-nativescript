// What the app shows after one request: the stage graphic and the result card.
// This file has no UI, so the tests in test/ run it in Node as it is.
// The same file is in each demo app.

// Each request gives up after this many seconds
export const TIMEOUT_SECONDS = 15;
export const TIMEOUT_MS = TIMEOUT_SECONDS * 1000;

// The colour of the status pill: 2xx, 4xx and 5xx, or no response
export const Tone = { OK: 'ok', ERROR: 'error', NETWORK: 'network' };

// The graphic on the stage
export const Graphic = {
  IDLE: 'idle',
  HELLO: 'hello',
  CIRCLE: 'circle',
  SQUARE: 'square',
  TRIANGLE: 'triangle',
  RECTANGLE: 'rectangle',
  REJECTED: 'rejected',
  OFFLINE: 'offline',
};

// A response from the API: the status, the body as text and the
// X-Request-ID response header
export interface Reply {
  status: number;
  body: string | null;
  requestIdHeader: string | null;
}

export interface Outcome {
  graphic: string;
  pill: string;
  tone: string;
  title: string;
  code: string | null;
  body: string | null;
  hint: string | null;
  requestId: string | null;
  isShape: boolean;
  installSignature: string | null;
  logStatus: string;
}

const HINT_NO_ERROR = 'Check that the URL is https://shapes.approov.io and nothing between the app and the API blocks the request.';
const HINT_SERVER = 'Try again. If it keeps failing, send the request ID to Approov support.';
const HINT_NO_RESPONSE = 'Check that the device is online and the URL is https://shapes.approov.io. A proxy can also cause this.';
const HINT_APPROOV_NETWORK = 'Check that the device is online, then try again.';
const HINT_PINNING =
  "A proxy such as Charles or mitmproxy is intercepting the traffic, or the API's certificate changed. " +
  'Turn the proxy off and try again.';
const HINT_SETUP =
  "Check the Approov setup steps in this quickstart's README: the config string, and that the SDK starts " + 'before the first request.';

// The path of a URL without a trailing slash, for example "/v3/shapes"
export function pathOf(url: string): string {
  const path = String(url)
    .replace(/^[a-z][a-z0-9+.-]*:\/\/[^/?#]*/i, '')
    .split(/[?#]/)[0]
    .replace(/\/+$/, '');
  return path === '' ? '/' : path;
}

// A body that is not a JSON object counts as having no error object
function parseObject(body: string | null): any {
  if (typeof body !== 'string' || body.trim() === '') {
    return null;
  }
  try {
    const json = JSON.parse(body);
    return json !== null && typeof json === 'object' && !Array.isArray(json) ? json : null;
  } catch (e) {
    return null;
  }
}

// A non-empty string field of a JSON object, or null
function text(object: any, name: string): string | null {
  const value = object ? object[name] : null;
  return typeof value === 'string' && value !== '' ? value : null;
}

function capitalise(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

const SHAPES: { [name: string]: string } = {
  circle: Graphic.CIRCLE,
  square: Graphic.SQUARE,
  triangle: Graphic.TRIANGLE,
  rectangle: Graphic.RECTANGLE,
};

function outcome(fields: Partial<Outcome>): Outcome {
  return Object.assign(
    {
      graphic: Graphic.IDLE,
      pill: '',
      tone: Tone.OK,
      title: '',
      code: null,
      body: null,
      hint: null,
      requestId: null,
      isShape: false,
      installSignature: null,
      logStatus: '-',
    },
    fields,
  );
}

// Turns a response from the Shapes API into an outcome. The body is read
// whatever the status: shape, status and message_signature on success, and
// the error object on a rejection. The request ID comes from
// error.request_id, or else from the X-Request-ID response header.
export function fromReply(hello: boolean, reply: Reply): Outcome {
  const status = reply.status;
  const json = parseObject(reply.body);
  const error = json && json.error !== null && typeof json.error === 'object' ? json.error : null;
  const header = typeof reply.requestIdHeader === 'string' ? reply.requestIdHeader.trim() : '';
  const requestId = text(error, 'request_id') || (header !== '' ? header : null);
  const pill = String(status);
  const make = (fields: Partial<Outcome>) => outcome(Object.assign({ pill, requestId, logStatus: pill }, fields));

  if (status >= 200 && status <= 299) {
    if (hello) {
      return make({
        graphic: Graphic.HELLO,
        title: 'Connected',
        body: 'The app reached shapes.approov.io.',
      });
    }
    const shape = text(json, 'shape');
    const signature = json ? json.message_signature : null;
    const installSignature = signature && typeof signature === 'object' ? text(signature, 'install') : null;
    const graphic = shape ? SHAPES[shape.toLowerCase()] : null;
    if (shape && graphic) {
      return make({
        graphic,
        title: shape,
        body: text(json, 'status'),
        isShape: true,
        installSignature,
      });
    }
    return make({
      graphic: Graphic.IDLE,
      title: shape || 'Unknown shape',
      body: shape ? 'Unknown shape' : null,
      isShape: true,
      installSignature,
    });
  }

  if (status >= 500) {
    return make({
      graphic: Graphic.REJECTED,
      tone: Tone.ERROR,
      title: 'The server failed',
      code: text(error, 'code'),
      hint: HINT_SERVER,
    });
  }

  if (error) {
    const reason = text(error, 'reason');
    return make({
      graphic: Graphic.REJECTED,
      tone: Tone.ERROR,
      title: reason ? capitalise(reason) : 'Request rejected',
      code: text(error, 'code'),
      hint: text(error, 'hint'),
    });
  }
  return make({
    graphic: Graphic.REJECTED,
    tone: Tone.ERROR,
    title: text(json, 'status') || 'Request rejected',
    hint: HINT_NO_ERROR,
  });
}

// A request that got no response, with the platform's error message
function noResponse(message: string): Outcome {
  return outcome({
    graphic: Graphic.OFFLINE,
    pill: 'No response',
    tone: Tone.NETWORK,
    title: "Couldn't reach the server",
    body: message,
    hint: HINT_NO_RESPONSE,
    logStatus: 'no-response',
  });
}

// A request that Approov stopped before it was sent
function notSent(fields: Partial<Outcome>): Outcome {
  return outcome(
    Object.assign({ graphic: Graphic.REJECTED, tone: Tone.ERROR }, fields, { pill: 'Not sent', logStatus: 'not-sent' }),
  );
}

// The ARC and rejection reasons from a rejection message. The Approov plugin
// says "... REJECTED: <ARC> <reasons>" on Android and "... rejection <ARC>
// <reasons>" on iOS. The reasons are only there when they are turned on for
// the account.
function rejectionDetails(message: string): { arc: string | null; reasons: string | null } {
  const match = /(?:REJECTED:|rejection)\s+(\S+)\s*(.*)$/.exec(message);
  if (!match) {
    return { arc: null, reasons: null };
  }
  let reasons: string | null = match[2].trim();
  if (reasons === '' || reasons === 'null' || reasons === '(null)') {
    reasons = null;
  }
  return { arc: match[1], reasons };
}

// The Approov plugin's own failures. On Android its messages start with
// "Approov" after the Java exception name. On iOS a failed token fetch gives
// just the fetch status, for example "NO_NETWORK", and a failed header
// substitution starts with "Approov header substitution" or "Header
// substitution".
const APPROOV_ANDROID = /(^|: )Approov /;
const APPROOV_IOS_STATUS = /^[A-Z][A-Z_]+[A-Z]$/;
const APPROOV_IOS_SUBSTITUTION = /^(Approov header substitution|Header substitution)/;
const APPROOV_NETWORK = /NO_NETWORK|POOR_NETWORK|MITM_DETECTED|network error/i;

// Pinning failures. On Android the Approov plugin's hostname check fails with
// SSLPeerUnverifiedException. On iOS it cancels the TLS challenge, and the
// request fails with "cancelled": the app never cancels a request itself.
const PINNING = /SSLPeerUnverifiedException|^cancelled$/;

// Turns a failed request into an outcome. message is the error message the
// HTTP client gave.
export function fromError(message: string | null): Outcome {
  const said = typeof message === 'string' && message.trim() !== '' ? message.trim() : 'The request failed.';
  if (APPROOV_ANDROID.test(said) || APPROOV_IOS_STATUS.test(said) || APPROOV_IOS_SUBSTITUTION.test(said)) {
    if (/REJECTED|rejection/.test(said)) {
      const details = rejectionDetails(said);
      let hint = 'ARC: ' + (details.arc || 'none') + '. ';
      if (details.reasons) {
        hint += 'Rejection reasons: ' + details.reasons + '. ';
      }
      hint += 'Send the ARC to Approov support to find out why.';
      return notSent({
        title: "The device failed Approov's checks",
        body: said,
        hint,
      });
    }
    if (APPROOV_NETWORK.test(said)) {
      return notSent({
        graphic: Graphic.OFFLINE,
        tone: Tone.NETWORK,
        title: "Approov couldn't reach its service",
        body: said,
        hint: HINT_APPROOV_NETWORK,
      });
    }
    return notSent({
      title: "Approov isn't set up correctly",
      body: said,
      hint: HINT_SETUP,
    });
  }
  if (PINNING.test(said)) {
    return notSent({
      title: "The connection failed Approov's pinning check",
      body: said,
      hint: HINT_PINNING,
    });
  }
  return noResponse(said);
}

// A request that got no response within TIMEOUT_SECONDS
export function fromTimeout(): Outcome {
  return noResponse('The request timed out after ' + TIMEOUT_SECONDS + ' seconds.');
}

// The message of anything a failed request can throw
export function messageOf(error: any): string | null {
  if (error && typeof error.message === 'string') {
    return error.message;
  }
  return error === null || error === undefined ? null : String(error);
}

// A response header by name, whatever its case. Some clients give a list.
export function headerOf(headers: any, name: string): string | null {
  if (!headers || typeof headers !== 'object') {
    return null;
  }
  if (typeof headers.get === 'function') {
    const value = headers.get(name);
    return typeof value === 'string' ? value : null;
  }
  const wanted = name.toLowerCase();
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === wanted) {
      const value = headers[key];
      if (Array.isArray(value)) {
        return value.length > 0 ? String(value[0]) : null;
      }
      return value === null || value === undefined ? null : String(value);
    }
  }
  return null;
}

// The log line developers paste into support tickets, for example
// "Shapes GET /v3/shapes 400 token_missing 6e91b433-a320-444d-99fb-31a61410ed39"
export function logLine(path: string, result: Outcome): string {
  return 'Shapes GET ' + path + ' ' + result.logStatus + ' ' + (result.code || '-') + ' ' + (result.requestId || '-');
}
