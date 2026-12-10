// Tests for shapes/outcome.ts in each demo app. Run from the repo root with:
// node --import ./test/register.mjs --test test/*.test.ts

import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMOS, load } from './demos.ts';

const HINT_NO_RESPONSE = 'Check that the device is online and the URL is https://shapes.approov.io. A proxy can also cause this.';

for (const demo of Object.keys(DEMOS)) {
  const o = await load(demo, 'outcome.ts');
  const reply = (status: number, body: any, requestIdHeader: string | null = null) => ({
    status,
    body: typeof body === 'string' || body === null ? body : JSON.stringify(body),
    requestIdHeader,
  });

  test(`${demo}: the timeout is 15 seconds`, () => {
    assert.equal(o.TIMEOUT_SECONDS, 15);
    assert.equal(o.TIMEOUT_MS, 15000);
  });

  test(`${demo}: hello 2xx is Connected whatever the body`, () => {
    const r = o.fromReply(true, reply(200, 'Hello, World!', 'abc'));
    assert.equal(r.graphic, o.Graphic.HELLO);
    assert.equal(r.pill, '200');
    assert.equal(r.tone, 'ok');
    assert.equal(r.title, 'Connected');
    assert.equal(r.body, 'The app reached shapes.approov.io.');
    assert.equal(r.requestId, 'abc');
  });

  test(`${demo}: a shape shows its name and the server's status`, () => {
    const r = o.fromReply(false, reply(200, { shape: 'Triangle', status: 'Triangle (api key protected)' }));
    assert.equal(r.graphic, o.Graphic.TRIANGLE);
    assert.equal(r.title, 'Triangle');
    assert.equal(r.body, 'Triangle (api key protected)');
    assert.equal(r.isShape, true);
    assert.equal(r.requestId, null);
  });

  test(`${demo}: an unknown shape shows the value as sent`, () => {
    const r = o.fromReply(false, reply(200, { shape: 'Hexagon', status: 'x' }));
    assert.equal(r.graphic, o.Graphic.IDLE);
    assert.equal(r.title, 'Hexagon');
    assert.equal(r.body, 'Unknown shape');
  });

  test(`${demo}: message_signature.install is read from a v5 shape`, () => {
    const r = o.fromReply(false, reply(200, { shape: 'Circle', message_signature: { install: 'valid' } }));
    assert.equal(r.installSignature, 'valid');
  });

  test(`${demo}: a rejection with an error object`, () => {
    const body = {
      status: 'missing approov token',
      error: { stage: 'approov_token', code: 'token_missing', reason: 'the request has no Approov-Token header', hint: 'Add the token.', request_id: 'body-id' },
    };
    const r = o.fromReply(false, reply(400, body, 'header-id'));
    assert.equal(r.graphic, o.Graphic.REJECTED);
    assert.equal(r.pill, '400');
    assert.equal(r.tone, 'error');
    assert.equal(r.code, 'token_missing');
    assert.equal(r.title, 'The request has no Approov-Token header');
    assert.equal(r.body, null);
    assert.equal(r.hint, 'Add the token.');
    assert.equal(r.requestId, 'body-id');
    assert.equal(o.logLine('/v3/shapes', r), 'Shapes GET /v3/shapes 400 token_missing body-id');
  });

  test(`${demo}: the request ID falls back to the X-Request-ID header`, () => {
    const r = o.fromReply(false, reply(404, { error: { code: 'route_not_found', reason: 'no such route' } }, ' hdr '));
    assert.equal(r.requestId, 'hdr');
    assert.equal(r.title, 'No such route');
  });

  test(`${demo}: a 4xx without an error object`, () => {
    let r = o.fromReply(false, reply(403, { status: 'Forbidden here' }));
    assert.equal(r.title, 'Forbidden here');
    assert.equal(r.hint, 'Check that the URL is https://shapes.approov.io and nothing between the app and the API blocks the request.');
    r = o.fromReply(false, reply(401, '<html>nope</html>'));
    assert.equal(r.title, 'Request rejected');
    assert.equal(r.code, null);
  });

  test(`${demo}: a 5xx`, () => {
    const r = o.fromReply(false, reply(502, 'Bad gateway', 'gw'));
    assert.equal(r.title, 'The server failed');
    assert.equal(r.hint, 'Try again. If it keeps failing, send the request ID to Approov support.');
    assert.equal(r.requestId, 'gw');
    assert.equal(o.logLine('/v1/shapes', r), 'Shapes GET /v1/shapes 502 - gw');
  });

  test(`${demo}: no response shows the platform's message`, () => {
    const r = o.fromError('Unable to resolve host "shapes.approov.io": No address associated with hostname');
    assert.equal(r.graphic, o.Graphic.OFFLINE);
    assert.equal(r.pill, 'No response');
    assert.equal(r.tone, 'network');
    assert.equal(r.title, "Couldn't reach the server");
    assert.equal(r.hint, HINT_NO_RESPONSE);
    assert.equal(o.logLine('/v1/shapes', r), 'Shapes GET /v1/shapes no-response - -');
    assert.equal(o.fromError(null).body, 'The request failed.');
  });

  test(`${demo}: the timeout`, () => {
    const r = o.fromTimeout();
    assert.equal(r.pill, 'No response');
    assert.equal(r.body, 'The request timed out after 15 seconds.');
  });

  test(`${demo}: Approov rejection on Android and iOS`, () => {
    for (const message of [
      'java.io.IOException: Approov header substitution for Api-Key: REJECTED: ABCDEF12 rooted,debugger',
      'Approov header substitution rejection ABCDEF12 rooted,debugger',
    ]) {
      const r = o.fromError(message);
      assert.equal(r.pill, 'Not sent');
      assert.equal(r.title, "The device failed Approov's checks");
      assert.equal(r.body, message);
      assert.equal(r.hint, 'ARC: ABCDEF12. Rejection reasons: rooted,debugger. Send the ARC to Approov support to find out why.');
      assert.equal(o.logLine('/v1/shapes', r), 'Shapes GET /v1/shapes not-sent - -');
    }
    const r = o.fromError('Approov header substitution rejection ABCDEF12 (null)');
    assert.equal(r.hint, 'ARC: ABCDEF12. Send the ARC to Approov support to find out why.');
  });

  test(`${demo}: Approov networking on Android and iOS`, () => {
    for (const message of [
      'java.io.IOException: Approov token fetch for shapes.approov.io: NO_NETWORK',
      'NO_NETWORK',
      'MITM_DETECTED',
      'Header substitution network error: POOR_NETWORK',
    ]) {
      const r = o.fromError(message);
      assert.equal(r.pill, 'Not sent', message);
      assert.equal(r.tone, 'network');
      assert.equal(r.graphic, o.Graphic.OFFLINE);
      assert.equal(r.title, "Approov couldn't reach its service");
      assert.equal(r.hint, 'Check that the device is online, then try again.');
    }
  });

  test(`${demo}: other Approov failures point at the set-up`, () => {
    for (const message of ['java.io.IOException: Approov token fetch for shapes.approov.io: BAD_URL', 'INTERNAL_ERROR', 'Header substitution error: BAD_KEY']) {
      const r = o.fromError(message);
      assert.equal(r.pill, 'Not sent', message);
      assert.equal(r.title, "Approov isn't set up correctly");
    }
  });

  test(`${demo}: a pinning failure on Android and iOS`, () => {
    for (const message of ['javax.net.ssl.SSLPeerUnverifiedException: Hostname shapes.approov.io not verified', 'cancelled']) {
      const r = o.fromError(message);
      assert.equal(r.pill, 'Not sent');
      assert.equal(r.title, "The connection failed Approov's pinning check");
      assert.equal(r.tone, 'error');
    }
  });

  test(`${demo}: platform messages that are not Approov's stay No response`, () => {
    for (const message of ['The request timed out.', 'Network Error', 'java.net.ConnectException: Failed to connect to /10.0.2.2:9']) {
      assert.equal(o.fromError(message).pill, 'No response', message);
    }
  });

  test(`${demo}: pathOf ignores the host, query and a trailing slash`, () => {
    assert.equal(o.pathOf('https://shapes.approov.io/v3/shapes/'), '/v3/shapes');
    assert.equal(o.pathOf('http://10.0.2.2:8161/v5/shapes?x=1'), '/v5/shapes');
    assert.equal(o.pathOf('https://shapes.approov.io'), '/');
  });

  test(`${demo}: headerOf finds a header whatever its case`, () => {
    assert.equal(o.headerOf({ 'x-request-id': 'a' }, 'X-Request-ID'), 'a');
    assert.equal(o.headerOf({ 'X-Request-Id': ['b', 'c'] }, 'X-Request-ID'), 'b');
    assert.equal(o.headerOf(new Map([['x-request-id', 'm']]), 'x-request-id'), 'm');
    assert.equal(o.headerOf(null, 'X-Request-ID'), null);
  });

  test(`${demo}: messageOf reads errors and other values`, () => {
    assert.equal(o.messageOf(new Error('boom')), 'boom');
    assert.equal(o.messageOf('text'), 'text');
    assert.equal(o.messageOf(undefined), null);
  });
}
