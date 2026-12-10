import { Component } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { Graphic, Outcome, Reply, TIMEOUT_MS } from '../shapes/outcome';
import * as requests from '../shapes/requests';

@Component({
  selector: 'ns-app',
  templateUrl: './app.component.html',
  standalone: false,
})
export class AppComponent {
  // CHANGE TO v3 FOR APPROOV API PROTECTION
  readonly VERSION = 'v1';

  readonly HELLO_URL = `https://shapes.approov.io/hello`;
  readonly SHAPE_URL = `https://shapes.approov.io/${this.VERSION}/shapes`;

  // COMMENT THE LINE BELOW IF USING APPROOV WITH SECRETS PROTECTION
  readonly API_KEY = "yXClypapWNHIifHUWmBIyPFAm";

  // UNCOMMENT THE LINE BELOW IF USING APPROOV WITH SECRETS PROTECTION
  //readonly API_KEY = "shapes_api_key_placeholder";

  // Tells the Shapes API which quickstart sent the request
  readonly QUICKSTART_ID = 'quickstart-nativescript/demo-angular';

  message = 'Tap Hello to Start...';
  imageUrl = '~/assets/approov.png';

  constructor(private httpClient: HttpClient) {
    // shows the last result until the new screen replaces it
    requests.subscribe((state) => {
      if (state.outcome) {
        this.show(state.outcome);
      }
    });
  }

  show(outcome: Outcome): void {
    this.message = [outcome.pill, outcome.code, outcome.title, outcome.body].filter((part) => part).join(' · ');
    const shape = [Graphic.HELLO, Graphic.CIRCLE, Graphic.SQUARE, Graphic.TRIANGLE, Graphic.RECTANGLE].indexOf(outcome.graphic) >= 0;
    this.imageUrl = shape ? `~/assets/${outcome.graphic}.png` : '~/assets/confused.png';
  }

  onHelloButtonTap(): void {
    requests.startRequest('hello', this.HELLO_URL, (url) => this.sendRequest(url));
  }

  onShapeButtonTap(): void {
    requests.startRequest('shape', this.SHAPE_URL, (url) => this.sendRequest(url));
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
}
