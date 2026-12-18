import { CommonModule } from "@angular/common";
import { Component, computed, inject, signal } from "@angular/core";
import {
  IonContent,
  IonFooter,
  IonHeader,
  IonToolbar,
} from "@ionic/angular/standalone";

import {
  RDN_ACTION_CATALOG,
  RDN_ACTION_IDS,
  RdnActionDefinition,
  RdnActionId,
} from "../../core/game/phaser/config/rdn-actions.config";
import { GameStateService } from "../../core/services/state/game-state.service";
import { COSMETIC_ITEMS, CosmeticId, ownsCosmetic } from "../../core/models/cosmetics.config";
import { UiSpriteComponent } from "../../shared/basic/ui-sprite.component";
import { UIPanelComponent } from "../../shared/basic/ui-panel.component";
import { UIBottomNavComponent } from "../../shared/components/ui-bottom-nav.component";
import { UIHeaderComponent } from "../../shared/components/ui-header.component";
import { LanguageService } from "../../core/services/app/i18n/language.service";

@Component({
  selector: "app-inventory",
  standalone: true,
  imports: [
    CommonModule,
    IonHeader,
    IonToolbar,
    UIHeaderComponent,
    IonContent,
    IonFooter,
    UIBottomNavComponent,
    UiSpriteComponent,
    UIPanelComponent,
  ],
  template: `<ion-header
      ><ion-toolbar
        ><ui-header
          [title]="i18n.t('inventory')"
          backPath="/hub" /></ion-toolbar></ion-header
    ><ion-content
      ><main class="screen action-page">
        <section class="owned-cosmetics" aria-labelledby="owned-cosmetics-title">
          <h2 id="owned-cosmetics-title">{{ i18n.t('visualMusicThemes') }}</h2>
          @if (ownedCosmetics().length) {
            <div class="cosmetic-grid">
              @for (cosmetic of ownedCosmetics(); track cosmetic.id) {
                <article class="action-box cosmetic-box">
                  <ui-sprite class="action-box__bg" [frame]="{ name: 'card-forge-banner', effect: 'none' }" />
                  @if (cosmetic.category === 'visual') { <img class="cosmetic-box__preview" [src]="cosmetic.preview" alt="" /> }
                  @else { <ui-sprite class="cosmetic-box__icon" [frame]="{ name: 'icon-music_on-s2', effect: 'none' }" /> }
                  <small>{{ cosmetic.category === 'visual' ? i18n.t('visual') : i18n.t('musicCategory') }}</small>
                  <strong>{{ cosmetic.label }}</strong>
                  <span class="cosmetic-box__status">{{ i18n.t('purchased') }}</span>
                </article>
              }
            </div>
          } @else { <p>{{ i18n.t('noPurchasedThemes') }}</p> }
        </section>
        <h2>{{ i18n.t('gameActions') }}</h2>
        <section class="action-grid">
          @for (action of actions(); track action.id) {
            <article
              class="action-box"
              [class.empty]="quantity(action.id) === 0"
              (click)="open(action)">
              <ui-sprite
                class="action-box__bg"
                [frame]="{
                  name: 'card-lunar-banner',
                  effect: 'none',
                }" /><ui-sprite
                class="action-box__icon"
                [frame]="{ name: action.icon, effect: 'none' }" /><b>×{{ quantity(action.id) }}</b>
            </article>
          }
        </section>
      </main>
      @if (selected(); as action) {
        <div class="action-modal" (click)="close()">
          <ui-panel
            variant="dark"
            styleClass="action-detail"
            (click)="$event.stopPropagation()"
            ><button
              class="action-detail__close"
              type="button"
              [attr.aria-label]="i18n.t('closeActionDetails')"
              (click)="close()"><ui-sprite [frame]="{ name: 'icon-close', effect: 'none' }" /></button
            ><div class="action-detail__title">
              <ui-sprite class="action-detail__icon" [frame]="{ name: action.icon, effect: 'none' }" />
              <h2>{{ i18n.t('action.' + action.id + '.label', action.label) }}</h2>
            </div>
            <p>{{ i18n.t('action.' + action.id + '.description', action.description) }}</p>
            <h3>{{ i18n.t('tutorial') }}</h3>
            <p>{{ i18n.t('action.' + action.id + '.tutorial', action.tutorial) }}</p>
            </ui-panel
          >
        </div>
      }</ion-content
    ><ion-footer
      ><ion-toolbar><ui-bottom-nav /></ion-toolbar
    ></ion-footer>`,
  styles: [
    `
      .action-page {
        padding: 18px;
        color: #f7e9c7;
      }
      .action-page > p {
        color: #ffdf70;
        font-weight: 800;
      }
      .action-page h2 { margin: 16px 0 12px; color: #ffe8a0; font-size: 1.15rem; }
      .owned-cosmetics h2 { margin: 18px 0 12px; }
      .owned-cosmetics p { color: #cbd9d5; font-size: .85rem; }
      .cosmetic-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
      .cosmetic-box { min-height: 220px; padding: 24px 14px 15px; cursor: default; }
      .cosmetic-box__preview, .cosmetic-box__icon { display: block; width: 62px; height: 62px; margin: 35px auto 10px; }
      .cosmetic-box__preview { border: 2px solid #c9a754; border-radius: 50%; object-fit: cover; }
      .cosmetic-box small, .cosmetic-box strong { display: block; margin-top: 8px; }
      .cosmetic-box small { color: #d8e8df; }
      .cosmetic-box strong { color: #fff3ae; font-size: .9rem; line-height: 1.15; }
      .cosmetic-box__status { display: inline-block; margin-top: 12px; padding: 8px 10px; border: 1px solid #ffe17d; border-radius: 8px; background: #825018; color: #fff5c4; font-size: .76rem; font-weight: 800; }
      .action-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
      }
      .action-box {
        position: relative;
        min-height: 220px;
        overflow: hidden;
        padding: 24px 14px 15px;
        text-align: center;
        cursor: pointer;
        isolation: isolate;
      }
      .action-box__bg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        z-index: -1;
        opacity: .98;
      }
      .action-box__icon {
        width: 62px;
        height: 62px;
        margin: 35px auto 25px;
      }
      .action-box strong {
        display: block;
        margin-top: 10px;
        color: #fff3ae;
      }
      .action-box b {
        display: block;
        margin-top: 8px;
        color: #ffdf70;
        font-size: 1.25rem;
      }
      .action-box.empty {
        opacity: 0.42;
      }
      .action-modal {
        position: fixed;
        inset: 0;
        z-index: 100;
        background: #061014bb;
        display: grid;
        place-items: center;
        padding: 22px;
      }
      .action-detail {
        position: relative;
        max-width: 390px;
        text-align: center;
      }
      .action-detail__title {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        margin: 0 34px 14px;
      }
      .action-detail__icon {
        flex: 0 0 46px;
        width: 46px;
        height: 46px;
      }
      .action-detail h2 {
        margin: 0;
        color: #fff0a6;
      }
      .action-detail h3 {
        color: #ffdb72;
      }
      .action-detail button {
        margin-top: 12px;
        border: 1px solid #ffe17d;
        border-radius: 8px;
        padding: 8px 10px;
        background: #825018;
        color: #fff5c4;
        font-weight: 800;
      }
      .action-detail__close {
        position: absolute;
        left: 10px;
        top: 8px;
        display: grid;
        place-items: center;
        width: 34px;
        height: 34px;
        padding: 4px !important;
        background: transparent !important;
        border: 0 !important;
      }
      .action-detail__close ui-sprite {
        width: 26px;
        height: 26px;
      }
      @media (max-width: 360px) {
        .action-grid {
          grid-template-columns: 1fr;
        }
        .cosmetic-grid { grid-template-columns: 1fr; }
      }
    `,
  ],
})
export class InventoryPage {
  readonly i18n = inject(LanguageService);
  readonly state = inject(GameStateService);
  readonly actions = computed(() =>
    RDN_ACTION_IDS.map((id) => RDN_ACTION_CATALOG[id]),
  );
  readonly ownedCosmetics = computed(() => COSMETIC_ITEMS.filter((item) => this.ownsCosmetic(item.id)));
  readonly selected = signal<RdnActionDefinition | null>(null);
  quantity(id: RdnActionId): number {
    return this.state.inventoryActions()[id] ?? 0;
  }
  ownsCosmetic(id: CosmeticId): boolean { return ownsCosmetic(this.state.progress(), id); }
  open(action: RdnActionDefinition): void {
    this.selected.set(action);
  }
  close(): void {
    this.selected.set(null);
  }
}
