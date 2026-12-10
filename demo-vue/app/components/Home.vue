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

import { defineComponent } from "nativescript-vue";
import * as HttpModule from '@nativescript/core/http';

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
  methods: {
    onHelloButtonTap() {
      HttpModule.getString({
        method: 'GET',
        url: HELLO_URL,
        headers: {"Api-Key": API_KEY, "X-Approov-Quickstart": QUICKSTART_ID}
      })
      .then((response: string) => {
        console.log('Hello API Success Response => ', response);
        this.message = response;
        this.imageUrl = '~/assets/hello.png';
      })
      .catch((error: any) => {
        console.log('Hello API Error Response => ', error);
        this.message = `Error: ${error.statusCode}, Message: ${error.reason}`;
        this.imageUrl = '~/assets/confused.png';
      });
    },
    onShapeButtonTap() {
      HttpModule.getJSON<any>({
        method: 'GET',
        url: SHAPE_URL,
        headers: {"Api-Key": API_KEY, "X-Approov-Quickstart": QUICKSTART_ID}
      })
      .then((resp: any) => resp.shape ? resp : Promise.reject(resp))
      .then((response: any) => {
        console.log('Shapes API Success Response => ', response);
        this.message = response.status;
        this.imageUrl = `~/assets/${response.shape.toLowerCase()}.png`;
      })
      .catch((err: any) => {
        console.log('Shapes API Error Response => ', err);
        this.message = `Error: ${err.statusCode}, Message: ${err.reason}`;
        this.imageUrl = '~/assets/confused.png';
      });
    },
  },
})
</script>
