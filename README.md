# Approov Tutorial: NativeScript

**This tutorial is for [NativeScript](https://docs.nativescript.org/) apps on Android and iOS that make their API calls with the `Http` module, axios or Angular's `HttpClient`.** It adds Approov to a sample app with the Approov NativeScript plugin, which is in this repo. Using another framework or networking library? See the [other quickstarts](https://approov.io/resource/quickstarts/).

The sample app, Shapes, asks an API for a random shape. Right now, anyone who copies the app's API key gets a shape too. **After this tutorial, only your app does.**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/how-it-works-dark.svg">
  <img alt="Now the Shapes app and anyone with a copied API key both get a shape. After this tutorial the app proves to the Approov cloud that it is genuine, gets a token and sends it with each request, so a copied key is rejected." src="readme-images/how-it-works-light.svg">
</picture>

## How the NativeScript plugin works

You don't change your networking code. Once you initialize the Approov plugin, it hooks the native networking under NativeScript: HttpsURLConnection on Android and NSURLSession on iOS. So your `Http`, axios or `HttpClient` requests stay as they are, and the plugin adds what Approov needs to each one. In this tutorial that is one `ns plugin add` command in step 2 and two lines in step 5.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/package-dark.svg">
  <img alt="Your code sends requests with the Http module, axios or HttpClient, as before. NativeScript sends them through the native HTTP stack: HttpsURLConnection on Android and NSURLSession on iOS. Once you initialize the plugin, its Approov service layer in that stack adds the Approov token, fills in secure strings, and checks the connection goes to the real API. The service layer uses the Approov SDK, which talks to the Approov cloud." src="readme-images/package-light.svg">
</picture>

The plugin is [`@approov/nativescript-approov`](https://www.npmjs.com/package/@approov/nativescript-approov) on npm. This tutorial uses version 3.2.2, which has Approov SDK 3.2.0. Its source is in [`src`](src), and every Approov method it adds is in [REFERENCE.md](REFERENCE.md).

## What you will do

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/journey-dark.svg">
  <img alt="What the API checks as you go: API key only at step 1, an Approov token from step 7, and at step 8 the API key is delivered at runtime as a secure string." src="readme-images/journey-light.svg">
</picture>

Eight steps, about 20 minutes. Each line of code you change is marked with a `STEP` comment and its number.

## Before you start

* An Approov account. Your **config string** is in your onboarding email.
* The [Approov CLI](https://docs.approov.io/getting-started/cli-installation/), signed in. Step 8 needs an admin role.
* The [NativeScript CLI](https://docs.nativescript.org/setup/) 9.1 or later, set up for the platforms you build for. This tutorial was checked with CLI 9.1.2 and Node.js 26.
* For Android: [Android Studio](https://developer.android.com/studio), `ANDROID_HOME` set, and JDK 17 or 21. An emulator or phone with Android 5.1 (API 22) or later.
* For iOS: Xcode and a simulator or iPhone with iOS 15 or later.
* This repo:

    ```sh
    git clone https://github.com/approov/quickstart-nativescript.git
    ```

## Run it

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/step-1-dark.svg">
  <img alt="Step 1 of 8, run it. Changes: run the app." src="readme-images/step-1-light.svg">
</picture>

### Run the app

In a terminal, build and run the `demo-typescript` app. `ns run` installs the npm packages the first time.

```sh
cd quickstart-nativescript/demo-typescript
ns run android    # or: ns run ios
```

Tap **Get shape**.

<img src="readme-images/shapes-good.png" width="240" alt="The Shapes app on iOS showing a shape, with only the API key segment of the protection meter filled">

The meter at the top shows what the API checks. Right now it checks only an API key, and the key is inside the app. **Anyone who copies the key gets a shape too.**

Leave `ns run` running. It reloads the app each time you save a change in `app`.

<details>
<summary>What else is on the screen</summary>

* **Say hello** checks that the app can reach `https://shapes.approov.io/hello`.
* When a request fails, the card under the shape says why and what to check.
* Each result is also logged, for example `Shapes GET /v3/shapes 400 token_missing <request ID>`. `ns run` prints it in the terminal. Include that line if you contact Approov support.
* Each request sends `X-Approov-Quickstart: quickstart-nativescript/demo-typescript`, so the Shapes API can count how many people reach each step.
</details>

<details>
<summary>The other demo apps</summary>

The repo has the same app three more times, with other ways to send requests. Each has the same `STEP` markers, so you can follow this tutorial in any of them. Run the commands in that app's folder. Only the file names change:

| App | Sends requests with | `STEP 5` and `STEP 8` lines | `VERSION` and `API_KEY` |
| --- | --- | --- | --- |
| `demo-typescript` | NativeScript `Http` module | `app/main-page.ts` | `app/main-page.ts` |
| `demo-axios` | axios | `app/main-page.ts` | `app/main-page.ts` |
| `demo-vue` | NativeScript `Http` module | `app/components/Home.vue` | `app/components/Home.vue` |
| `demo-angular` | Angular `HttpClient` | `src/app/app.module.ts` | `src/app/app.component.ts` |

In `demo-vue` and `demo-angular`, the `STEP 5` import and the `STEP 5` initialize line are apart: uncomment both.
</details>

## Set up Approov

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/part-setup-dark.svg">
  <img alt="You change package.json and main-page.ts, and run approov api -add and approov appsigncert -add in the terminal, so the Approov cloud knows your API and your app." src="readme-images/part-setup-light.svg">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/step-2-dark.svg">
  <img alt="Step 2 of 8, set up Approov. Changes: terminal." src="readme-images/step-2-light.svg">
</picture>

### Add the plugin

In a second terminal, in the `demo-typescript` folder:

```sh
ns plugin add @approov/nativescript-approov@3.2.2
```

<details>
<summary>Why version 3.2.2</summary>

Version 3.2.3 on npm is missing its JavaScript files, so an app that imports it does not build. Version 3.2.2 is the latest release that works.
</details>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/step-3-dark.svg">
  <img alt="Step 3 of 8, set up Approov. Changes: terminal." src="readme-images/step-3-light.svg">
</picture>

### Tell Approov about the API

```sh
approov api -add shapes.approov.io
```

<details>
<summary>Why</summary>

The plugin adds an Approov token only to requests to domains you add here. Approov signs tokens for `shapes.approov.io` with a key the Shapes API knows, so the API can check them.
</details>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/step-4-dark.svg">
  <img alt="Step 4 of 8, set up Approov. Changes: terminal." src="readme-images/step-4-light.svg">
</picture>

### Register your debug build

**Android:**

```sh
approov appsigncert -add ~/.android/debug.keystore -storePassword android -autoReg -dev
```

On Windows the keystore is `%USERPROFILE%\.android\debug.keystore`. **The change takes up to 30 seconds to arrive**, so carry on with step 5.

**iOS simulator:** apps on the simulator are not signed, so there is no certificate to register. In step 6 you tell Approov to pass your simulator instead.

<details>
<summary>Why, and what if it fails</summary>

Approov gives a valid token only to an app signed with a certificate you registered. NativeScript signs Android debug builds with this keystore. `-dev` marks it as a [development certificate](https://docs.approov.io/operations/app-signing-certificates/development-and-testing/), so the app also passes on an emulator and under the debugger. Never use `-dev` for your release certificate.

If this keystore is already registered without `-dev`, the command fails. Find its fingerprint with `approov appsigncert -list`, remove it with `approov appsigncert -remove <fingerprint>`, and add it again.

On an iPhone, register your Apple development certificate instead. See [add app signing certificates](https://docs.approov.io/getting-started/add-app-signing-certificates/).
</details>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/step-5-dark.svg">
  <img alt="Step 5 of 8, set up Approov. Changes: main-page.ts." src="readme-images/step-5-light.svg">
</picture>

### Start Approov when the app starts

In `app/main-page.ts`, uncomment the two `STEP 5` lines. Replace `<enter-your-config-string-here>` with your config string:

```ts
import { ApproovService } from '@approov/nativescript-approov';
ApproovService.initialize("<enter-your-config-string-here>");
```

The config string tells the Approov SDK which account your app belongs to, and holds that account's public key. It looks like `#123456#K/XPlLtfcwnWkzv99Wj5VmAxo4CrU267J1KlQyoz8Qo=`. It is not a secret. If you can't find it, run `approov sdk -getConfigString`.

<details>
<summary>Why in main-page.ts</summary>

The lines run when the app loads the page, before you can tap a button. A request sent before Approov is initialized goes out without an Approov token. Settings such as secure string headers go straight after `initialize`, as you will see in step 8.
</details>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/step-6-dark.svg">
  <img alt="Step 6 of 8, set up Approov. Changes: run the app, terminal." src="readme-images/step-6-light.svg">
</picture>

### Run the app with Approov

The plugin has native code, so the app must be built again with it. Stop `ns run` with Ctrl+C and start it again, so Approov starts before the app sends its first request:

```sh
ns run android    # or: ns run ios
```

Tap **Get shape**. You still get a shape, because the app still calls `v1`, which checks only the API key. But the request now goes through Approov, which adds a token.

**iOS simulator:** tell Approov to pass the device that fetched a token most recently, which is your simulator. Then wait 30 seconds before step 7.

```sh
approov forcepass -addDevice latest
```

<details>
<summary>What the plugin does with each request</summary>

For each request to a domain you added in step 3, it:

* fetches an Approov token and sends it in the `Approov-Token` header
* checks that the connection goes to the real API, using Approov's [Managed Trust Roots](https://docs.approov.io/security-configuration/dynamic-pinning/#managed-trust-roots), so a proxy can't read or change the request

If Approov stops a request, the card says **Not sent** and why. **Say hello** goes to the same domain, so it gets a token too. `/hello` does not check it.
</details>

## Prove it's your app

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/part-token-dark.svg">
  <img alt="The app proves to the Approov cloud that it is genuine and gets a token. Its request carries the API key and the Approov token, and the Shapes API checks both." src="readme-images/part-token-light.svg">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/step-7-dark.svg">
  <img alt="Step 7 of 8, prove it's your app. Changes: main-page.ts, run the app." src="readme-images/step-7-light.svg">
</picture>

### Check the Approov token

In `app/main-page.ts`, change `v1` to `v3` in `VERSION`:

```ts
const VERSION = 'v3';
```

Save the file. `ns run` reloads the app. Tap **Get shape**. You should see:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/meter-v3-dark.svg">
  <img alt="Protection meter with API key and Approov on, Signature off" src="readme-images/meter-v3-light.svg">
</picture>

**A copied key is no longer enough.** The v3 endpoint also needs a valid Approov token, and only your app, on a device that passed Approov's checks, gets one. No shape? See [If you don't get a shape](#if-you-dont-get-a-shape).

<details>
<summary>Why there is no signing step</summary>

Other Approov quickstarts go on to sign each request and call `v5`, which also checks the signature. The Approov NativeScript plugin can't sign requests with the app install's key yet, so this tutorial stops at `v3`.
</details>

## Runtime Secrets

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/part-secret-dark.svg">
  <img alt="Your code sends a placeholder. The Approov package swaps in the real key, which the Approov cloud delivers at runtime as a secure string only to a genuine app, and the Shapes API gets the real key." src="readme-images/part-secret-light.svg">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/step-8-dark.svg">
  <img alt="Step 8 of 8, Runtime Secrets. Changes: main-page.ts, terminal, run the app." src="readme-images/step-8-light.svg">
</picture>

### Deliver the API key at runtime

Use this when you can't change the API, for example when a third party runs it. With Approov Runtime Secrets, the key no longer ships in your app. Approov stores it as a **secure string** and delivers it at runtime, only to your genuine app.

1. In `app/main-page.ts`, change `v3` back to `v1` in `VERSION`, and replace the API key with a placeholder:

    ```ts
    const API_KEY = "shapes_api_key_placeholder";
    ```

2. Store the real key in Approov as a secure string:

    ```sh
    approov secstrings -addKey shapes_api_key_placeholder -predefinedValue yXClypapWNHIifHUWmBIyPFAm
    ```

3. In `app/main-page.ts`, uncomment the `STEP 8` line:

    ```ts
    ApproovService.addSubstitutionHeader("Api-Key", "");
    ```

Save the file. `ns run` reloads the app. Tap **Get shape**. You get a shape, **but the key is no longer in the app.** The app sends the placeholder, and the plugin swaps in the secure string just before the request leaves, only on a device that passed Approov's checks.

<details>
<summary>More about secure strings</summary>

The `STEP 8` line tells the plugin that the `Api-Key` header holds the name of a [secure string](https://docs.approov.io/backend-integration/secure-strings/). You can use both approaches in one app: tokens for the APIs you run, secure strings for the ones you don't. [SECRETS-PROTECTION.md](SECRETS-PROTECTION.md) has the other ways to use them.
</details>

## If you don't get a shape

The card under the shape says what went wrong. Tap the copy button to copy the request ID for support.

<img src="readme-images/shapes-token-missing.png" width="240" alt="The Shapes app showing a token_missing rejection with a hint">

| The card shows | Check |
|---|---|
| `token_missing` | Step 5 is done with your config string, you stopped and started `ns run` in step 6, so Approov started before the first request, and `approov api -list` shows `shapes.approov.io` (step 3). Ignore the card's hint to call `setUseApproovStatusIfNoToken(true)`: this plugin does not have that method. |
| `token_signature_invalid` | The device failed Approov's checks. Check step 4 (Android) or the `forcepass` command in step 6 (iOS simulator), and wait 30 seconds after it. |
| `api_key_invalid` | In step 8, check the `secstrings` command and the `STEP 8` line. |
| Not sent, with an ARC | Approov stopped the request. Send the ARC to support, or [decode it](https://docs.approov.io/app-integration/frontend/attestation/#decoding-an-attestation-response-code). |
| Not sent, pinning check | A proxy such as Charles or mitmproxy is intercepting traffic. Turn it off. |

<details>
<summary>Still stuck</summary>

* See why a device failed: the plugin logs each token it fetches, with its `arc` value. On Android, run `adb logcat -s ApproovService` and look for `token for shapes.approov.io`. On iOS, search for `ApproovService` in the Console app. More in [loggable tokens](https://docs.approov.io/core-concepts/approov-tokens/architecture-and-security/#loggable-tokens).
* See your account's results with `approov metrics`. They show up within a minute.
* If your device fails your security policy, for example because it is rooted, force the device that fetched a token most recently to pass:

    ```sh
    approov forcepass -addDevice latest
    ```
</details>

## Next: your own app

The Shapes API did the server side for you. For your own app:

1. Add Approov as in steps 2 and 5: `ns plugin add @approov/nativescript-approov@3.2.2`, then initialize Approov before your first request. In an Angular app, initialize in the constructor of your `AppModule`. In a Vue app, initialize in `beforeCreate` of your first component. [REFERENCE.md](REFERENCE.md) lists every Approov method, and [API-PROTECTION.md](API-PROTECTION.md) has more options, such as the token header and prefetching.
2. [Check Approov tokens on your backend](https://docs.approov.io/getting-started/integrate-backend/). Until your backend checks them, your API is not protected.
3. [Register your release signing certificate](https://docs.approov.io/getting-started/add-app-signing-certificates/).
4. [Go live](https://docs.approov.io/getting-started/go-live/): monitor first, then reject requests without a valid token.
