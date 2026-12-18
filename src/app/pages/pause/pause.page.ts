import { Component, inject } from "@angular/core";
import { IonContent } from "@ionic/angular/standalone";
import { Router } from "@angular/router";
import { UIButtonComponent } from "src/app/shared/basic/ui-button.component";
import { LanguageService } from "../../core/services/app/i18n/language.service";

@Component({
  selector: "app-pause",
  standalone: true,
  imports: [IonContent,  UIButtonComponent],

  template: `

  <ion-content >
    
    <div class="screen pause-screen">
    <div class="road-bg"></div>
    
    <section class="pause-box">
	  <ui-button variant="primary" (pressed)="go('/gameplay')" >▶</ui-button>
	  <ui-button variant="complementary" (pressed)="go('/hub')" >{{ i18n.t('home') }}</ui-button>
    </section>
	</div>
  </ion-content>
`,
})
export class PausePage {
  readonly i18n = inject(LanguageService);
  private readonly router = inject(Router);
  go(route: string): void {
    this.router.navigateByUrl(route);
  }
}
