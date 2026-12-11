import { NgModule, NO_ERRORS_SCHEMA } from '@angular/core';
import { AppComponent } from './app.component';
import { NativeScriptHttpClientModule, NativeScriptModule } from '@nativescript/angular';

// *** STEP 5: UNCOMMENT THE LINE BELOW TO ADD APPROOV ***
//import { ApproovService } from '@approov/nativescript-approov';

@NgModule({
  bootstrap: [
    AppComponent
  ],
  imports: [
    NativeScriptModule,
    NativeScriptHttpClientModule
  ],
  declarations: [
    AppComponent,
  ],
  providers: [],
  schemas: [
    NO_ERRORS_SCHEMA
  ]
})
export class AppModule {
  constructor() {
    // *** STEP 5: UNCOMMENT THE LINE BELOW AND ADD YOUR CONFIG STRING ***
    //ApproovService.initialize("<enter-your-config-string-here>");

    // *** STEP 8: UNCOMMENT THE LINE BELOW TO PROTECT THE API KEY ***
    //ApproovService.addSubstitutionHeader("Api-Key", "");
  }
}
