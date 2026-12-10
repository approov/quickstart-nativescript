<template>
  <Frame>
    <Page actionBarHidden="true">
      <GridLayout rows="auto,*,auto" columns="*" height="100%">
        <Label text="Approov Shapes (Vue)" class="heading" row="0"></Label>
        <!-- Image Container -->
        <StackLayout orientation="vertical" horizontalAlignment="center" verticalAlignment="center" row="1">
          <Image :src="imageUrl"></Image>

          <Label :text="message" textWrap="true" class="text-center sub-text"></Label>
        </StackLayout>
        <FlexboxLayout col="0" row="2" justifyContent="space-around" margin="20">
          <!-- Buttons -->
          <Button text="Hello" @tap="onHelloButtonTap()" class="-primary -rounded-lg" padding="5"></Button>
          <Button text="Shape" @tap="onShapeButtonTap()" class="-primary -rounded-lg" padding="5"></Button>
        </FlexboxLayout>
      </GridLayout>

    </Page>
  </Frame>
</template>

<script lang="ts">

// UNCOMMENT FOR APPROOV
//import { ApproovService } from '@approov/nativescript-approov';

import { defineComponent } from 'nativescript-vue';
import { Http, HttpResponse } from '@nativescript/core';
import { headerOf, Reply, TIMEOUT_MS } from '../shapes/outcome';
import { Graphic } from '../shapes/outcome';
import type { Outcome } from '../shapes/outcome';
import * as requests from '../shapes/requests';

// CHANGE TO v3 FOR APPROOV API PROTECTION
const VERSION = 'v1';

const HELLO_URL = `https://shapes.approov.io/hello`;
const SHAPE_URL = `https://shapes.approov.io/${VERSION}/shapes`;

// COMMENT THE LINE BELOW IF USING APPROOV WITH SECRETS PROTECTION
const API_KEY = "yXClypapWNHIifHUWmBIyPFAm";

// UNCOMMENT THE LINE BELOW IF USING APPROOV WITH SECRETS PROTECTION
//const API_KEY = "shapes_api_key_placeholder";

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
    // UNCOMMENT FOR APPROOV
    //ApproovService.initialize("<enter-your-config-string-here>");

    // UNCOMMENT FOR APPROOV WITH SECRETS PROTECTION
    //ApproovService.addSubstitutionHeader("Api-Key", "");
  },
  data() {
    return {
      message: 'Tap Hello to Start...',
      imageUrl: '~/assets/approov.png',
    }
  },
  mounted() {
    // shows the last result until the new screen replaces it
    requests.subscribe((state) => {
      if (state.outcome) {
        this.show(state.outcome);
      }
    });
  },
  methods: {
    show(outcome: Outcome) {
      this.message = [outcome.pill, outcome.code, outcome.title, outcome.body].filter((part) => part).join(' · ');
      const shape = [Graphic.HELLO, Graphic.CIRCLE, Graphic.SQUARE, Graphic.TRIANGLE, Graphic.RECTANGLE].indexOf(outcome.graphic) >= 0;
      this.imageUrl = shape ? `~/assets/${outcome.graphic}.png` : '~/assets/confused.png';
    },
    onHelloButtonTap() {
      requests.startRequest('hello', HELLO_URL, sendRequest);
    },
    onShapeButtonTap() {
      requests.startRequest('shape', SHAPE_URL, sendRequest);
    },
  },
});
</script>
