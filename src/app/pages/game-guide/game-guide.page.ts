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
                  <marker id="gear-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#7edbff" /></marker>
                  <marker id="impulse-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#d7f0ff" /></marker>
                  <marker id="active-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#104fc5" /></marker>
                  <marker id="next-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#ffe47a" /></marker>
                  <marker id="ring-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker>
                  <marker id="fixed-ring-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker>
                  <marker id="queue-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker>
                </defs>
                <path class="ring-arrow" d="M 82 425 L 152 441" marker-end="url(#fixed-ring-arrow)" />
                <path class="ring-arrow" d="M 488 584 L 571 584" marker-end="url(#ring-arrow)" />
                <path class="gear-arrow" d="M 130 583 C 186 493 249 459 320 447" marker-end="url(#gear-arrow)" />
                <path class="active-arrow" d="M 338 758 L 468 965" marker-end="url(#active-arrow)" />
                <path class="impulse-arrow" d="M 457 688 L 357 688" marker-end="url(#impulse-arrow)" />
                <path class="next-arrow" d="M 186 690 L 86 650" marker-end="url(#next-arrow)" />
                <path class="queue-arrow" d="M 451 485 L 343 585" marker-end="url(#queue-arrow)" />
              </svg>
              <span class="media-marker split-marker" style="--x: 9%; --y: 28%" aria-hidden="true">1a</span>
              <span class="media-marker split-marker" style="--x: 72%; --y: 39%" aria-hidden="true">1b</span>
              <span class="media-marker" style="--x: 33%; --y: 39%" aria-hidden="true">2</span>
              <span class="media-marker" style="--x: 55%; --y: 66%" aria-hidden="true">3</span>
              <span class="media-marker" style="--x: 73%; --y: 50%" aria-hidden="true">4</span>
              <span class="media-marker next-flow-marker" style="--x: 27%; --y: 53%" aria-hidden="true">5</span>
              <span class="media-marker" style="--x: 66%; --y: 32%" aria-hidden="true">6</span>
            </div></div>
            <figcaption class="media-legend">
              <span><b>1a</b> {{ i18n.t('tutorialWizardFixedRingTitle') }}</span>
              <span><b>1b</b> {{ i18n.t('tutorialWizardGoalGemsTitle') }}</span>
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
              <svg class="media-arrows" viewBox="0 0 669 1389" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="gem-effect-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker></defs><path class="ring-arrow" d="M 210 480 L 210 480 120 530" marker-end="url(#gem-effect-arrow)" /></svg>
              <span class="media-marker" style="--x: 30%; --y: 32%" aria-hidden="true">1</span>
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
                  <marker id="link-flow-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#66f5a1" /></marker>
                  <marker id="link-operation-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker>
                  <marker id="link-transfer-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#7edbff" /></marker>
                </defs>
                <path class="gear-arrow" d="M 385 600 L 385 600 529 500" marker-end="url(#link-flow-arrow)" />
                <path class="ring-arrow" d="M 488 430 C 523 454 548 481 560 498" marker-end="url(#link-operation-arrow)" />
                <path class="link-transfer-arrow" d="M 631 555 C 643 627 660 653 627 762" marker-end="url(#link-transfer-arrow)" />
                <path class="ring-arrow" d="M 470 690 L 525 675 572 666" marker-end="url(#link-operation-arrow)" />
                <path class="ring-arrow" d="M 470 850 C 500 835 530 819 550 810" marker-end="url(#link-operation-arrow)" />
              </svg>
              <span class="media-marker" style="--x: 62%; --y: 38%" aria-hidden="true">1</span>
              <span class="media-marker" style="--x: 72%; --y: 30%" aria-hidden="true">2</span>
              <span class="media-marker" style="--x: 92%; --y: 42%" aria-hidden="true">3</span>
              <span class="media-marker" style="--x: 70%; --y: 51%" aria-hidden="true">4</span>
              <span class="media-marker" style="--x: 70%; --y: 63%" aria-hidden="true">5</span>
            </div></div>
            <figcaption class="media-legend">
              <span><b>1</b> {{ i18n.t('tutorialLinkFlowTitle') }}</span>
              <span><b>2</b> {{ i18n.t('tutorialLinkFirstTitle') }}</span>
              <span><b>3</b> {{ i18n.t('tutorialLinkTransferTitle') }}</span>
              <span><b>4</b> {{ i18n.t('tutorialLinkIconTitle') }}</span>
              <span><b>5</b> {{ i18n.t('tutorialLinkTargetTitle') }}</span>
            </figcaption>
          </figure>
          <figure class="guide-figure">
            <div class="media-crop media-crop--chain"><div class="annotated-media">
              <img src="assets/tutorial/partita_link_chain.png" [alt]="i18n.t('tutorialImageExample')" loading="lazy" />
              <svg class="media-arrows" viewBox="0 0 461 757" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <marker id="chain-flow-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#66f5a1" /></marker>
                  <marker id="chain-operation-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker>
                  <marker id="chain-transfer-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#7edbff" /></marker>
                </defs>
                <path class="gear-arrow" d="M 225 348 L 225 219" marker-end="url(#chain-flow-arrow)" />
                <path class="ring-arrow" d="M 116 205 C 150 190 181 182 194 182" marker-end="url(#chain-operation-arrow)" />
                <path class="chain-arrow" d="M 268 195 C 346 206 392 278 413 347" marker-end="url(#chain-transfer-arrow)" />
                <path class="ring-arrow" d="M 285 334 C 308 315 328 286 337 277" marker-end="url(#chain-operation-arrow)" />
                <path class="ring-arrow" d="M 309 462 C 356 449 395 416 411 400" marker-end="url(#chain-operation-arrow)" />
              </svg>
              <span class="media-marker" style="--x: 41%; --y: 46%" aria-hidden="true">1</span>
              <span class="media-marker" style="--x: 25%; --y: 27%" aria-hidden="true">2</span>
              <span class="media-marker" style="--x: 62%; --y: 26%" aria-hidden="true">3</span>
              <span class="media-marker" style="--x: 61%; --y: 44%" aria-hidden="true">4</span>
              <span class="media-marker" style="--x: 63%; --y: 61%" aria-hidden="true">5</span>
            </div></div>
            <figcaption class="media-legend">
              <span><b>1</b> {{ i18n.t('tutorialLinkFlowTitle') }}</span>
              <span><b>2</b> {{ i18n.t('tutorialChainOriginTitle') }}</span>
              <span><b>3</b> {{ i18n.t('tutorialChainUnlockTitle') }}</span>
              <span><b>4</b> {{ i18n.t('tutorialChainIconTitle') }}</span>
              <span><b>5</b> {{ i18n.t('tutorialChainTargetTitle') }}</span>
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
              <svg class="media-arrows" viewBox="0 0 646 1080" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <marker id="area-flow-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#66f5a1" /></marker>
                  <marker id="area-point-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker>
                  <marker id="area-target-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#7edbff" /></marker>
                </defs>
                <path class="gear-arrow" d="M 350 700 C 400 733 460 777 510 802" marker-end="url(#area-flow-arrow)" />
                <path class="ring-arrow" d="M 527 692 C 548 720 556 747 558 774" marker-end="url(#area-point-arrow)" />
                <path class="ring-arrow" d="M 560 990 L 560 990 590 873" marker-end="url(#area-point-arrow)" />
                <path class="area-transfer-arrow" d="M 585 783 C 619 716 620 628 582 587" marker-end="url(#area-target-arrow)" />
                <path class="area-transfer-arrow" d="M 538 868 C 482 933 416 967 358 970" marker-end="url(#area-target-arrow)" />
                <path class="ring-arrow" d="M 449 519 C 476 525 492 539 511 550" marker-end="url(#area-point-arrow)" />
                <path class="ring-arrow" d="M 232 914 C 246 931 262 947 278 956" marker-end="url(#area-point-arrow)" />
              </svg>
              <span class="media-marker" style="--x: 58%; --y: 66%" aria-hidden="true">1</span>
              <span class="media-marker" style="--x: 81%; --y: 64%" aria-hidden="true">2</span>
              <span class="media-marker" style="--x: 94%; --y: 91%" aria-hidden="true">3</span>
              <span class="media-marker" style="--x: 69%; --y: 48%" aria-hidden="true">5</span>
              <span class="media-marker" style="--x: 36%; --y: 85%" aria-hidden="true">5</span>
            </div></div>
            <figcaption class="media-legend">
              <span><b>1</b> {{ i18n.t('tutorialAreaFlowTitle') }}</span>
              <span><b>2</b> {{ i18n.t('tutorialAreaZeroTitle') }}</span>
              <span><b>3</b> {{ i18n.t('tutorialAreaPositionTitle') }}</span>
              <span><b>5</b> {{ i18n.t('tutorialAreaTargetsTitle') }}</span>
            </figcaption>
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
      .media-crop--link { aspect-ratio: 666 / 730; --crop-top: -35%; --source-ratio: 666 / 1354; }
      .media-crop--chain { aspect-ratio: 461 / 505; --crop-top: -22.77%; --source-ratio: 461 / 757; }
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
      .gear-arrow, .link-transfer-arrow, .chain-arrow, .area-transfer-arrow { stroke: #7edbff; stroke-dasharray: 14 9; }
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
      .split-marker { font-size: 12px; }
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
