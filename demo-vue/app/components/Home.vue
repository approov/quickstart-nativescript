<template>
  <Frame>
    <Page actionBarHidden="true" class="sa-page" @loaded="onPageLoaded"></Page>
  </Frame>
</template>

<script lang="ts">

// *** STEP 5: UNCOMMENT THE LINE BELOW TO ADD APPROOV ***
//import { ApproovService } from '@approov/nativescript-approov';

import { defineComponent } from 'nativescript-vue';
import { EventData, Http, HttpResponse, Page } from '@nativescript/core';
import { headerOf, Reply, TIMEOUT_MS } from '../shapes/outcome';
import { createShapesScreen } from '../shapes/screen';

// STEP 7: change v1 to v3. STEP 8: change back to v1.
const VERSION = 'v1';

const HELLO_URL = `https://shapes.approov.io/hello`;
const SHAPE_URL = `https://shapes.approov.io/${VERSION}/shapes`;

// STEP 8: replace the API key with shapes_api_key_placeholder
const API_KEY = "yXClypapWNHIifHUWmBIyPFAm";

// Tells the Shapes API which quickstart sent the request
const QUICKSTART_ID = 'quickstart-nativescript/demo-vue';

// Sends one GET request with the Http module. The reply is read whatever its
// status; the promise rejects only when no response came back.
function sendRequest(url: string): Promise<Reply> {
  return Http.request({
    method: 'GET',
    url: url,
    headers: { 'Api-Key': API_KEY, 'X-Approov-Quickstart': QUICKSTART_ID },
    timeout: TIMEOUT_MS,
  }).then((response: HttpResponse) => {
    let body: string | null = null;
    try {
      body = response.content ? response.content.toString() : null;
    } catch (e) {
      // a body that is not text counts as no body
    }
    return { status: response.statusCode, body: body, requestIdHeader: headerOf(response.headers, 'X-Request-ID') };
  });
}

export default defineComponent({
  beforeCreate() {
    // *** STEP 5: UNCOMMENT THE LINE BELOW AND ADD YOUR CONFIG STRING ***
    //ApproovService.initialize("<enter-your-config-string-here>");

    // *** STEP 8: UNCOMMENT THE LINE BELOW TO PROTECT THE API KEY ***
    //ApproovService.addSubstitutionHeader("Api-Key", "");
  },
  methods: {
    onPageLoaded(args: EventData) {
      const page = args.object as Page;
      if (!page.content) {
        page.content = createShapesScreen({
          subtitle: 'NativeScript Vue · Http',
          helloUrl: HELLO_URL,
          shapesUrl: SHAPE_URL,
          send: sendRequest,
        });
      }
    },
  },
});
</script>
