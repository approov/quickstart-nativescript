import { Component } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'ns-app',
  templateUrl: './app.component.html',
  standalone: false,
})
export class AppComponent {
  readonly imageBaseUrl = '~/assets/';
  readonly imageExtension = 'png';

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

  private image = 'approov';

  message = 'Tap Hello to Start...';
  imageUrl = this.getImageUrl(this.image);

  constructor(private httpClient: HttpClient) {
  }

  onHelloButtonTap(): void {
    this.httpClient.get(this.HELLO_URL, {
      headers: { "Api-Key": this.API_KEY, "X-Approov-Quickstart": this.QUICKSTART_ID },
      responseType: 'text'
    }).subscribe({
      next: (response: string) => {
        console.log('Hello Response => ', response);
        this.message = response;
        this.imageUrl = this.getImageUrl('hello');
      },
      error: (errorResponse: HttpErrorResponse) => {
        console.log('Hello API Error Response ', errorResponse);
        this.message = `Error: ${errorResponse.status}, Message: ${errorResponse.statusText}`;
        this.imageUrl = this.getImageUrl('confused');
      }
    });
  }

  onShapeButtonTap(): void {
    this.httpClient.get(this.SHAPE_URL, { headers: { "Api-Key": this.API_KEY, "X-Approov-Quickstart": this.QUICKSTART_ID } }).subscribe({
      next: (response: any) => {
        console.log('Shapes Response => ', response);
        this.message = response.status;
        this.imageUrl = this.getImageUrl(response.shape.toLowerCase());
      },
      error: (err: HttpErrorResponse) => {
        console.log('Shapes API Error Response => ', err);
        this.message = `Error: ${err.status}, Message: ${err.statusText}`;
        this.imageUrl = this.getImageUrl('confused');
      }
    });
  }

  getImageUrl(name: string): string {
    return `${this.imageBaseUrl}${name}.${this.imageExtension}`;
  }
}
