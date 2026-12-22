import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, ViewChild, computed, effect, inject, input, output, signal } from "@angular/core";
import { EffectTutorialDefinition } from "../../core/game/phaser/effects/effect-tutorial.config";
import { LanguageService } from "../../core/services/app/i18n/language.service";
import { UiSpriteComponent } from "../basic/ui-sprite.component";

/** Player-facing tutorial. The board annotations use the coordinates calibrated in the game guide. */
@Component({
  selector: "app-game-tutorial-wizard",
  standalone: true,
  imports: [UiSpriteComponent],
  template: `
    <div class="tutorial-backdrop" role="dialog" aria-modal="true" [attr.aria-label]="i18n.t('tutorialWizardTitle')">
      <section class="tutorial-panel">
        <header>
          <span class="eyebrow">{{ i18n.t('tutorialWizardTitle') }}</span>
          @if (isBasic()) {
            <h2>{{ i18n.t(basicSteps[step()].title) }}</h2>
            <span class="count">{{ step() + 1 }} / {{ basicSteps.length }}</span>
          } @else if (tutorial(); as effect) {
            <h2 class="effect-title">
              <ui-sprite class="header-effect-icon" [style.--icon-color]="effect.color" [atlasSource]="effectAtlas(effect)" [frame]="{ name: effect.iconFrame, effect: 'none' }" [allowUpscale]="true" [showScale]="false" aria-hidden="true" />
              <span>{{ i18n.t('tutorial.' + effect.id + '.title', effect.title) }}</span>
            </h2>
            @if (effectStepCount() > 1) { <span class="count">{{ step() + 1 }} / {{ effectStepCount() }}</span> }
          }
        </header>
        <div class="image-viewport">
          @if (isBasic()) {
            <div class="image-crop board-crop"><div class="annotated-media">
              <img src="assets/tutorial/core-gameplay.jpg" [alt]="i18n.t('guideImageGameAlt')" />
              <svg viewBox="0 0 669 1389" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <marker id="wizard-fixed-ring-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker>
                  <marker id="wizard-ring-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker>
                  <marker id="wizard-gear-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#7edbff" /></marker>
                  <marker id="wizard-active-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#104fc5" /></marker>
                  <marker id="wizard-impulse-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#d7f0ff" /></marker>
                  <marker id="wizard-next-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#ffe47a" /></marker>
                  <marker id="wizard-queue-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker>
                </defs>
                @if (step() >= 0) { <path class="ring-arrow" d="M 82 425 L 152 441" marker-end="url(#wizard-fixed-ring-arrow)" /> }
                @if (step() >= 1) { <path class="ring-arrow" d="M 488 584 L 571 584" marker-end="url(#wizard-ring-arrow)" /> }
                @if (step() >= 2) { <path class="gear-arrow" d="M 130 583 C 186 493 249 459 320 447" marker-end="url(#wizard-gear-arrow)" /> }
                @if (step() >= 3) { <path class="active-arrow" d="M 338 758 L 468 965" marker-end="url(#wizard-active-arrow)" /> }
                @if (step() >= 4) { <path class="impulse-arrow" d="M 457 688 L 357 688" marker-end="url(#wizard-impulse-arrow)" /> }
                @if (step() >= 5) { <path class="next-arrow" d="M 186 690 L 86 650" marker-end="url(#wizard-next-arrow)" /> }
                @if (step() >= 6) { <path class="queue-arrow" d="M 451 485 L 343 585" marker-end="url(#wizard-queue-arrow)" /> }
              </svg>
              @if (step() >= 0) { <span class="marker split-marker" style="--x: 9%; --y: 28%">1a</span> }
              @if (step() >= 1) { <span class="marker split-marker" style="--x: 72%; --y: 39%">1b</span> }
              @if (step() >= 2) { <span class="marker" style="--x: 33%; --y: 39%">2</span> }
              @if (step() >= 3) { <span class="marker" style="--x: 55%; --y: 66%">3</span> }
              @if (step() >= 4) { <span class="marker" style="--x: 73%; --y: 50%">4</span> }
              @if (step() >= 5) { <span class="marker next-marker" style="--x: 27%; --y: 53%">5</span> }
              @if (step() >= 6) { <span class="marker" style="--x: 66%; --y: 32%">6</span> }
            </div></div>
          } @else if (tutorial(); as effect) {
            <div class="image-crop" [class.board-crop]="effect.id.startsWith('GEM:')" [class.link-crop]="effect.id.startsWith('LINK:') && effect.id !== 'LINK:CHAIN'" [class.chain-crop]="effect.id === 'LINK:CHAIN'" [class.area-crop]="effect.id.startsWith('AREA:')"><div class="annotated-media">
              <img class="effect-image" [src]="effectImage(effect.id)" [alt]="i18n.t('tutorialImageExample')" />
              @if (effect.id.startsWith('GEM:')) {
                <svg viewBox="0 0 669 1389" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="wizard-gem-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker></defs><path class="ring-arrow" d="M 210 480 L 210 480 120 530" marker-end="url(#wizard-gem-arrow)" /></svg>
                <span class="marker" style="--x: 30%; --y: 32%">1</span>
              } @else if (effect.id === 'LINK:CHAIN') {
                <svg viewBox="0 0 461 757" preserveAspectRatio="none" aria-hidden="true">
                  <defs>
                    <marker id="wizard-chain-flow-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#66f5a1" /></marker>
                    <marker id="wizard-chain-operation-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker>
                    <marker id="wizard-chain-transfer-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#7edbff" /></marker>
                  </defs>
                  @if (step() >= 0) { <path class="gear-arrow" d="M 225 348 L 225 219" marker-end="url(#wizard-chain-flow-arrow)" /> }
                  @if (step() >= 1) { <path class="ring-arrow" d="M 116 205 C 150 190 181 182 194 182" marker-end="url(#wizard-chain-operation-arrow)" /> }
                  @if (step() >= 2) { <path class="chain-arrow" d="M 268 195 C 346 206 392 278 413 347" marker-end="url(#wizard-chain-transfer-arrow)" /> }
                  @if (step() >= 3) { <path class="ring-arrow" d="M 285 334 C 308 315 328 286 337 277" marker-end="url(#wizard-chain-operation-arrow)" /> }
                  @if (step() >= 4) { <path class="ring-arrow" d="M 309 462 C 356 449 395 416 411 400" marker-end="url(#wizard-chain-operation-arrow)" /> }
                </svg>
                @if (step() >= 0) { <span class="marker" style="--x: 41%; --y: 46%">1</span> }
                @if (step() >= 1) { <span class="marker" style="--x: 25%; --y: 27%">2</span> }
                @if (step() >= 2) { <span class="marker" style="--x: 62%; --y: 26%">3</span> }
                @if (step() >= 3) { <span class="marker" style="--x: 61%; --y: 44%">4</span> }
                @if (step() >= 4) { <span class="marker" style="--x: 63%; --y: 61%">5</span> }
              } @else if (effect.id.startsWith('LINK:')) {
                <svg viewBox="0 0 666 1354" preserveAspectRatio="none" aria-hidden="true">
                  <defs>
                    <marker id="wizard-link-flow-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#66f5a1" /></marker>
                    <marker id="wizard-link-operation-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker>
                    <marker id="wizard-link-transfer-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#7edbff" /></marker>
                  </defs>
                  @if (step() >= 0) { <path class="gear-arrow" d="M 385 600 L 385 600 529 500" marker-end="url(#wizard-link-flow-arrow)" /> }
                  @if (step() >= 1) { <path class="ring-arrow" d="M 488 430 C 523 454 548 481 560 498" marker-end="url(#wizard-link-operation-arrow)" /> }
                  @if (step() >= 2) { <path class="link-transfer-arrow" d="M 631 555 C 643 627 660 653 627 762" marker-end="url(#wizard-link-transfer-arrow)" /> }
                  @if (step() >= 3) { <path class="ring-arrow" d="M 470 690 L 525 675 572 666" marker-end="url(#wizard-link-operation-arrow)" /> }
                  @if (step() >= 4) { <path class="ring-arrow" d="M 470 850 C 500 835 530 819 550 810" marker-end="url(#wizard-link-operation-arrow)" /> }
                </svg>
                @if (step() >= 0) { <span class="marker" style="--x: 62%; --y: 38%">1</span> }
                @if (step() >= 1) { <span class="marker" style="--x: 72%; --y: 30%">2</span> }
                @if (step() >= 2) { <span class="marker" style="--x: 92%; --y: 42%">3</span> }
                @if (step() >= 3) { <span class="marker" style="--x: 70%; --y: 51%">4</span> }
                @if (step() >= 4) { <span class="marker" style="--x: 70%; --y: 63%">5</span> }
              } @else {
                <svg viewBox="0 0 646 1080" preserveAspectRatio="none" aria-hidden="true">
                  <defs>
                    <marker id="wizard-area-flow-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#66f5a1" /></marker>
                    <marker id="wizard-area-point-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker>
                    <marker id="wizard-area-target-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#7edbff" /></marker>
                  </defs>
                  @if (step() >= 0) { <path class="gear-arrow" d="M 350 700 C 400 733 460 777 510 802" marker-end="url(#wizard-area-flow-arrow)" /> }
                  @if (step() >= 1) { <path class="ring-arrow" d="M 527 692 C 548 720 556 747 558 774" marker-end="url(#wizard-area-point-arrow)" /> }
                  @if (step() >= 2) { <path class="ring-arrow" d="M 560 990 L 560 990 590 873" marker-end="url(#wizard-area-point-arrow)" /> }
                  @if (step() >= 3) {
                    <path class="area-transfer-arrow" d="M 585 783 C 619 716 620 628 582 587" marker-end="url(#wizard-area-target-arrow)" />
                    <path class="area-transfer-arrow" d="M 538 868 C 482 933 416 967 358 970" marker-end="url(#wizard-area-target-arrow)" />
                    <path class="ring-arrow" d="M 449 519 C 476 525 492 539 511 550" marker-end="url(#wizard-area-point-arrow)" />
                    <path class="ring-arrow" d="M 232 914 C 246 931 262 947 278 956" marker-end="url(#wizard-area-point-arrow)" />
                  }
                </svg>
                @if (step() >= 0) { <span class="marker" style="--x: 58%; --y: 66%">1</span> }
                @if (step() >= 1) { <span class="marker" style="--x: 81%; --y: 64%">2</span> }
                @if (step() >= 2) { <span class="marker" style="--x: 94%; --y: 91%">3</span> }
                @if (step() >= 3) {
                  <span class="marker" style="--x: 69%; --y: 48%">5</span>
                  <span class="marker" style="--x: 36%; --y: 85%">5</span>
                }
              }
            </div></div>
          }
        </div>
        <div class="copy-scroll-area">
          <div #stepCopy class="step-copy" aria-live="polite" (scroll)="updateScrollHint()">
            @if (isBasic()) {
              <p class="summary-line"><span class="copy-marker">{{ basicSteps[step()].marker }}</span><span><strong>{{ i18n.t(basicSteps[step()].title) }}</strong>: {{ i18n.t(basicSteps[step()].description) }}</span></p>
            } @else if (tutorial(); as effect) {
              @if (effectStepCount() === 1) {
                <p class="summary-line">
                  <span class="copy-marker">1</span>
                  <span class="step-effect-line">
                    <ui-sprite class="step-effect-icon" [style.--icon-color]="effect.color" [atlasSource]="effectAtlas(effect)" [frame]="{ name: effect.iconFrame, effect: 'none' }" [allowUpscale]="true" [showScale]="false" aria-hidden="true" />
                    <span><strong>{{ i18n.t('tutorial.' + effect.id + '.title', effect.title) }}</strong>: {{ i18n.t('tutorial.' + effect.id + '.summary', effect.summary) }}</span>
                  </span>
                </p>
                <p>{{ i18n.t('tutorial.' + effect.id + '.behavior', effect.behavior) }}</p>
                @if (effect.id.startsWith('GEM:')) { <p>{{ i18n.t('tutorialGemPositionStep') }}</p> }
                @if (effect.valueExplanation; as explanation) { <p>{{ i18n.t('tutorial.' + effect.id + '.valueExplanation', explanation) }}</p> }
                <p>{{ i18n.t('tutorial.' + effect.id + '.strategy', effect.strategy) }}</p>
              } @else {
                <p class="summary-line"><span class="copy-marker">{{ effect.id.startsWith('AREA:') && step() === 3 ? 5 : step() + 1 }}</span><span><strong>{{ i18n.t(effectStepTitle(effect)) }}</strong>: {{ i18n.t(effectStepDescription(effect)) }}</span></p>
                @if ((effect.id.startsWith('LINK:') && step() === 3) || (effect.id.startsWith('AREA:') && step() === 2)) {
                  <p class="step-effect-line">
                    <ui-sprite class="step-effect-icon" [style.--icon-color]="effect.color" [atlasSource]="effectAtlas(effect)" [frame]="{ name: effect.iconFrame, effect: 'none' }" [allowUpscale]="true" [showScale]="false" aria-hidden="true" />
                    <span><strong>{{ i18n.t('tutorial.' + effect.id + '.title', effect.title) }}</strong>: {{ i18n.t('tutorial.' + effect.id + '.behavior', effect.behavior) }}</span>
                  </p>
                }
                @if (step() === effectStepCount() - 1) {
                  @if (effect.id.startsWith('AREA:')) { <p>{{ i18n.t(areaOutcomeKey(effect.id)) }}</p> }
                  @if (effect.valueExplanation; as explanation) { <p>{{ i18n.t('tutorial.' + effect.id + '.valueExplanation', explanation) }}</p> }
                  <p>{{ i18n.t('tutorial.' + effect.id + '.strategy', effect.strategy) }}</p>
                }
              }
            }
          </div>
          @if (scrollHintVisible()) { <span class="scroll-hint" aria-hidden="true">⌄</span> }
        </div>
        <nav class="wizard-actions" [attr.aria-label]="i18n.t('tutorialWizardNavigation')">
          @if (preview() && isBasic()) { <button type="button" class="secondary" (click)="completed.emit()">{{ i18n.t('tutorialWizardClose') }}</button> }
          @if (step() > 0 && effectStepCount() > 1) { <button type="button" class="secondary" (click)="changeStep(-1)">{{ i18n.t('tutorialWizardPrevious') }}</button> }
          <button type="button" (click)="advance()">{{ step() < effectStepCount() - 1 ? i18n.t('tutorialWizardNext') : preview() ? i18n.t('tutorialWizardClose') : isBasic() ? i18n.t('tutorialWizardFinish') : i18n.t('tutorialWizardUnderstood') }}</button>
        </nav>
      </section>
    </div>
  `,
  styles: [`
    .tutorial-backdrop { position: fixed; z-index: 10010; inset: 0; display: grid; place-items: center; padding: max(8px, env(safe-area-inset-top)) 8px max(8px, env(safe-area-inset-bottom)); background: #03080ce8; color: #f7e9c7; }
    .tutorial-panel { box-sizing: border-box; display: flex; flex-direction: column; width: min(480px, 100%); max-height: min(90dvh, 100%); min-height: 0; overflow: hidden; padding: 14px; border: 2px solid #b99045; border-radius: 16px; background: #102018; box-shadow: 0 20px 50px #000b; }
    header { display: grid; grid-template-columns: 1fr auto; align-items: end; gap: 2px 8px; padding: 0 4px 10px; }
    .eyebrow { grid-column: 1 / -1; color: #e6bd64; font-size: .73rem; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; }
    h2 { margin: 0; color: #fff0ad; font-size: calc(1.24rem + 2px); }
    .effect-title { display: flex; align-items: center; gap: 10px; }
    .header-effect-icon { flex: 0 0 40px; width: 40px; height: 40px; border: 1px solid var(--icon-color); border-radius: 50%; box-shadow: 0 0 8px var(--icon-color); }
    .count { color: #e6bd64; font-weight: 800; }
    .image-viewport { flex: 0 0 auto; overflow: hidden; border: 1px solid #8e7642; border-radius: 8px; background: #080e0c; }
    .image-crop { position: relative; width: min(100%, 46dvh); margin: auto; overflow: hidden; }
    .image-crop.board-crop { aspect-ratio: 669 / 740; --crop-top: -40.54%; --source-ratio: 669 / 1389; }
    .image-crop.link-crop { aspect-ratio: 666 / 730; --crop-top: -35%; --source-ratio: 666 / 1354; }
    .image-crop.chain-crop { aspect-ratio: 461 / 505; --crop-top: -22.77%; --source-ratio: 461 / 757; }
    .image-crop.area-crop { aspect-ratio: 646 / 790; --crop-top: -36.71%; --source-ratio: 646 / 1080; }
    .annotated-media { position: relative; width: 100%; }
    .image-crop .annotated-media { position: absolute; top: var(--crop-top); left: 0; aspect-ratio: var(--source-ratio); }
    .annotated-media img, .effect-image { display: block; width: 100%; height: auto; }
    svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
    svg > path { fill: none; stroke-width: 7; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 1px 3px #000); }
    .ring-arrow, .queue-arrow { stroke: #f1cc6c; }
    .gear-arrow { stroke: #7edbff; stroke-dasharray: 14 9; }
    .link-transfer-arrow { stroke: #7edbff; stroke-dasharray: 14 9; }
    .area-transfer-arrow { stroke: #7edbff; stroke-dasharray: 14 9; }
    .chain-arrow { stroke: #7edbff; stroke-dasharray: 14 9; }
    .active-arrow { stroke: #104fc5; }
    .impulse-arrow { stroke: #d7f0ff; }
    .next-arrow { stroke: #ffe47a; }
    .marker { position: absolute; left: var(--x); top: var(--y); transform: translate(-50%, -50%); display: grid; place-items: center; width: 30px; height: 30px; border: 2px solid #f1cc6c; border-radius: 50%; background: #10251fe8; color: #fff3cd; font-size: 16px; font-weight: 800; box-shadow: 0 0 0 4px #10251f99, 0 0 14px #f1cc6c; }
    .split-marker { font-size: 12px; }
    .next-marker { border-color: #ffe47a; color: #ffe47a; }
    .copy-scroll-area { position: relative; display: flex; flex: 1 1 auto; min-height: 0; overflow: hidden; }
    .step-copy { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 10px 4px 4px; line-height: 1.4; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
    .step-copy p { margin: 0 0 6px; }
    .summary-line { display: flex; align-items: flex-start; gap: 10px; }
    .step-effect-line { display: flex; align-items: flex-start; gap: 8px; min-width: 0; }
    .step-effect-icon { box-sizing: border-box; flex: 0 0 26px; width: 26px; height: 26px; border: 1px solid var(--icon-color); border-radius: 50%; }
    .copy-marker { display: inline-grid; box-sizing: border-box; flex: 0 0 26px; place-items: center; width: 26px; height: 26px; border: 1px solid #f1cc6c; border-radius: 50%; color: #fff3cd; font-size: .75rem; font-weight: 800; }
    .scroll-hint { position: absolute; right: 4px; bottom: 0; left: 4px; padding-top: 12px; color: #ffe487; background: linear-gradient(transparent, #102018 70%); font-size: 1.7rem; font-weight: 800; line-height: 1; text-align: center; pointer-events: none; }
    .wizard-actions { display: flex; justify-content: flex-end; gap: 8px; padding-top: 8px; }
    button { min-height: 44px; padding: 0 16px; border: 1px solid #ffdf72; border-radius: 9px; color: #fff4bd; background: #80501c; font-weight: 800; }
    button.secondary { background: #183229; }
    @media (max-height: 680px) { .step-copy { font-size: .9rem; } }
    @media (max-height: 500px) { .tutorial-panel { padding: 8px; } header { padding-bottom: 4px; } .image-crop { width: min(100%, 32dvh); } }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GameTutorialWizardComponent implements AfterViewInit {
  readonly i18n = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);
  @ViewChild("stepCopy") private stepCopy?: ElementRef<HTMLDivElement>;
  private copyResizeObserver?: ResizeObserver;
  private scrollHintFrame?: number;
  private resetScrollOnNextMeasure = false;
  readonly tutorial = input<EffectTutorialDefinition | null>(null);
  readonly preview = input(false);
  readonly completed = output<void>();
  readonly step = signal(0);
  readonly scrollHintVisible = signal(false);
  readonly isBasic = computed(() => {
    const tutorial = this.tutorial();
    return tutorial === null || tutorial.id.startsWith("BASIC:");
  });
  readonly basicSteps = [
    { marker: "1a", title: "tutorialWizardFixedRingTitle", description: "tutorialWizardFixedRingRule" },
    { marker: "1b", title: "tutorialWizardGoalGemsTitle", description: "ringRule" },
    { marker: "2", title: "gear", description: "gearRule" },
    { marker: "3", title: "currentFlow", description: "tutorialWizardCurrentFlow" },
    { marker: "4", title: "impulse", description: "impulseRule" },
    { marker: "5", title: "nextFlow", description: "tutorialWizardNextFlow" },
    { marker: "6", title: "tutorialWizardQueues", description: "gearQueueRule" },
  ] as const;

  effectStepCount(): number {
    const tutorial = this.tutorial();
    return this.isBasic() ? this.basicSteps.length : tutorial?.id.startsWith("GEM:") ? 1 : tutorial?.id.startsWith("AREA:") ? 4 : 5;
  }

  effectStepTitle(tutorial: EffectTutorialDefinition): string {
    if (tutorial.id.startsWith("AREA:")) return ["tutorialAreaFlowTitle", "tutorialAreaZeroTitle", "tutorialAreaPositionTitle", "tutorialAreaTargetsTitle"][this.step()] ?? "tutorialAreaFlowTitle";
    if (tutorial.id === "LINK:CHAIN") return ["tutorialLinkFlowTitle", "tutorialChainOriginTitle", "tutorialChainUnlockTitle", "tutorialChainIconTitle", "tutorialChainTargetTitle"][this.step()] ?? "tutorialLinkFlowTitle";
    return ["tutorialLinkFlowTitle", "tutorialLinkFirstTitle", "tutorialLinkTransferTitle", "tutorialLinkIconTitle", "tutorialLinkTargetTitle"][this.step()] ?? "tutorialLinkFlowTitle";
  }

  effectStepDescription(tutorial: EffectTutorialDefinition): string {
    if (tutorial.id.startsWith("AREA:")) return ["tutorialAreaFlowStep", "tutorialAreaZeroStep", "tutorialAreaPositionStep", "tutorialAreaTargetsStep"][this.step()] ?? "tutorialAreaFlowStep";
    if (tutorial.id === "LINK:CHAIN") return ["tutorialLinkFlowStep", "tutorialChainOriginStep", "tutorialChainUnlockStep", "tutorialChainIconStep", "tutorialChainTargetStep"][this.step()] ?? "tutorialLinkFlowStep";
    return ["tutorialLinkFlowStep", "tutorialLinkFirstStep", "tutorialLinkTransferStep", "tutorialLinkIconStep", "tutorialLinkTargetStep"][this.step()] ?? "tutorialLinkFlowStep";
  }

  areaOutcomeKey(id: string): string {
    return id === "AREA:BOMB" ? "tutorialAreaBombOutcome" : id === "AREA:ICE" ? "tutorialAreaIceOutcome" : "tutorialAreaInverterOutcome";
  }

  constructor() {
    effect(() => {
      this.step();
      this.tutorial();
      this.i18n.activeLanguage();
      this.scheduleScrollHintUpdate(true);
    });
    this.destroyRef.onDestroy(() => {
      this.copyResizeObserver?.disconnect();
      if (this.scrollHintFrame !== undefined) cancelAnimationFrame(this.scrollHintFrame);
    });
  }

  ngAfterViewInit(): void {
    const copy = this.stepCopy?.nativeElement;
    if (!copy) return;
    this.copyResizeObserver = new ResizeObserver(() => this.scheduleScrollHintUpdate());
    this.copyResizeObserver.observe(copy);
    this.scheduleScrollHintUpdate();
  }

  updateScrollHint(): void {
    const copy = this.stepCopy?.nativeElement;
    this.scrollHintVisible.set(!!copy && copy.scrollHeight - copy.scrollTop - copy.clientHeight > 2);
  }

  private scheduleScrollHintUpdate(resetScroll = false): void {
    this.resetScrollOnNextMeasure ||= resetScroll;
    if (this.scrollHintFrame !== undefined) return;
    this.scrollHintFrame = requestAnimationFrame(() => {
      this.scrollHintFrame = undefined;
      const copy = this.stepCopy?.nativeElement;
      if (!copy) return;
      if (this.resetScrollOnNextMeasure) copy.scrollTop = 0;
      this.resetScrollOnNextMeasure = false;
      this.updateScrollHint();
    });
  }

  changeStep(delta: number): void {
    this.step.update((index) => Math.max(0, Math.min(this.effectStepCount() - 1, index + delta)));
  }

  advance(): void {
    if (this.step() < this.effectStepCount() - 1) this.changeStep(1);
    else this.completed.emit();
  }

  effectImage(id: string): string {
    if (id === "LINK:CHAIN") return "assets/tutorial/partita_link_chain.png";
    if (id.startsWith("LINK:")) return "assets/tutorial/link-flow.jpg";
    if (id.startsWith("AREA:")) return "assets/tutorial/area-effect.png";
    return "assets/tutorial/gem-effects.jpg";
  }

  effectAtlas(effect: EffectTutorialDefinition): "effects" | "effect-actions" | undefined {
    return effect.iconTexture === "rdn-effect-actions" ? "effect-actions" : effect.iconTexture === "rdn-effects" ? "effects" : undefined;
  }
}
