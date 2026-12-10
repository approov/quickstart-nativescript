import { EventData, fromObject, Observable, Page } from '@nativescript/core';
import axios from 'axios/dist/browser/axios.cjs';
import { Graphic, headerOf, Reply, TIMEOUT_MS } from './shapes/outcome';
import * as requests from './shapes/requests';
import type { State } from './shapes/requests';

// CHANGE TO v3 FOR APPROOV API PROTECTION
const VERSION = 'v1';

const HELLO_URL = `https://shapes.approov.io/hello`;
const SHAPE_URL = `https://shapes.approov.io/${VERSION}/shapes`;

// COMMENT THE LINE BELOW IF USING APPROOV WITH SECRETS PROTECTION
const API_KEY = "yXClypapWNHIifHUWmBIyPFAm";

// UNCOMMENT THE LINE BELOW IF USING APPROOV WITH SECRETS PROTECTION
//const API_KEY = "shapes_api_key_placeholder";

// Tells the Shapes API which quickstart sent the request
const QUICKSTART_ID = 'quickstart-nativescript/demo-axios';

// UNCOMMENT FOR APPROOV
//import { ApproovService } from '@approov/nativescript-approov';
//ApproovService.initialize("<enter-your-config-string-here>");

// UNCOMMENT FOR APPROOV SECRETS PROTECTION
//ApproovService.addSubstitutionHeader("Api-Key", "");

// Sends one GET request with axios. The body is read as text whatever the
// status; the promise rejects only when no response came back.
function sendRequest(url: string): Promise<Reply> {
  return axios({
    method: 'GET',
    url: url,
    headers: { 'Api-Key': API_KEY, 'X-Approov-Quickstart': QUICKSTART_ID },
    timeout: TIMEOUT_MS,
    responseType: 'text',
    transformResponse: [(data: any) => data],
    validateStatus: () => true,
  }).then((response: any) => ({
    status: response.status,
    body: typeof response.data === 'string' ? response.data : null,
    requestIdHeader: headerOf(response.headers, 'X-Request-ID'),
  }));
}

let viewModel: Observable;
let shown = false;

// Shows the last result in the page until the new screen replaces it
function show(state: State) {
  const outcome = state.outcome;
  if (outcome) {
    viewModel.set('message', [outcome.pill, outcome.code, outcome.title, outcome.body].filter((part) => part).join(' · '));
    viewModel.set('imageUrl', imageOf(outcome.graphic));
  }
}

function imageOf(graphic: string): string {
  if (graphic === Graphic.HELLO || [Graphic.CIRCLE, Graphic.SQUARE, Graphic.TRIANGLE, Graphic.RECTANGLE].indexOf(graphic) >= 0) {
    return `~/assets/${graphic}.png`;
  }
  return '~/assets/confused.png';
}

// Event handler for Page 'loaded' event attached in main-page.xml
export function pageLoaded(args: EventData) {
  const page = <Page>args.object;
  viewModel = fromObject({
    imageUrl: '~/assets/approov.png',
    message: 'Tap Hello to Start...',
  });
  page.bindingContext = viewModel;
  if (!shown) {
    shown = true;
    requests.subscribe(show);
  }
  show(requests.getState());
}

export function onHelloButtonTap() {
  requests.startRequest('hello', HELLO_URL, sendRequest);
}

export function onShapeButtonTap() {
  requests.startRequest('shape', SHAPE_URL, sendRequest);
}
