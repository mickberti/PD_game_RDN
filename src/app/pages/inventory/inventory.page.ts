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
          title="Inventario"
          backPath="/hub" /></ion-toolbar></ion-header
    ><ion-content
      ><main class="screen action-page">
        <section class="owned-cosmetics" aria-labelledby="owned-cosmetics-title">
          <h2 id="owned-cosmetics-title">Temi acquistati</h2>
          @if (ownedCosmetics().length) {
            <div class="owned-cosmetics__grid">
              @for (cosmetic of ownedCosmetics(); track cosmetic.id) {
                <article class="owned-cosmetics__item">
                  @if (cosmetic.category === 'visual') { <img [src]="cosmetic.preview" alt="" /> }
                  @else { <span class="owned-cosmetics__music" aria-hidden="true">♫</span> }
                  <strong>{{ cosmetic.label }}</strong><small>ACQUISTATO</small>
                </article>
              }
            </div>
          } @else { <p>Nessun tema acquistato. Il set grafico 1 e Dark Classic sono disponibili gratuitamente.</p> }
        </section>
        <h2>Azioni di gioco</h2>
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
              aria-label="Chiudi dettagli azione"
              (click)="close()"><ui-sprite [frame]="{ name: 'icon-close', effect: 'none' }" /></button
            ><div class="action-detail__title">
              <ui-sprite class="action-detail__icon" [frame]="{ name: action.icon, effect: 'none' }" />
              <h2>{{ action.label }}</h2>
            </div>
            <p>{{ action.description }}</p>
            <h3>Tutorial</h3>
            <p>{{ action.tutorial }}</p>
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
      .owned-cosmetics { padding: 16px; border: 1px solid #c9a754; border-radius: 16px; background: linear-gradient(145deg, #102c31, #1f1b35); }
      .owned-cosmetics h2 { margin: 0 0 12px; }
      .owned-cosmetics p { color: #cbd9d5; font-size: .85rem; }
      .owned-cosmetics__grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      .owned-cosmetics__item { display: grid; gap: 5px; place-items: center; padding: 10px; border: 1px solid #64868a; border-radius: 10px; background: #091b23; text-align: center; }
      .owned-cosmetics__item img { width: 100%; height: 66px; object-fit: cover; border-radius: 6px; }
      .owned-cosmetics__music { display: grid; place-items: center; width: 100%; height: 66px; color: #ffdc7f; background: radial-gradient(circle, #76532b, #192c3b); font-size: 2.7rem; }
      .owned-cosmetics__item small { color: #e5c773; font-size: .68rem; }
      .action-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
      }
      .action-box {
        position: relative;
        min-height: 190px;
        overflow: hidden;
        padding: 26px 14px 15px;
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
      }
      .action-box__icon {
        width: 66px;
        height: 66px;
        margin: 35px auto 21px;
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
        .owned-cosmetics__grid { grid-template-columns: 1fr; }
      }
    `,
  ],
})
export class InventoryPage {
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
