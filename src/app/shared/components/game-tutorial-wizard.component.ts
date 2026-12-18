import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from "@angular/core";
import { EffectTutorialDefinition } from "../../core/game/phaser/effects/effect-tutorial.config";
import { LanguageService } from "../../core/services/app/i18n/language.service";

/** Player-facing tutorial. The board annotations use the coordinates calibrated in the game guide. */
@Component({
  selector: "app-game-tutorial-wizard",
  standalone: true,
  template: `
    <div class="tutorial-backdrop" role="dialog" aria-modal="true" [attr.aria-label]="i18n.t('tutorialWizardTitle')">
      <section class="tutorial-panel">
        <header>
          <span class="eyebrow">{{ i18n.t('tutorialWizardTitle') }}</span>
          @if (isBasic()) {
            <h2>{{ i18n.t(basicSteps[step()].title) }}</h2>
            <span class="count">{{ step() + 1 }} / {{ basicSteps.length }}</span>
          } @else if (tutorial(); as effect) {
            <h2>{{ i18n.t('tutorial.' + effect.id + '.title', effect.title) }}</h2>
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
                  <marker id="wizard-gear-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#66f5a1" /></marker>
                  <marker id="wizard-active-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#104fc5" /></marker>
                  <marker id="wizard-impulse-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#d7f0ff" /></marker>
                  <marker id="wizard-next-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#ffe47a" /></marker>
                  <marker id="wizard-queue-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker>
                </defs>
                @if (step() >= 0) { <path class="ring-arrow" d="M 82 425 L 152 441" marker-end="url(#wizard-fixed-ring-arrow)" /> }
                @if (step() >= 1) { <path class="ring-arrow" d="M 518 584 L 551 584" marker-end="url(#wizard-ring-arrow)" /> }
                @if (step() >= 2) { <path class="gear-arrow" d="M 130 583 C 186 493 249 459 320 447" marker-end="url(#wizard-gear-arrow)" /> }
                @if (step() >= 3) { <path class="active-arrow" d="M 338 758 C 338 755 380 840 420 954" marker-end="url(#wizard-active-arrow)" /> }
                @if (step() >= 4) { <path class="impulse-arrow" d="M 457 688 C 430 686 406 685 388 684" marker-end="url(#wizard-impulse-arrow)" /> }
                @if (step() >= 5) { <path class="next-arrow" d="M 166 690 C 129 685 104 680 76 676" marker-end="url(#wizard-next-arrow)" /> }
                @if (step() >= 6) { <path class="queue-arrow" d="M 451 525 L 343 585" marker-end="url(#wizard-queue-arrow)" /> }
              </svg>
              @if (step() >= 0) { <span class="marker split-marker" style="--x: 9%; --y: 29%">1a</span> }
              @if (step() >= 1) { <span class="marker split-marker" style="--x: 74%; --y: 42%">1b</span> }
              @if (step() >= 2) { <span class="marker" style="--x: 36%; --y: 39%">2</span> }
              @if (step() >= 3) { <span class="marker" style="--x: 55%; --y: 66%">3</span> }
              @if (step() >= 4) { <span class="marker" style="--x: 61%; --y: 46%">4</span> }
              @if (step() >= 5) { <span class="marker next-marker" style="--x: 18%; --y: 53%">5</span> }
              @if (step() >= 6) { <span class="marker" style="--x: 74%; --y: 37%">6</span> }
            </div></div>
          } @else if (tutorial(); as effect) {
            <div class="image-crop" [class.board-crop]="effect.id.startsWith('GEM:')" [class.link-crop]="effect.id.startsWith('LINK:')" [class.area-crop]="effect.id.startsWith('AREA:')"><div class="annotated-media">
              <img class="effect-image" [src]="effectImage(effect.id)" [alt]="i18n.t('tutorialImageExample')" />
              @if (effect.id.startsWith('GEM:')) {
                <svg viewBox="0 0 669 1389" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="wizard-gem-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker></defs><path class="ring-arrow" d="M 150 489 C 132 506 117 525 105 542" marker-end="url(#wizard-gem-arrow)" /></svg>
                <span class="marker" style="--x: 21%; --y: 42%">1</span>
              } @else if (effect.id.startsWith('LINK:')) {
                <svg viewBox="0 0 666 1354" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="wizard-link-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#66f5a1" /></marker></defs><path class="gear-arrow" d="M 555 618 C 582 629 602 645 612 661" marker-end="url(#wizard-link-arrow)" /></svg>
                <span class="marker" style="--x: 65%; --y: 36%">1</span>
              } @else {
                <svg viewBox="0 0 646 1080" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="wizard-area-arrow" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M 0 0 L 4 2 L 0 4 Z" fill="#f1cc6c" /></marker></defs><path class="ring-arrow" d="M 462 478 C 491 498 516 518 538 540" marker-end="url(#wizard-area-arrow)" /></svg>
                <span class="marker" style="--x: 72%; --y: 44%">1</span>
              }
            </div></div>
          }
        </div>
        <div class="step-copy" aria-live="polite">
          @if (isBasic()) {
            <p>{{ i18n.t(basicSteps[step()].description) }}</p>
          } @else if (tutorial(); as effect) {
            <p>{{ i18n.t('tutorial.' + effect.id + '.summary', effect.summary) }}</p>
            <p>{{ i18n.t('tutorial.' + effect.id + '.behavior', effect.behavior) }}</p>
            <p>{{ i18n.t('tutorial.' + effect.id + '.strategy', effect.strategy) }}</p>
          }
        </div>
        <nav class="wizard-actions" [attr.aria-label]="i18n.t('tutorialWizardNavigation')">
          @if (preview()) { <button type="button" class="secondary" (click)="completed.emit()">{{ i18n.t('tutorialWizardClose') }}</button> }
          @if (isBasic() && step() > 0) { <button type="button" class="secondary" (click)="changeStep(-1)">{{ i18n.t('tutorialWizardPrevious') }}</button> }
          <button type="button" (click)="advance()">{{ isBasic() && step() < basicSteps.length - 1 ? i18n.t('tutorialWizardNext') : preview() ? i18n.t('tutorialWizardClose') : isBasic() ? i18n.t('tutorialWizardFinish') : i18n.t('tutorialWizardUnderstood') }}</button>
        </nav>
      </section>
    </div>
  `,
  styles: [`
    .tutorial-backdrop { position: fixed; z-index: 10010; inset: 0; display: grid; place-items: center; padding: max(8px, env(safe-area-inset-top)) 8px max(8px, env(safe-area-inset-bottom)); background: #03080ce8; color: #f7e9c7; }
    .tutorial-panel { display: flex; flex-direction: column; width: min(480px, 100%); max-height: 100%; padding: 14px; border: 2px solid #b99045; border-radius: 16px; background: #102018; box-shadow: 0 20px 50px #000b; }
    header { display: grid; grid-template-columns: 1fr auto; align-items: end; gap: 2px 8px; padding: 0 4px 10px; }
    .eyebrow { grid-column: 1 / -1; color: #e6bd64; font-size: .73rem; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; }
    h2 { margin: 0; color: #fff0ad; font-size: 1.24rem; }
    .count { color: #e6bd64; font-weight: 800; }
    .image-viewport { min-height: 0; overflow: hidden; border: 1px solid #8e7642; border-radius: 8px; background: #080e0c; }
    .image-crop { position: relative; width: min(100%, 46dvh); margin: auto; overflow: hidden; }
    .image-crop.board-crop { aspect-ratio: 669 / 740; --crop-top: -40.54%; --source-ratio: 669 / 1389; }
    .image-crop.link-crop { aspect-ratio: 666 / 730; --crop-top: -41.10%; --source-ratio: 666 / 1354; }
    .image-crop.area-crop { aspect-ratio: 646 / 790; --crop-top: -36.71%; --source-ratio: 646 / 1080; }
    .annotated-media { position: relative; width: 100%; }
    .image-crop .annotated-media { position: absolute; top: var(--crop-top); left: 0; aspect-ratio: var(--source-ratio); }
    .annotated-media img, .effect-image { display: block; width: 100%; height: auto; }
    svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
    svg > path { fill: none; stroke-width: 7; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 1px 3px #000); }
    .ring-arrow, .queue-arrow { stroke: #f1cc6c; }
    .gear-arrow { stroke: #66f5a1; }
    .active-arrow { stroke: #104fc5; }
    .impulse-arrow { stroke: #d7f0ff; }
    .next-arrow { stroke: #ffe47a; }
    .marker { position: absolute; left: var(--x); top: var(--y); transform: translate(-50%, -50%); display: grid; place-items: center; width: 30px; height: 30px; border: 2px solid #f1cc6c; border-radius: 50%; background: #10251fe8; color: #fff3cd; font-size: 16px; font-weight: 800; box-shadow: 0 0 0 4px #10251f99, 0 0 14px #f1cc6c; }
    .split-marker { font-size: 12px; }
    .next-marker { border-color: #ffe47a; color: #ffe47a; }
    .step-copy { overflow: auto; padding: 10px 4px 4px; line-height: 1.4; }
    .step-copy p { margin: 0 0 6px; }
    .wizard-actions { display: flex; justify-content: flex-end; gap: 8px; padding-top: 8px; }
    button { min-height: 44px; padding: 0 16px; border: 1px solid #ffdf72; border-radius: 9px; color: #fff4bd; background: #80501c; font-weight: 800; }
    button.secondary { background: #183229; }
    @media (max-height: 680px) { .step-copy { font-size: .9rem; } }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GameTutorialWizardComponent {
  readonly i18n = inject(LanguageService);
  readonly tutorial = input<EffectTutorialDefinition | null>(null);
  readonly preview = input(false);
  readonly completed = output<void>();
  readonly step = signal(0);
  readonly isBasic = computed(() => this.preview() || this.tutorial()?.id.startsWith("BASIC:") === true);
  readonly basicSteps = [
    { title: "tutorialWizardFixedRingTitle", description: "tutorialWizardFixedRingRule" },
    { title: "tutorialWizardGoalGemsTitle", description: "ringRule" },
    { title: "gear", description: "gearRule" },
    { title: "currentFlow", description: "tutorialWizardCurrentFlow" },
    { title: "impulse", description: "impulseRule" },
    { title: "nextFlow", description: "tutorialWizardNextFlow" },
    { title: "tutorialWizardQueues", description: "gearQueueRule" },
  ] as const;

  changeStep(delta: number): void {
    this.step.update((index) => Math.max(0, Math.min(this.basicSteps.length - 1, index + delta)));
  }

  advance(): void {
    if (this.isBasic() && this.step() < this.basicSteps.length - 1) this.changeStep(1);
    else this.completed.emit();
  }

  effectImage(id: string): string {
    if (id.startsWith("LINK:")) return "assets/tutorial/link-flow.jpg";
    if (id.startsWith("AREA:")) return "assets/tutorial/area-effect.png";
    return "assets/tutorial/gem-effects.jpg";
  }
}
