// Tests for shapes/requests.ts in each demo app: one request at a time, the
// 15 second timeout, the log line, and state that outlives the screen.

import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMOS, load } from './demos.ts';

// Fake timers, so no real 15 second timer keeps Node waiting
test.mock.timers.enable({ apis: ['setTimeout'] });

// Lets the promise callbacks run
const settle = async () => {
  for (let i = 0; i < 5; i++) {
    await Promise.resolve();
  }
};

const SHAPES_URL = 'https://shapes.approov.io/v3/shapes';
const HELLO_URL = 'https://shapes.approov.io/hello';

// A stand-in for the HTTP client: keeps each request so the test can answer it
function fakeClient() {
  const sent: Array<{ url: string; resolve: (reply: any) => void; reject: (error: any) => void }> = [];
  return {
    sent,
    send: (url: string) =>
      new Promise((resolve, reject) => {
        sent.push({ url, resolve, reject });
      }),
  };
}

for (const demo of Object.keys(DEMOS)) {
  const requests = await load(demo, 'requests.ts');

  test(`${demo}: a result arrives, is logged and clears busy`, async () => {
    const lines: string[] = [];
    requests.reset((line: string) => lines.push(line));
    const client = fakeClient();
    assert.equal(requests.startRequest('shape', SHAPES_URL, client.send), true);
    assert.equal(requests.getState().busy, 'shape');
    client.sent[0].resolve({ status: 200, body: JSON.stringify({ shape: 'Circle', status: 'ok' }), requestIdHeader: 'abc' });
    await settle();
    const state = requests.getState();
    assert.equal(state.busy, null);
    assert.equal(state.outcome.title, 'Circle');
    assert.deepEqual(lines, ['Shapes GET /v3/shapes 200 - abc']);
  });

  test(`${demo}: taps while a request is in flight are ignored, and nothing is retried`, async () => {
    requests.reset(() => {});
    const client = fakeClient();
    assert.equal(requests.startRequest('shape', SHAPES_URL, client.send), true);
    assert.equal(requests.startRequest('hello', HELLO_URL, client.send), false);
    assert.equal(requests.startRequest('shape', SHAPES_URL, client.send), false);
    assert.equal(client.sent.length, 1);
    client.sent[0].reject(new Error('Unable to resolve host'));
    await settle();
    assert.equal(requests.getState().outcome.pill, 'No response');
    assert.equal(client.sent.length, 1);
    assert.equal(requests.startRequest('hello', HELLO_URL, client.send), true);
    assert.equal(client.sent.length, 2);
  });

  test(`${demo}: after 15 seconds the request shows the timeout and a late reply changes nothing`, async () => {
    const lines: string[] = [];
    requests.reset((line: string) => lines.push(line));
    const client = fakeClient();
    requests.startRequest('shape', SHAPES_URL, client.send);
    test.mock.timers.tick(14999);
    await settle();
    assert.equal(requests.getState().busy, 'shape');
    test.mock.timers.tick(1);
    await settle();
    let state = requests.getState();
    assert.equal(state.busy, null);
    assert.equal(state.outcome.body, 'The request timed out after 15 seconds.');
    client.sent[0].resolve({ status: 200, body: JSON.stringify({ shape: 'Square' }), requestIdHeader: null });
    await settle();
    state = requests.getState();
    assert.equal(state.outcome.body, 'The request timed out after 15 seconds.');
    assert.deepEqual(lines, ['Shapes GET /v3/shapes no-response - -']);
  });

  test(`${demo}: a result before the timeout cancels the timer`, async () => {
    const lines: string[] = [];
    requests.reset((line: string) => lines.push(line));
    const client = fakeClient();
    requests.startRequest('hello', HELLO_URL, client.send);
    test.mock.timers.tick(5000);
    client.sent[0].resolve({ status: 200, body: 'Hello', requestIdHeader: null });
    await settle();
    test.mock.timers.tick(20000);
    await settle();
    assert.equal(requests.getState().outcome.title, 'Connected');
    assert.deepEqual(lines, ['Shapes GET /hello 200 - -']);
  });

  test(`${demo}: only a shape response changes the install signature`, async () => {
    requests.reset(() => {});
    const client = fakeClient();
    requests.startRequest('shape', SHAPES_URL, client.send);
    client.sent[0].resolve({ status: 200, body: JSON.stringify({ shape: 'Square', message_signature: { install: 'valid' } }), requestIdHeader: null });
    await settle();
    assert.equal(requests.getState().installSignature, 'valid');
    requests.startRequest('shape', SHAPES_URL, client.send);
    client.sent[1].resolve({ status: 400, body: JSON.stringify({ error: { code: 'signature_invalid' } }), requestIdHeader: null });
    await settle();
    assert.equal(requests.getState().installSignature, 'valid');
    requests.startRequest('hello', HELLO_URL, client.send);
    client.sent[2].resolve({ status: 200, body: 'Hello', requestIdHeader: null });
    await settle();
    assert.equal(requests.getState().installSignature, 'valid');
  });

  test(`${demo}: a screen built again mid-request sees the request in flight and its result`, async () => {
    requests.reset(() => {});
    const client = fakeClient();
    const first: string[] = [];
    const stopFirst = requests.subscribe((state: any) => first.push(state.busy));
    requests.startRequest('shape', SHAPES_URL, client.send);
    // the first screen goes away and a new one is built
    stopFirst();
    assert.equal(requests.getState().busy, 'shape');
    const seen: string[] = [];
    const stop = requests.subscribe((state: any) => seen.push(state.outcome && state.outcome.title));
    client.sent[0].resolve({ status: 200, body: JSON.stringify({ shape: 'Rectangle' }), requestIdHeader: null });
    await settle();
    assert.deepEqual(first, ['shape']);
    assert.deepEqual(seen, ['Rectangle']);
    stop();
  });

  test(`${demo}: a send that throws shows No response`, async () => {
    requests.reset(() => {});
    requests.startRequest('shape', SHAPES_URL, () => {
      throw new Error('client missing');
    });
    await settle();
    const state = requests.getState();
    assert.equal(state.busy, null);
    assert.equal(state.outcome.pill, 'No response');
    assert.equal(state.outcome.body, 'client missing');
  });
}
