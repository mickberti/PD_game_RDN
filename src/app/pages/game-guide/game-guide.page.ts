import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import {
  IonContent,
  IonFooter,
  IonHeader,
  IonToolbar,
} from "@ionic/angular/standalone";
import { EffectScope } from "../../core/game/phaser/effects/effects.models";
import {
  EffectTutorialDefinition,
  effectTutorialsForScope,
} from "../../core/game/phaser/effects/effect-tutorial.config";
import { UIBottomNavComponent } from "../../shared/components/ui-bottom-nav.component";
import { UIHeaderComponent } from "../../shared/components/ui-header.component";
import { UiSpriteComponent } from "../../shared/basic/ui-sprite.component";
import { RDN_ACTION_CATALOG } from "../../core/game/phaser/config/rdn-actions.config";
import { LanguageService } from "../../core/services/app/i18n/language.service";

interface GuideMode {
  title: string;
  subtitle: string;
  description: string;
}

@Component({
  selector: "app-game-guide",
  standalone: true,
  imports: [
    IonContent,
    IonFooter,
    IonHeader,
    IonToolbar,
    UIHeaderComponent,
    UIBottomNavComponent,
    UiSpriteComponent,
  ],
  template: `
    <ion-header
      ><ion-toolbar
        ><ui-header
          [title]="i18n.t('gameGuide')"
          backPath="/hub"></ui-header></ion-toolbar
    ></ion-header>
    <ion-content>
      <main class="guide">
        <section class="hero">
          <img
            class="game-logo"
            src="assets/ui/fantasy_bg/Gearithm_title.png"
            alt="Gearithm: The Zero Mechanism" />
          <p class="game-subtitle">The Zero Mechanism</p>
          <p class="eyebrow">{{ i18n.t('guideComplete') }}</p>
          <h1>{{ i18n.t('guideHeroTitle') }}</h1>
          <p>{{ i18n.t('guideIntro') }}</p>
          <nav [attr.aria-label]="i18n.t('guideSections')">
            <a href="#gioco">{{ i18n.t('game') }}</a><a href="#gemme">{{ i18n.t('gemEffects') }}</a
            ><a href="#azioni">{{ i18n.t('actions') }}</a><a href="#link">{{ i18n.t('linkEffects') }}</a
            ><a href="#area">{{ i18n.t('areaEffects') }}</a><a href="#modalita">{{ i18n.t('modes') }}</a>
          </nav>
        </section>

        <section id="gioco" class="guide-section">
          <p class="eyebrow">01 · {{ i18n.t('game') }}</p>
          <h2>{{ i18n.t('rulesGoal') }}</h2>
          <div class="rule-grid">
            <article>
              <strong>1. {{ i18n.t('ring') }}</strong>
              <p>{{ i18n.t('tutorialWizardFixedRingRule') }}</p>
              <p>{{ i18n.t('ringRule') }}</p>
            </article>
            <article>
              <strong>2. {{ i18n.t('gear') }}</strong>
              <p>{{ i18n.t('gearRule') }}</p>
              <p>{{ i18n.t('gearQueueRule') }}</p>
            </article>
            <article>
              <strong>3. {{ i18n.t('flows') }}</strong>
              <p>{{ i18n.t('flowsRule') }}</p>
            </article>
            <article>
              <strong>4. {{ i18n.t('impulse') }}</strong>
              <p>{{ i18n.t('impulseRule') }}</p>
            </article>
          </div>
          <figure class="guide-figure">
            <div class="media-crop media-crop--board"><div class="annotated-media">
              <img src="assets/tutorial/core-gameplay.jpg" [alt]="i18n.t('guideImageGameAlt')" loading="lazy" />
              <svg class="media-arrows" viewBox="0 0 669 1389" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <marker id="gear-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#66f5a1" /></marker>
                  <marker id="impulse-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#d7f0ff" /></marker>
                  <marker id="active-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#104fc5" /></marker>
                  <marker id="next-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#ffe47a" /></marker>
                  <marker id="ring-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker>
                  <marker id="queue-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker>
                </defs>
                <path class="ring-arrow" d="M 518 584 L 551 584" marker-end="url(#ring-arrow)" />
                <path class="gear-arrow" d="M 130 583 C 186 493 249 459 320 447" marker-end="url(#gear-arrow)" />
                <path class="impulse-arrow" d="M 457 688 C 430 686 406 685 388 684" marker-end="url(#impulse-arrow)" />
                <path class="active-arrow" d="M 338 758 C 338 755 380 840 420 954" marker-end="url(#active-arrow)" />
                <path class="next-arrow" d="M 166 690 C 129 685 104 680 76 676" marker-end="url(#next-arrow)" />
                <path class="queue-arrow" d="M 451 525 L 343 585" marker-end="url(#queue-arrow)" />
              </svg>
              <span class="media-marker" style="--x: 74%; --y: 42%" aria-hidden="true">1</span>
              <span class="media-marker" style="--x: 36%; --y: 39%" aria-hidden="true">2</span>
              <span class="media-marker" style="--x: 55%; --y: 66%" aria-hidden="true">3</span>
              <span class="media-marker" style="--x: 61%; --y: 46%" aria-hidden="true">4</span>
              <span class="media-marker next-flow-marker" style="--x: 18%; --y: 53%" aria-hidden="true">5</span>
              <span class="media-marker" style="--x: 74%; --y: 37%" aria-hidden="true">6</span>
            </div></div>
            <figcaption class="media-legend">
              <span><b>1</b> {{ i18n.t('ring') }}</span>
              <span><b>2</b> {{ i18n.t('gear') }}</span>
              <span><b>3</b> {{ i18n.t('currentFlow') }}</span>
              <span><b>4</b> {{ i18n.t('impulse') }}</span>
              <span><b>5</b> {{ i18n.t('nextFlow') }}</span>
              <span><b>6</b> {{ i18n.t('tutorialWizardQueues') }}</span>
            </figcaption>
          </figure>
        </section>

        <section id="gemme" class="guide-section">
          <p class="eyebrow">02 · {{ i18n.t('gemEffects') }}</p>
          <h2>{{ i18n.t('effectsOnGem') }}</h2>
          <p class="section-lead">{{ i18n.t('gemEffectsIntro') }}</p>
          <div class="effect-grid">
            @for (effect of gemEffects; track effect.id) {
              <article class="effect-card" [style.--icon-color]="effect.color">
                <ui-sprite
                  class="effect-icon"
                  [atlasSource]="tutorialAtlas(effect)"
                  [frame]="{ name: effect.iconFrame, effect: 'none' }"
                  [allowUpscale]="true"
                  [showScale]="false" />
                <div>
                  <h3>{{ i18n.t('tutorial.' + effect.id + '.title', effect.title) }}</h3>
                  <p>{{ i18n.t('tutorial.' + effect.id + '.summary', effect.summary) }}</p>
                  <p><b>{{ i18n.t('whatItDoes') }}:</b> {{ i18n.t('tutorial.' + effect.id + '.behavior', effect.behavior) }}</p>
                  <p><b>{{ i18n.t('howToHandle') }}:</b> {{ i18n.t('tutorial.' + effect.id + '.strategy', effect.strategy) }}</p>
                </div>
              </article>
            }
          </div>
          <figure class="guide-figure">
            <div class="media-crop media-crop--board"><div class="annotated-media">
              <img src="assets/tutorial/gem-effects.jpg" [alt]="i18n.t('guideImageGemAlt')" loading="lazy" />
              <span class="media-marker" style="--x: 21%; --y: 42%" aria-hidden="true">1</span>
            </div></div>
            <figcaption class="media-legend">
              <span><b>1</b> {{ i18n.t('effectsOnGem') }}</span>
            </figcaption>
          </figure>
        </section>

        <section id="azioni" class="guide-section">
          <p class="eyebrow">03 · {{ i18n.t('userActions') }}</p>
          <h2>{{ i18n.t('specialTools') }}</h2>
          <p class="section-lead">{{ i18n.t('actionsIntro') }}</p>
          <div class="action-grid">
            @for (action of actions; track action.id) {
              <article>
                <ui-sprite
                  class="action-icon"
                  [atlasSource]="actionAtlas(action.icon)"
                  [frame]="{ name: action.icon, effect: 'none' }"
                  [allowUpscale]="true"
                  [showScale]="false" />
                <div>
                  <h3>{{ i18n.t('action.' + action.id + '.label', action.label) }}</h3>
                  <p>{{ i18n.t('action.' + action.id + '.description', action.description) }}</p>
                </div>
              </article>
            }
          </div>
          <figure class="guide-figure">
            <div class="media-crop media-crop--actions"><div class="annotated-media">
              <img src="assets/tutorial/game-actions.jpg" [alt]="i18n.t('guideImageActionsAlt')" loading="lazy" />
              <span class="media-marker" style="--x: 50%; --y: 86%" aria-hidden="true">1</span>
              <span class="media-marker" style="--x: 50%; --y: 49%" aria-hidden="true">2</span>
            </div></div>
            <figcaption class="media-legend">
              <span><b>1</b> {{ i18n.t('specialTools') }}</span>
              <span><b>2</b> {{ i18n.t('impulse') }}</span>
            </figcaption>
          </figure>
        </section>

        <section id="link" class="guide-section">
          <p class="eyebrow">04 · {{ i18n.t('linkEffects') }}</p>
          <h2>{{ i18n.t('connectionsChains') }}</h2>
          <p class="section-lead">{{ i18n.t('linkEffectsIntro') }}</p>
          <div class="effect-grid">
            @for (effect of linkEffects; track effect.id) {
              <article class="effect-card" [style.--icon-color]="effect.color">
                <ui-sprite
                  class="effect-icon"
                  [atlasSource]="tutorialAtlas(effect)"
                  [frame]="{ name: effect.iconFrame, effect: 'none' }"
                  [allowUpscale]="true"
                  [showScale]="false" />
                <div>
                  <h3>{{ i18n.t('tutorial.' + effect.id + '.title', effect.title) }}</h3>
                  <p>{{ i18n.t('tutorial.' + effect.id + '.summary', effect.summary) }}</p>
                  <p><b>{{ i18n.t('whatItDoes') }}:</b> {{ i18n.t('tutorial.' + effect.id + '.behavior', effect.behavior) }}</p>
                  <p><b>{{ i18n.t('howToHandle') }}:</b> {{ i18n.t('tutorial.' + effect.id + '.strategy', effect.strategy) }}</p>
                </div>
              </article>
            }
          </div>
          <figure class="guide-figure">
            <div class="media-crop media-crop--link"><div class="annotated-media">
              <img src="assets/tutorial/link-flow.jpg" [alt]="i18n.t('guideImageLinkAlt')" loading="lazy" />
              <svg class="media-arrows" viewBox="0 0 666 1354" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <marker id="link-active-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#104fc5" /></marker>
                  <marker id="link-next-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#ffe47a" /></marker>
                </defs>
                <path class="active-arrow" d="M 404 572 C 470 535 540 508 557 495" marker-end="url(#link-active-arrow)" />
                <path class="active-arrow" d="M 593 554 C 604 643 597 705 580 776" marker-end="url(#link-active-arrow)" />
                <path class="next-arrow" d="M 201 681 C 159 700 121 720 96 734" marker-end="url(#link-next-arrow)" />
              </svg>
              <span class="media-marker" style="--x: 65%; --y: 36%" aria-hidden="true">1</span>
              <span class="media-marker" style="--x: 82%; --y: 49%" aria-hidden="true">2</span>
              <span class="media-marker next-flow-marker" style="--x: 21%; --y: 49%" aria-hidden="true">3</span>
            </div></div>
            <figcaption class="media-legend">
              <span><b>1</b> {{ i18n.t('linkEffects') }}</span>
              <span><b>2</b> {{ i18n.t('currentFlow') }}</span>
              <span><b>3</b> {{ i18n.t('nextFlow') }}</span>
            </figcaption>
          </figure>
        </section>

        <section id="area" class="guide-section">
          <p class="eyebrow">05 · {{ i18n.t('areaEffects') }}</p>
          <h2>{{ i18n.t('multiGemEffects') }}</h2>
          <div class="effect-grid">
            @for (effect of areaEffects; track effect.id) {
              <article class="effect-card" [style.--icon-color]="effect.color">
                <ui-sprite
                  class="effect-icon"
                  [atlasSource]="tutorialAtlas(effect)"
                  [frame]="{ name: effect.iconFrame, effect: 'none' }"
                  [allowUpscale]="true"
                  [showScale]="false" />
                <div>
                  <h3>{{ i18n.t('tutorial.' + effect.id + '.title', effect.title) }}</h3>
                  <p>{{ i18n.t('tutorial.' + effect.id + '.summary', effect.summary) }}</p>
                  <p><b>{{ i18n.t('whatItDoes') }}:</b> {{ i18n.t('tutorial.' + effect.id + '.behavior', effect.behavior) }}</p>
                  <p><b>{{ i18n.t('howToHandle') }}:</b> {{ i18n.t('tutorial.' + effect.id + '.strategy', effect.strategy) }}</p>
                </div>
              </article>
            }
          </div>
          <figure class="guide-figure">
            <div class="media-crop media-crop--area"><div class="annotated-media">
              <img src="assets/tutorial/area-effect.png" [alt]="i18n.t('tutorialImageExample')" loading="lazy" />
              <svg class="media-arrows" viewBox="0 0 646 1080" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="area-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker></defs><path class="ring-arrow" d="M 462 478 C 491 498 516 518 538 540" marker-end="url(#area-arrow)" /></svg>
              <span class="media-marker" style="--x: 72%; --y: 44%" aria-hidden="true">1</span>
            </div></div>
            <figcaption class="media-legend"><span><b>1</b> {{ i18n.t('areaEffects') }}</span></figcaption>
          </figure>
        </section>

        <section id="modalita" class="guide-section">
          <p class="eyebrow">06 · {{ i18n.t('gameModes') }}</p>
          <h2>{{ i18n.t('chooseChallenge') }}</h2>
          <div class="mode-grid">
            @for (mode of modes; track mode.title) {
              <article>
                <span>{{ i18n.t('guideMode.' + mode.title + '.subtitle', mode.subtitle) }}</span>
                <h3>{{ i18n.t('guideMode.' + mode.title + '.title', mode.title) }}</h3>
                <p>{{ i18n.t('guideMode.' + mode.title + '.description', mode.description) }}</p>
              </article>
            }
          </div>
          <figure class="guide-figure">
            <div class="annotated-media">
              <img src="assets/tutorial/game-modes.jpg" [alt]="i18n.t('guideImageModesAlt')" loading="lazy" />
              <span class="media-marker" style="--x: 75%; --y: 25%" aria-hidden="true">1</span>
              <span class="media-marker" style="--x: 75%; --y: 75%" aria-hidden="true">2</span>
            </div>
            <figcaption class="media-legend">
              <span><b>1</b> {{ i18n.t('guideMode.Avventura.title') }}</span>
              <span><b>2</b> {{ i18n.t('guideMode.Free.title') }}</span>
            </figcaption>
          </figure>
        </section>
      </main>
    </ion-content>
    <ion-footer
      ><ion-toolbar><ui-bottom-nav /></ion-toolbar
    ></ion-footer>
  `,
  styles: [
    `
      .guide {
        max-width: 980px;
        margin: auto;
        padding: 18px 16px 42px;
        color: #f1ead9;
      }
      .hero,
      .guide-section {
        border-style: solid;
        border-width: 34px 30px 46px;
        border-image-source: url("/assets/ui/fantasy_bg/panel/panel2-set1.png");
        border-image-slice: 180 fill;
        border-image-width: 76px;
        border-image-repeat: stretch;
        padding: 0 4px;
        margin-bottom: 18px;
      }
      .hero {
        border-image-source: url("/assets/ui/fantasy_bg/panel/panel2-set2.png");
      }
      .game-logo {
        display: block;
        width: min(100%, 460px);
        height: auto;
        margin: 0 auto 12px;
        filter: drop-shadow(0 6px 8px rgba(0, 0, 0, 0.42));
      }
      .game-subtitle {
        margin: -8px 0 18px;
        color: #f1cc6c;
        font-size: clamp(14px, 3.5vw, 20px);
        font-weight: 800;
        letter-spacing: 0.12em;
        text-align: center;
        text-shadow: 0 3px 5px rgba(0, 0, 0, 0.55);
      }
      h1,
      h2,
      h3,
      p {
        margin-top: 0;
      }
      .hero h1 {
        font-size: clamp(28px, 6vw, 44px);
        margin-bottom: 10px;
      }
      .hero p {
        line-height: 1.55;
        color: #ddd4bd;
      }
      .eyebrow {
        font-size: 12px;
        letter-spacing: 0.14em;
        color: #f1cc6c;
        font-weight: 700;
      }
      .hero nav {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 20px;
      }
      .hero a {
        color: #d9f5c9;
        text-decoration: none;
        border: 1px solid #57865e;
        border-radius: 999px;
        padding: 8px 12px;
        font-size: 13px;
      }
      .guide-section h2 {
        font-size: 26px;
        color: #fff0b6;
      }
      .section-lead {
        line-height: 1.5;
        color: #d8d0ba;
      }
      .rule-grid,
      .mode-grid,
      .effect-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      .rule-grid article,
      .mode-grid article,
      .effect-card,
      .action-grid article {
        background: rgba(8, 17, 12, 0.62);
        border: 1px solid rgba(127, 157, 105, 0.52);
        border-radius: 12px;
        padding: 14px;
      }
      .rule-grid strong {
        color: #aaf1b2;
      }
      .rule-grid p,
      .mode-grid p {
        margin: 8px 0 0;
        line-height: 1.45;
        color: #d6cfba;
      }
      .mode-grid span {
        font-size: 11px;
        letter-spacing: 0.1em;
        color: #f1cc6c;
      }
      .mode-grid h3 {
        font-size: 19px;
        margin: 7px 0;
      }
      .effect-card,
      .action-grid article {
        display: flex;
        gap: 12px;
      }
      .effect-card h3 {
        margin-bottom: 7px;
        color: var(--icon-color);
        font-size: 18px;
      }
      .effect-card p,
      .action-grid p {
        margin-bottom: 7px;
        line-height: 1.4;
        color: #d8d0ba;
        font-size: 13px;
      }
      .effect-card b {
        color: #f3e7c8;
      }
      .effect-icon,
      .action-icon {
        flex: 0 0 42px;
        width: 42px;
        height: 42px;
      }
      .effect-icon {
        border-radius: 50%;
        border: 1px solid var(--icon-color);
        box-shadow: 0 0 14px var(--icon-color);
      }
      .action-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      .action-grid h3 {
        margin: 2px 0 7px;
        color: #f1cc6c;
        font-size: 18px;
      }
      .guide-figure {
        margin-top: 16px;
        margin-left: 0;
        margin-right: 0;
      }
      .annotated-media {
        position: relative;
        width: min(100%, 390px);
        margin: 0 auto;
        border: 1px solid #778b6f;
        border-radius: 12px;
        overflow: hidden;
        background: #0d1612;
      }
      .media-crop { position: relative; width: min(100%, 390px); margin: 0 auto; border: 1px solid #778b6f; border-radius: 12px; overflow: hidden; background: #0d1612; }
      .media-crop--board { aspect-ratio: 669 / 740; --crop-top: -40.54%; --source-ratio: 669 / 1389; }
      .media-crop--actions { aspect-ratio: 669 / 999; --crop-top: -39.04%; --source-ratio: 669 / 1389; }
      .media-crop--link { aspect-ratio: 666 / 730; --crop-top: -41.10%; --source-ratio: 666 / 1354; }
      .media-crop--area { aspect-ratio: 646 / 790; --crop-top: -36.71%; --source-ratio: 646 / 1080; }
      .media-crop .annotated-media { position: absolute; top: var(--crop-top); left: 0; width: 100%; aspect-ratio: var(--source-ratio); margin: 0; border: 0; border-radius: 0; overflow: visible; }
      .annotated-media img {
        display: block;
        width: 100%;
        height: auto;
      }
      .media-arrows {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
      }
      .media-arrows > path {
        fill: none;
        stroke-width: 7;
        stroke-linecap: round;
        stroke-linejoin: round;
        filter: drop-shadow(0 1px 3px #000);
      }
      .gear-arrow { stroke: #66f5a1; stroke-dasharray: 14 9;}
      .ring-arrow, .queue-arrow { stroke: #f1cc6c; }
      .impulse-arrow { stroke: #d7f0ff; }
      .active-arrow { stroke: #104fc5; }
      .next-arrow { stroke: #ffe47a; }
      .media-marker {
        position: absolute;
        left: var(--x);
        top: var(--y);
        transform: translate(-50%, -50%);
        width: 30px;
        height: 30px;
        display: grid;
        place-items: center;
        border: 2px solid #f1cc6c;
        border-radius: 50%;
        background: #10251fe8;
        color: #fff3cd;
        font-size: 16px;
        font-weight: 800;
        box-shadow: 0 0 0 4px #10251f99, 0 0 14px #f1cc6c;
      }
      .next-flow-marker {
        border-color: #ffe47a;
        color: #ffe47a;
      }
      .media-legend {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 8px;
        margin-top: 10px;
      }
      .media-legend span {
        border: 1px solid #778b6f;
        border-radius: 999px;
        padding: 5px 10px;
        background: #0d1612;
        color: #ddd4bd;
        font-size: 13px;
      }
      .media-legend b {
        color: #f1cc6c;
        margin-right: 4px;
      }
      @media (max-width: 620px) {
        .guide {
          padding: 12px;
        }
        .hero,
        .guide-section {
          border-width: 28px 22px 38px;
          border-image-width: 58px;
          padding: 0 2px;
        }
        .rule-grid,
        .mode-grid,
        .effect-grid,
        .action-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GameGuidePage {
  readonly i18n = inject(LanguageService);
  readonly gemEffects = effectTutorialsForScope(EffectScope.GEM).filter((effect) => !effect.id.startsWith("BASIC:"));
  readonly linkEffects = effectTutorialsForScope(EffectScope.LINK);
  readonly areaEffects = effectTutorialsForScope(EffectScope.AREA);
  tutorialAtlas(effect: EffectTutorialDefinition): "effects" | "effect-actions" | undefined {
    return effect.iconTexture === "rdn-effect-actions" ? "effect-actions" : effect.iconTexture === "rdn-effects" ? "effects" : undefined;
  }
  actionAtlas(icon: string): "effects" | "effect-actions" { return icon === "effect-mirror-sign" ? "effects" : "effect-actions"; }
  readonly actions = Object.values(RDN_ACTION_CATALOG);
  readonly modes: readonly GuideMode[] = [
    {
      title: "Avventura",
      subtitle: "PROGRESSIONE",
      description:
        "Affronta livelli preparati, sblocca il successivo e punta a tre stelle usando meno impulsi possibile.",
    },
    {
      title: "Free",
      subtitle: "PARTITA PERSONALIZZATA",
      description:
        "Scegli difficoltà e numero di gemme; puoi decidere se includere gli effetti nella partita.",
    },
  ];
}
