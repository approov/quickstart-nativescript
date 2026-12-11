import { EventData, Page } from '@nativescript/core';
import axios from 'axios/dist/browser/axios.cjs';
import { headerOf, Reply, TIMEOUT_MS } from './shapes/outcome';
import { createShapesScreen } from './shapes/screen';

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

// Event handler for Page 'loaded' event attached in main-page.xml
export function pageLoaded(args: EventData) {
  const page = <Page>args.object;
  if (!page.content) {
    page.content = createShapesScreen({
      subtitle: 'NativeScript · axios',
      helloUrl: HELLO_URL,
      shapesUrl: SHAPE_URL,
      send: sendRequest,
    });
  }
}
