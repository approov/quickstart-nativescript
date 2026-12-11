import { Component } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { ContentView, EventData } from '@nativescript/core';
import { Reply, TIMEOUT_MS } from '../shapes/outcome';
import { createShapesScreen } from '../shapes/screen';

@Component({
  selector: 'ns-app',
  templateUrl: './app.component.html',
  standalone: false,
})
export class AppComponent {
  // STEP 7: change v1 to v3. STEP 8: change back to v1.
  readonly VERSION = 'v1';

  readonly HELLO_URL = `https://shapes.approov.io/hello`;
  readonly SHAPE_URL = `https://shapes.approov.io/${this.VERSION}/shapes`;

  // STEP 8: replace the API key with shapes_api_key_placeholder
  readonly API_KEY = "yXClypapWNHIifHUWmBIyPFAm";

  // Tells the Shapes API which quickstart sent the request
  readonly QUICKSTART_ID = 'quickstart-nativescript/demo-angular';

  constructor(private httpClient: HttpClient) {
  }

  // Sends one GET request with HttpClient. The body is read as text whatever
  // the status; the promise rejects only when no response came back.
  sendRequest(url: string): Promise<Reply> {
    return new Promise<Reply>((resolve, reject) => {
      this.httpClient.get(url, {
        headers: { 'Api-Key': this.API_KEY, 'X-Approov-Quickstart': this.QUICKSTART_ID },
        observe: 'response',
        responseType: 'text',
        timeout: TIMEOUT_MS,
      }).subscribe({
        next: (response: HttpResponse<string>) => resolve({
          status: response.status,
          body: response.body,
          requestIdHeader: response.headers.get('X-Request-ID'),
        }),
        error: (error: HttpErrorResponse) => {
          if (error.status > 0) {
            resolve({
              status: error.status,
              body: typeof error.error === 'string' ? error.error : null,
              requestIdHeader: error.headers.get('X-Request-ID'),
            });
          } else {
            // the HTTP client's own error, for example the platform's network error
            reject(error.error instanceof Error ? error.error : new Error(error.message));
          }
        },
      });
    });
  }

  onLoaded(args: EventData | Event): void {
    const host = (args as EventData).object as ContentView;
    if (host.page) {
      host.page.actionBarHidden = true;
      host.page.className = 'sa-page';
    }
    if (!host.content) {
      host.content = createShapesScreen({
        subtitle: 'NativeScript Angular · HttpClient',
        helloUrl: this.HELLO_URL,
        shapesUrl: this.SHAPE_URL,
        send: (url) => this.sendRequest(url),
      });
    }
  }
}
