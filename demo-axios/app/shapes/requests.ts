// The one request in flight, and the last result. They live here, apart from
// the screen, so the screen can be built again at any time and still show a
// request that is in flight or a result that came back meanwhile.
// The same file is in each demo app.

import * as outcomes from './outcome';
import type { Outcome, Reply } from './outcome';

// Sends one GET request and resolves with the reply, whatever its status.
// It rejects when no response came back.
export type Send = (url: string) => Promise<Reply>;

export interface State {
  // "hello" or "shape" while a request is in flight, else null
  busy: string | null;
  // the outcome of the last request, or null before the first one
  outcome: Outcome | null;
  // message_signature.install from the last shape response
  installSignature: string | null;
}

const initialState = (): State => ({ busy: null, outcome: null, installSignature: null });

let state: State = initialState();
let listeners: Array<(state: State) => void> = [];
// goes up on reset, so a request from before a reset changes nothing
let generation = 0;
let log = (line: string) => console.log(line);

function update(changes: Partial<State>) {
  state = Object.assign({}, state, changes);
  listeners.slice().forEach((listener) => listener(state));
}

// Calls listener(state) after every change. Returns a function that stops it.
export function subscribe(listener: (state: State) => void): () => void {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((other) => other !== listener);
  };
}

export function getState(): State {
  return state;
}

// Sends one request and calls done(outcome) once: with the reply, the error,
// or after TIMEOUT_MS with the timeout outcome. A reply that comes after the
// timeout is ignored.
export function runRequest(hello: boolean, url: string, send: Send, done: (outcome: Outcome) => void) {
  let finished = false;
  const finish = (outcome: Outcome) => {
    if (!finished) {
      finished = true;
      clearTimeout(timer);
      done(outcome);
    }
  };
  const timer = setTimeout(() => finish(outcomes.fromTimeout()), outcomes.TIMEOUT_MS);
  let sent: Promise<Reply>;
  try {
    sent = Promise.resolve(send(url));
  } catch (error) {
    sent = Promise.reject(error);
  }
  sent.then(
    (reply) => finish(outcomes.fromReply(hello, reply)),
    (error) => finish(outcomes.fromError(outcomes.messageOf(error))),
  );
}

// Starts a request unless one is in flight. Taps while a request is in flight
// are ignored, and a failed request is never retried. Returns false when the
// tap was ignored.
export function startRequest(kind: 'hello' | 'shape', url: string, send: Send): boolean {
  if (state.busy) {
    return false;
  }
  update({ busy: kind });
  const started = generation;
  runRequest(kind === 'hello', url, send, (outcome) => {
    if (started !== generation) {
      return;
    }
    log(outcomes.logLine(outcomes.pathOf(url), outcome));
    const changes: Partial<State> = { busy: null, outcome };
    // only a shape response changes what the meter shows for v5
    if (outcome.isShape) {
      changes.installSignature = outcome.installSignature;
    }
    update(changes);
  });
  return true;
}

// For the tests: back to the state at launch, and where log lines go
export function reset(logger?: (line: string) => void) {
  generation += 1;
  listeners = [];
  log = logger || ((line: string) => console.log(line));
  state = initialState();
}
