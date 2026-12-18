import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  ViewChild,
  computed,
  effect,
  inject,
  signal,
} from "@angular/core";
import { IonContent } from "@ionic/angular/standalone";
import * as Phaser from "phaser";
import { GameplaySessionService } from "../../core/services/gameplay/gameplay-session.service";
import { GameplaySession } from "../../core/models/gameplay-session.model";
import { RdnPuzzleService } from "../../core/services/gameplay/rnd-puzzle.service";
import { AppNavigationService } from "../../core/services/app/navigation/app-navigation.service";
import { RdnPhaserScene } from "../../core/game/phaser/rnd-phaser.scene";
import { RDN_MAX_LEVEL } from "../../core/game/phaser/config/levels.config";
import { GameStateService } from "../../core/services/state/game-state.service";
import { getPuzzleStars, hasPuzzleFailed } from "../../core/game/phaser/puzzle-score.policy";
import { RDN_ACTION_CATALOG, RDN_ACTION_IDS, RdnActionId, RdnActionInstance } from "../../core/game/phaser/config/rdn-actions.config";
import { ImpulseResolutionPlan } from "../../core/game/phaser/puzzle.types";
import { EffectPlaygroundService } from "../../core/services/gameplay/effect-playground.service";
import { EffectTutorialService } from "../../core/services/gameplay/effect-tutorial.service";
import { RDN_LEVEL_COIN_REWARDS, rdnCoinsForStars } from "../../core/game/phaser/config/rdn-level-rewards.config";
import { RdnRewardedAdService } from "../../core/services/gameplay/rdn-rewarded-ad.service";
import { StatisticType } from "../../core/models/remote/progress.models";
import { AudioService } from "../../core/audio/audio.service";
import { audioCosmeticId, ownsCosmetic, selectedAudioPack, selectedVisualSet } from "../../core/models/cosmetics.config";
import { MODE_AUDIO_CONFIG } from "../../core/audio/audio.config";
import { AudioCue } from "../../core/audio/audio.models";
import { LanguageService } from "../../core/services/app/i18n/language.service";
import { GameTutorialWizardComponent } from "../../shared/components/game-tutorial-wizard.component";

@Component({
  selector: "app-gameplay",
  standalone: true,
  imports: [IonContent, GameTutorialWizardComponent],
  template: `<ion-content [fullscreen]="true" [scrollY]="false"
    ><div #gameHost class="rnd-phaser-host" [class.game-blocked]="resumePrompt() || loadingPuzzle() || showLevelLoading() || activeTutorial()" [class.game-loading]="showLevelLoading()"></div>
    @if (showLevelLoading()) {
      <div class="level-loading-backdrop" role="status" aria-live="polite">
        <section class="saved-run-panel level-loading-panel">
          <h2>{{ i18n.t('loadingLevel') }}</h2>
          <div class="level-loading-track" role="progressbar" [attr.aria-label]="i18n.t('loadingLevel')" aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="levelLoadingProgress()">
            <div class="level-loading-fill" [style.width.%]="levelLoadingProgress()"></div>
          </div>
        </section>
      </div>
    } @else if (resumePrompt()) {
      <div class="saved-run-backdrop" (pointerdown)="$event.stopPropagation()" (pointerup)="$event.stopPropagation()" (click)="$event.stopPropagation()">
        <section class="saved-run-panel" role="dialog" aria-modal="true" aria-labelledby="saved-run-title" (pointerdown)="$event.stopPropagation()" (pointerup)="$event.stopPropagation()">
          <span class="saved-run-eyebrow">{{ i18n.t('savedGame') }}</span>
          <h2 id="saved-run-title">{{ i18n.t('resumeLevel') }}</h2>
          <p>{{ i18n.t('unfinishedGameFound') }}</p>
          <div class="saved-run-actions"><button type="button" (pointerdown)="$event.stopPropagation()" (click)="continueSavedRun()">{{ i18n.t('continue') }}</button><button type="button" class="saved-run-secondary" (pointerdown)="$event.stopPropagation()" (click)="restartSavedRun()">{{ i18n.t('restart') }}</button></div>
        </section>
      </div>
    }
    @if (!loadingPuzzle() && !showLevelLoading() && !resumePrompt() && activeTutorial(); as tutorial) {
      <app-game-tutorial-wizard [tutorial]="tutorial" (completed)="completeTutorial(tutorial.id)" />
    }
  ></ion-content>`,
  styles: [
    `
      :host,
      ion-content {
        display: block;
        height: 100%;
      }
      ion-content { position: relative; }
      .rnd-phaser-host {
        width: 100%;
        height: 100%;
        min-height: 100dvh;
        background: #111;
        overflow: hidden;
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
      }
      .rnd-phaser-host canvas {
        display: block;
        touch-action: none;
        pointer-events: auto;
      }
      .rnd-phaser-host.game-blocked { pointer-events: none; }
      .rnd-phaser-host.game-loading { visibility: hidden; }
      .level-loading-backdrop { position: absolute; z-index: 10001; inset: 0; display: grid; place-items: center; padding: 20px; background: #07100c; pointer-events: auto; touch-action: none; }
      .level-loading-panel { display: grid; gap: 20px; }
      .level-loading-panel h2 { margin: 0; }
      .level-loading-track { height: 17px; overflow: hidden; border: 1px solid #ffdf72; border-radius: 9px; background: #10251c; box-shadow: inset 0 2px 6px #0009; }
      .level-loading-fill { height: 100%; border-radius: inherit; background: linear-gradient(90deg, #8c5b20, #ffdb70); transition: width 80ms linear; }
      .saved-run-backdrop { position: fixed; z-index: 10000; inset: 0; display: grid; place-items: center; padding: 20px; background: rgba(3, 5, 10, .76); pointer-events: auto; touch-action: none; }
      .saved-run-panel { width: min(430px, 100%); padding: 42px 38px 34px; color: #f7e9c7; text-align: center; background: url('/assets/ui/fantasy_bg/panel/panel2-set2.png') center / 100% 100% no-repeat; filter: drop-shadow(0 20px 30px rgba(0,0,0,.58)); }
      .saved-run-eyebrow { color: #e0b959; font-size: .72rem; font-weight: 900; letter-spacing: .12em; }
      .saved-run-panel h2 { margin: 8px 0 10px; color: #fff0ad; font-size: 1.45rem; }
      .saved-run-panel p { margin: 0 auto 24px; max-width: 290px; color: #d6e2d9; line-height: 1.4; }
      .saved-run-actions { display: grid; gap: 10px; }
      .saved-run-actions button { min-height: 44px; border: 1px solid #ffdf72; border-radius: 11px; color: #fff4bd; background: linear-gradient(180deg, #a76d1e, #623b12); font-weight: 900; letter-spacing: .08em; }
      .saved-run-actions .saved-run-secondary { border-color: rgba(255,212,105,.55); color: #d9d0b9; background: rgba(4,18,27,.72); }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GameplayPageComponent implements AfterViewInit {
  readonly i18n = inject(LanguageService);
  @ViewChild("gameHost", { static: true })
  private readonly host!: ElementRef<HTMLDivElement>;
  private readonly gameplaySession = inject(GameplaySessionService);
  private session: GameplaySession = this.gameplaySession.getActiveSession("adventure");
  private readonly sessionVariant = signal(this.session.variant);
  private readonly puzzle = inject(RdnPuzzleService);
  private readonly state = inject(GameStateService);
  private readonly nav = inject(AppNavigationService);
  private readonly playground = inject(EffectPlaygroundService);
  private readonly effectTutorial = inject(EffectTutorialService);
  readonly activeTutorial = computed(() => this.sessionVariant() === "effect-playground" ? null : this.effectTutorial.tutorialForLevel(this.puzzle.level()));
  private readonly rewardedAd = inject(RdnRewardedAdService);
  private readonly audio = inject(AudioService);
  readonly levelReward = signal<{ coins: number; bonusClaimed: boolean; adUnavailable: boolean } | null>(null);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private game?: Phaser.Game;
  private scene?: RdnPhaserScene;
  private hostResizeObserver?: ResizeObserver;
  private resizeFrame?: number;
  private timeAttackTimer?: ReturnType<typeof setInterval>;
  private timeAttackEndAt?: number;
  private timeAttackPausedAt?: number;
  private timeAttackDurationSeconds?: number;
  private readonly timeAttackAudioMarkers = new Set<number>();
  private readonly outcome = signal<"win" | "lose" | null>(null);
  private outcomeCue: AudioCue | null = null;
  private readonly timeRemaining = signal<number | null>(null);
  private readonly timeRemainingMs = signal<number | null>(null);
  private readonly showInfo = signal(false);
  private readonly showSettings = signal(false);
  private readonly selectedGemIndex = signal<number | null>(null);
  private readonly selectedGearGemIndex = signal<number | null>(null);
  private readonly selectedLinkEffectId = signal<string | null>(null);
  readonly resumePrompt = signal(false);
  readonly loadingPuzzle = signal(true);
  readonly showLevelLoading = signal(true);
  readonly levelLoadingProgress = signal(0);
  private levelLoadingStartedAt = 0;
  private levelLoadingEpoch = 0;
  private levelLoadingInterval?: ReturnType<typeof setInterval>;
  private levelLoadingRenderTarget: number | null = null;
  private loadedSessionId: string | null = null;
  private readonly actionInstances = signal<RdnActionInstance[]>([]);
  constructor() {
    this.resetActionInstances();
    const onVisibilityChange = () => this.handleTimeAttackVisibility();
    document.addEventListener("visibilitychange", onVisibilityChange);
    this.destroyRef.onDestroy(() => {
      this.hostResizeObserver?.disconnect();
      if (this.resizeFrame !== undefined) cancelAnimationFrame(this.resizeFrame);
      this.stopTimeAttackTimer();
      this.stopOutcomeAudio();
      if (this.levelLoadingInterval !== undefined) clearInterval(this.levelLoadingInterval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      this.game?.destroy(true);
    });
  }
  private switchSession(nextSession: GameplaySession): void {
    if (this.sameSession(nextSession, this.session)) return;
    this.scene?.suspendPresentation();
    this.session = nextSession;
    this.sessionVariant.set(nextSession.variant);
    this.resumePrompt.set(false);
    this.stopTimeAttackTimer();
    this.timeRemaining.set(null);
    this.timeRemainingMs.set(null);
    this.resetActionInstances();
    this.stopOutcomeAudio();
    this.outcome.set(null);
    this.levelReward.set(null);
    this.showInfo.set(false);
    this.showSettings.set(false);
  }
  ionViewWillEnter(): void {
    this.switchSession(this.gameplaySession.activeSession());
    if (this.loadedSessionId !== this.session.launchId) {
      this.loadingPuzzle.set(true);
      this.levelLoadingProgress.set(0);
      this.showLevelLoading.set(true);
    }
  }
  ngAfterViewInit(): void {
    effect(() => {
      this.i18n.activeLanguage();
      if (this.loadingPuzzle()) return;
      if (!this.game) this.createGame();
      this.updateSceneModel();
    }, { injector: this.injector });
  }
  private createGame(): void {
    this.scene = new RdnPhaserScene({
      translate: (key, fallback) => this.i18n.t(key, fallback),
      rotate: (direction, steps) =>
        this.dispatch({ type: "ROTATE", direction, steps }),
      impulse: () => this.resumePrompt() || this.loadingPuzzle() || this.showLevelLoading() ? null : this.impulse(),
      action: (slot) => this.useAction(slot),
      restart: () => this.restart(),
      undo: () => this.dispatch({ type: "UNDO" }),
      continue: () => this.continue(),
      retry: () => this.restart(),
      exit: () => this.exitGameplay(),
      claimDoubleReward: () => this.claimDoubleReward(),
      info: () => this.showInfo.set(true),
      closeInfo: () => { this.showInfo.set(false); this.selectedGemIndex.set(null); this.selectedGearGemIndex.set(null); this.selectedLinkEffectId.set(null); },
      openSettings: () => { this.showInfo.set(false); this.selectedGemIndex.set(null); this.selectedGearGemIndex.set(null); this.selectedLinkEffectId.set(null); this.showSettings.set(true); },
      closeSettings: () => this.showSettings.set(false),
      toggleMusicMute: () => this.audio.toggleMusicMute(),
      toggleSfxMute: () => this.audio.toggleSfxMute(),
      adjustMusicVolume: (delta) => this.audio.setMusicVolume(this.audio.musicVolume() + delta),
      adjustSfxVolume: (delta) => this.audio.setSfxVolume(this.audio.sfxVolume() + delta),
      selectAudioPack: (packId) => this.selectAudioPack(packId),
      dismissTutorial: (id) => this.effectTutorial.markSeen(id),
      gemInfo: (index, source = "ring") => { this.showInfo.set(false); this.selectedLinkEffectId.set(null); this.selectedGemIndex.set(source === "ring" ? index : null); this.selectedGearGemIndex.set(source === "gear" ? index : null); },
      linkInfo: (effectId) => { this.showInfo.set(false); this.selectedGemIndex.set(null); this.selectedGearGemIndex.set(null); this.selectedLinkEffectId.set(effectId); },
      nextPlaygroundGroup: () => this.changePlaygroundGroup(1),
      previousPlaygroundGroup: () => this.changePlaygroundGroup(-1),
      nextPlaygroundScenario: () => this.changePlaygroundScenario(1),
      previousPlaygroundScenario: () => this.changePlaygroundScenario(-1),
      audioCue: (cue) => this.audio.playSfx(cue as import("../../core/audio/audio.models").AudioCue),
      stopSfx: () => this.audio.stopAllSfx(),
    }, { positions: this.puzzle.level().positions, set: selectedVisualSet(this.state.progress()) });
    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: this.host.nativeElement,
      backgroundColor: "#111714",
      scale: {
        mode: Phaser.Scale.RESIZE,
        width: Math.max(1, this.host.nativeElement.clientWidth),
        height: Math.max(1, this.host.nativeElement.clientHeight),
      },
      scene: [this.scene],
    });
    this.game.canvas.style.touchAction = "none";
    this.game.canvas.style.pointerEvents = "auto";
    this.game.canvas.style.display = "block";
    this.observeHostSize();
    this.playModeMusic();
  }
  private updateSceneModel(): void {
    if (this.showLevelLoading() && this.levelLoadingRenderTarget === null && this.scene) {
      this.levelLoadingRenderTarget = this.scene.renderVersion + 1;
    }
    const model = {
          level: this.puzzle.level(),
          state: this.puzzle.state(),
          previews: this.puzzle.previews(),
          nextPreviews: this.puzzle.nextPreviews(),
          flows: this.puzzle.flows(),
          effectPreviewEvents: this.puzzle.effectPreviewEvents(),
          queueStates: this.puzzle.queueStates(),
          actions: this.session.variant === "effect-playground" ? [] : this.actionInstances().map((instance) => ({ id: instance.id, icon: RDN_ACTION_CATALOG[instance.id].icon, label: this.i18n.t(`action.${instance.id}.label`, RDN_ACTION_CATALOG[instance.id].label), description: this.i18n.t(`action.${instance.id}.description`, RDN_ACTION_CATALOG[instance.id].description), charges: instance.charges, disabled: instance.charges <= 0 })),
          modeLabel: this.session.variant === "effect-playground" ? "EFFECT PLAYGROUND" : this.session.variant === "free" ? this.i18n.t("mode.free.title").toUpperCase() : this.session.variant === "time-attack" ? this.i18n.t("mode.time-attack.title").toUpperCase() : this.i18n.t("mode.adventure.title").toUpperCase(),
          locale: this.i18n.activeLanguage(),
          visualSet: selectedVisualSet(this.state.progress()),
          freeSettings: this.session.variant === "free" ? { difficulty: this.gameplaySession.getLaunchOverrides()?.freeDifficulty ?? "EASY", slotCount: this.gameplaySession.getLaunchOverrides()?.freeSlotCount ?? 4, effectsEnabled: this.gameplaySession.getLaunchOverrides()?.freeEffectsEnabled ?? false } : undefined,
          playground: this.session.variant === "effect-playground" ? { group: this.playground.groupLabel(), groupIndex: this.playground.groupIndex(), groupTotal: this.playground.groupTotal, scenario: this.playground.scenario(), index: this.playground.index(), total: this.playground.total(), lines: [`${this.i18n.t("values", "Valori")}: ${this.puzzle.state().outerValues.join(", ")}`, `${this.i18n.t("events", "Eventi")}: ${this.puzzle.state().lastEffectEvents?.length ?? 0}`] } : undefined,
          tutorial: null,
          selectedGemIndex: this.selectedGemIndex(),
          selectedGearGemIndex: this.selectedGearGemIndex(),
          selectedLinkEffectId: this.selectedLinkEffectId(),
          outcome: this.outcome(),
          levelReward: this.levelReward() ?? undefined,
          timeRemaining: this.timeRemaining(),
          timeRemainingMs: this.timeRemainingMs(),
          timeTotalSeconds: this.timeAttackDurationSeconds,
          showInfo: this.showInfo(),
          showSettings: this.showSettings(),
          audio: {
            musicMuted: this.audio.musicMuted(),
            sfxMuted: this.audio.sfxMuted(),
            musicVolume: this.audio.musicVolume(),
            sfxVolume: this.audio.sfxVolume(),
            activePackId: selectedAudioPack(this.state.progress()),
            packs: this.audio.audioPacks.map((pack) => ({ id: pack.id, label: pack.label, owned: ownsCosmetic(this.state.progress(), audioCosmeticId(pack.id)) })),
          },
    };
    this.scene?.setModel(model);
  }
  completeTutorial(id: string): void {
    if (id.startsWith("BASIC:")) this.effectTutorial.markBasicSeen();
    else this.effectTutorial.markSeen(id);
  }
  private beginLevelLoading(): number {
    if (this.levelLoadingInterval !== undefined) clearInterval(this.levelLoadingInterval);
    this.stopTimeAttackTimer();
    this.timeRemaining.set(null);
    this.timeRemainingMs.set(null);
    const epoch = ++this.levelLoadingEpoch;
    this.levelLoadingStartedAt = performance.now();
    this.levelLoadingRenderTarget = null;
    this.levelLoadingProgress.set(0);
    this.showLevelLoading.set(true);
    this.loadingPuzzle.set(true);
    this.levelLoadingInterval = setInterval(() => {
      if (epoch !== this.levelLoadingEpoch) return;
      const elapsed = performance.now() - this.levelLoadingStartedAt;
      this.levelLoadingProgress.set(Math.min(95, Math.floor(elapsed / 1000 * 95)));
    }, 50);
    return epoch;
  }
  private async completeLevelLoading(epoch: number): Promise<void> {
    const remaining = Math.max(0, 1000 - (performance.now() - this.levelLoadingStartedAt));
    if (remaining > 0) await new Promise<void>((resolve) => setTimeout(resolve, remaining));
    while (epoch === this.levelLoadingEpoch && !this.destroyRef.destroyed && (this.levelLoadingRenderTarget === null || !this.scene || this.scene.renderVersion < this.levelLoadingRenderTarget)) {
      await new Promise<void>((resolve) => setTimeout(resolve, 32));
    }
    if (epoch !== this.levelLoadingEpoch || this.destroyRef.destroyed) return;
    if (this.levelLoadingInterval !== undefined) clearInterval(this.levelLoadingInterval);
    this.levelLoadingInterval = undefined;
    this.levelLoadingProgress.set(100);
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    if (epoch === this.levelLoadingEpoch && !this.destroyRef.destroyed) this.showLevelLoading.set(false);
  }
  ionViewDidEnter(): void {
    const newSession = this.loadedSessionId !== this.session.launchId;
    if (newSession) {
      this.loadedSessionId = this.session.launchId;
      void this.loadSessionPuzzle(this.session);
    }
    this.game?.loop.wake();
    if (!newSession && this.scene) this.updateSceneModel();
    this.resumeTimeAttackAfterView();
    this.resizeGame();
    if (!this.loadingPuzzle()) this.playModeMusic();
    const outcome = this.outcome();
    if (outcome && !this.outcomeCue) this.playOutcomeAudio(outcome, outcome === "win" && getPuzzleStars(this.puzzle.level(), this.puzzle.state()) === 3);
  }
  /** Ionic keeps routed pages alive. Suspend Phaser explicitly while this view is cached. */
  ionViewWillLeave(): void {
    this.scene?.suspendPresentation();
    this.game?.loop.sleep();
    this.pauseTimeAttackForView();
    this.stopOutcomeAudio();
    this.audio.playMusic("menu.main");
  }
  private observeHostSize(): void {
    this.hostResizeObserver = new ResizeObserver(() => this.resizeGame());
    this.hostResizeObserver.observe(this.host.nativeElement);
    this.resizeGame();
  }
  private resizeGame(): void {
    if (this.resizeFrame !== undefined) cancelAnimationFrame(this.resizeFrame);
    this.resizeFrame = requestAnimationFrame(() => {
      const width = this.host.nativeElement.clientWidth;
      const height = this.host.nativeElement.clientHeight;
      if (this.game && width > 0 && height > 0) this.game.scale.resize(width, height);
      this.resizeFrame = undefined;
    });
  }
  private dispatch(
    action: import("../../core/game/phaser/puzzle.types").PuzzleAction,
  ): void {
    this.puzzle.dispatch(action);
    this.puzzle.saveAdventureRun();
    this.saveCurrentRun();
    this.outcome.set(null);
    this.showInfo.set(false);
    this.selectedGemIndex.set(null);
    this.selectedGearGemIndex.set(null);
    this.selectedLinkEffectId.set(null);
    if (action.type === "ROTATE" && action.steps > 0) this.incrementStatistics({ rotationsPerformed: action.steps });
  }
  private impulse(): ImpulseResolutionPlan | null {
    if (this.outcome() !== null) return null;
    if (this.puzzle.flows().some((flow) => !flow.interactable)) return null;
    const plan = this.puzzle.planImpulse();
    this.puzzle.dispatch({ type: "IMPULSE" });
    this.recordImpulseStatistics();
    this.puzzle.saveAdventureRun();
    this.saveCurrentRun();
    const failed = hasPuzzleFailed(this.puzzle.level(), this.puzzle.state());
    const won = this.completeWonLevel();
    const queuesExhausted = this.session.variant === "time-attack" && this.puzzle.queueStates().every((queue) => queue.exhausted);
    if (won) this.outcome.set("win");
    else if (failed || queuesExhausted) this.finishTimeAttack("lose");
    else this.outcome.set(null);
    return plan;
  }
  private restart(): void {
    this.stopOutcomeAudio();
    this.puzzle.dispatch({ type: "RESTART" });
    this.puzzle.saveAdventureRun();
    this.saveCurrentRun();
    this.outcome.set(null);
    this.showInfo.set(false);
    this.showSettings.set(false);
    this.selectedGemIndex.set(null);
    this.selectedGearGemIndex.set(null);
    this.selectedLinkEffectId.set(null);
    this.resetActionInstances();
    this.levelReward.set(null);
    if (this.session.variant !== "effect-playground") this.incrementStatistics({ gamesPlayed: 1 });
    this.resetTimeAttackTimer();
  }
  private continue(): void {
    this.stopOutcomeAudio();
    if (this.session.variant === "effect-playground") { this.changePlaygroundScenario(1); return; }
    void this.continueToNextLevel();
  }
  private async continueToNextLevel(): Promise<void> {
    const session = this.session;
    if (session.variant === "effect-playground") return;
    this.loadingPuzzle.set(true);
    try {
      if (session.variant === "free") {
        const overrides = this.gameplaySession.getLaunchOverrides();
        const seed = Math.floor(Math.random() * 0x7fffffff);
        this.gameplaySession.updateLaunchOverrides({ ...overrides, freeSeed: seed });
        await this.puzzle.load("free", 1, overrides?.freeDifficulty ?? "EASY", seed, overrides?.freeSlotCount, overrides?.freeEffectSelections ?? overrides?.freeEffectsEnabled ?? false);
      } else {
        await this.puzzle.load(session.variant, Math.min(RDN_MAX_LEVEL, this.puzzle.level().number + 1));
      }
      if (!this.sameSession(session, this.session)) return;
      this.outcome.set(null);
      this.showInfo.set(false);
      this.levelReward.set(null);
    } finally {
      if (this.sameSession(session, this.session)) {
        this.loadingPuzzle.set(false);
        this.resetTimeAttackTimer();
      }
    }
  }
  private resetTimeAttackTimer(): void {
    this.stopTimeAttackTimer();
    this.timeAttackAudioMarkers.clear();
    if (this.session.variant !== "time-attack") { this.timeRemaining.set(null); this.timeRemainingMs.set(null); this.timeAttackDurationSeconds = undefined; return; }
    const level = this.puzzle.level();
    const impulses = level.optimalCost?.impulses ?? 0;
    // Time Attack rewards the catalogue's planned actions, not ring travel.
    // Keep only a floor: a ceiling would flatten the per-level progression.
    const seconds = Math.max(60, level.number * 3 + impulses * 10);
    this.timeAttackDurationSeconds = seconds;
    this.timeAttackEndAt = performance.now() + seconds * 1000;
    this.timeAttackPausedAt = undefined;
    const update = () => {
      if (this.timeAttackPausedAt !== undefined || this.timeAttackEndAt === undefined || this.outcome() !== null) return;
      const remainingMs = Math.max(0, this.timeAttackEndAt - performance.now());
      const remaining = Math.ceil(remainingMs / 1000);
      this.timeRemainingMs.set(remainingMs);
      this.timeRemaining.set(remaining);
      this.updateTimeAttackAudio(remaining);
      if (remainingMs === 0) this.finishTimeAttack("lose");
    };
    update();
    this.timeAttackTimer = setInterval(update, 250);
  }
  private stopTimeAttackTimer(): void {
    if (this.timeAttackTimer !== undefined) clearInterval(this.timeAttackTimer);
    this.timeAttackTimer = undefined;
    this.timeAttackEndAt = undefined;
    this.timeAttackPausedAt = undefined;
  }
  /** Time Attack pauses while the app is backgrounded; elapsed foreground time uses the monotonic performance clock. */
  private handleTimeAttackVisibility(): void {
    if (this.session.variant !== "time-attack" || this.timeAttackEndAt === undefined) return;
    const now = performance.now();
    if (document.hidden) { this.timeAttackPausedAt = now; return; }
    if (this.timeAttackPausedAt !== undefined) {
      this.timeAttackEndAt += now - this.timeAttackPausedAt;
      this.timeAttackPausedAt = undefined;
    }
  }
  private finishTimeAttack(outcome: "win" | "lose"): void {
    if (this.outcome() !== null) return;
    this.stopTimeAttackTimer();
    this.outcome.set(outcome);
    this.playOutcomeAudio(outcome);
  }
  private resetActionInstances(): void {
    const inventory = this.state.inventoryActions();
    this.actionInstances.set(RDN_ACTION_IDS.map((id) => ({ id, charges: Math.max(0, inventory[id] ?? 0), cooldownUntil: 0 })));
  }
  private useAction(slot: number): boolean {
    if (this.session.variant === "effect-playground") return false;
    const instance = this.actionInstances()[slot];
    if (!instance || instance.charges <= 0) return false;
    const definition = RDN_ACTION_CATALOG[instance.id];
    if (!definition.modes.includes(this.session.variant) || this.outcome() || !this.canUseAction(instance.id)) return false;
    let applied = false;
    if (instance.id === "zero") applied = this.puzzle.zeroActiveTarget();
    if (instance.id === "invert") applied = this.puzzle.invertActiveTarget();
    if (instance.id === "skip") applied = this.puzzle.skipCurrentFlow();
    if (instance.id === "destroy-fire-walls") applied = this.puzzle.destroyFireWalls();
    if (instance.id === "destroy-ice-walls") applied = this.puzzle.destroyIceWalls();
    if (instance.id === "destroy-stone-walls") applied = this.puzzle.destroyStoneWalls();
    if (instance.id === "cleanse-corruption") applied = this.puzzle.cleanseCorruption();
    if (instance.id === "break-chains") applied = this.puzzle.breakChains();
    if (!applied) return false;
    const actionStatistics: Partial<Record<StatisticType, number>> = { actionsUsed: 1 };
    if (instance.id === "zero") actionStatistics.gemsReset = 1;
    if (instance.id === "invert") actionStatistics.signsInverted = 1;
    if (instance.id === "skip") actionStatistics.impulsesSkipped = 1;
    if (instance.id === "cleanse-corruption") actionStatistics.corruptionsCleansed = 1;
    if (instance.id === "break-chains") actionStatistics.chainsBroken = 1;
    if (instance.id === "destroy-fire-walls" || instance.id === "destroy-ice-walls" || instance.id === "destroy-stone-walls") {
      actionStatistics.wallsDestroyed = 1;
      actionStatistics.effectsResolved = 1;
    }
    this.incrementStatistics(actionStatistics);
    this.actionInstances.update((items) => items.map((item, index) => index === slot ? { ...item, charges: item.charges - 1 } : item));
    this.state.mutateProgress((progress) => ({ ...progress, inventory: { ...progress.inventory, actions: { ...progress.inventory.actions, [instance.id]: Math.max(0, (progress.inventory.actions[instance.id] ?? 0) - 1) }, }, lastUpdatedAt: new Date().toISOString() }));
    void this.state.persistProgressNow().catch(() => undefined);
    this.saveCurrentRun();
    if (this.completeWonLevel()) this.outcome.set("win");
    return true;
  }
  /** User actions do not dispatch an impulse, so they must finalize victory themselves. */
  private completeWonLevel(): boolean {
    if (!this.puzzle.state().won || hasPuzzleFailed(this.puzzle.level(), this.puzzle.state())) return false;
    const stars = getPuzzleStars(this.puzzle.level(), this.puzzle.state());
    if (this.session.variant !== "free" && this.session.variant !== "effect-playground") this.levelReward.set(this.recordCompletedLevel(stars));
    this.stopTimeAttackTimer();
    this.playOutcomeAudio("win", stars === 3);
    if (this.session.variant !== "effect-playground") this.puzzle.clearSavedRun(this.session.variant as "adventure" | "time-attack" | "free");
    return true;
  }
  private incrementStatistics(updates: Partial<Record<StatisticType, number>>): void {
    this.state.mutateProgress((progress) => {
      const statistics = { ...progress.statistics };
      for (const [type, amount] of Object.entries(updates) as [StatisticType, number][]) if (amount > 0) statistics[type] = (statistics[type] ?? 0) + amount;
      return { ...progress, statistics, lastUpdatedAt: new Date().toISOString() };
    });
  }
  private recordImpulseStatistics(): void {
    const events = this.puzzle.state().lastEffectEvents ?? [];
    const count = (...types: string[]): number => events.filter((event) => types.includes(event.type)).length;
    const specials = this.puzzle.state().lastOperationResults.filter((result) => result.valid && result.resourceConsumed).length;
    this.incrementStatistics({
      impulsesPlayed: 1,
      effectsResolved: count("SHIELD_DEPLETED", "WALL_BROKEN", "ICE_BROKEN", "FIRE_BROKEN", "TIMER_COMPLETED", "MIRROR_APPLIED", "GEM_AMPLIFIER_APPLIED", "GEM_INVERTER_APPLIED", "AREA_TRIGGERED", "AREA_ICE_TRIGGERED", "AREA_INVERTER_TRIGGERED"),
      wallsDestroyed: count("WALL_BROKEN", "ICE_BROKEN", "FIRE_BROKEN"), shieldsResolved: count("SHIELD_DEPLETED"),
      linksActivated: count("FLOW_PROPAGATED"), areasTriggered: count("AREA_TRIGGERED", "AREA_ICE_TRIGGERED", "AREA_INVERTER_TRIGGERED"), specialOperatorsUsed: specials,
      timersCompleted: count("TIMER_COMPLETED"), mirrorsApplied: count("MIRROR_APPLIED"),
      amplifiersApplied: count("GEM_AMPLIFIER_APPLIED"), invertersApplied: count("GEM_INVERTER_APPLIED", "AREA_INVERTER_APPLIED"),
      elementalBypasses: count("ELEMENTAL_BYPASSED"),
    });
  }
  private claimDoubleReward(): void {
    const reward = this.levelReward();
    if (!reward || reward.bonusClaimed || reward.adUnavailable) return;
    void this.rewardedAd.showLevelCompletionAd().then((watched) => {
      if (!watched) { this.levelReward.update((current) => current ? { ...current, adUnavailable: true } : current); return; }
      this.state.mutateProgress((progress) => ({ ...progress, coins: progress.coins + reward.coins, lastUpdatedAt: new Date().toISOString() }));
      void this.state.persistProgressNow().catch(() => undefined);
      this.levelReward.update((current) => current ? { ...current, bonusClaimed: true } : current);
    });
  }
  private canUseAction(id: RdnActionId): boolean {
    if (id === "zero") return this.puzzle.canZeroActiveTarget();
    if (id === "invert") return this.puzzle.canInvertActiveTarget();
    if (id === "skip") return this.puzzle.canSkipCurrentFlow();
    if (id === "destroy-fire-walls") return this.puzzle.canDestroyFireWalls();
    if (id === "destroy-ice-walls") return this.puzzle.canDestroyIceWalls();
    if (id === "destroy-stone-walls") return this.puzzle.canDestroyStoneWalls();
    if (id === "cleanse-corruption") return this.puzzle.canCleanseCorruption();
    return this.puzzle.canBreakChains();
  }
  private async loadSessionPuzzle(session: GameplaySession): Promise<void> {
    const loadingEpoch = this.beginLevelLoading();
    const overrides = this.gameplaySession.getLaunchOverrides();
    try {
      if (session.variant === "effect-playground") { this.puzzle.loadDebugLevel(this.playground.level()); return; }
      await this.puzzle.load(session.variant, session.matchLevel, overrides?.freeDifficulty ?? "EASY", overrides?.freeSeed ?? 0, overrides?.freeSlotCount, overrides?.freeEffectSelections ?? overrides?.freeEffectsEnabled ?? false);
      if (!this.sameSession(session, this.session)) return;
      this.incrementStatistics({ gamesPlayed: 1 });
      const levelId = this.puzzle.level().id;
      if (this.puzzle.hasSavedRun(session.variant, levelId)) this.resumePrompt.set(true);
    } finally {
      if (this.sameSession(session, this.session) && loadingEpoch === this.levelLoadingEpoch) {
        this.loadingPuzzle.set(false);
        await this.completeLevelLoading(loadingEpoch);
        if (loadingEpoch === this.levelLoadingEpoch && !this.resumePrompt()) this.resetTimeAttackTimer();
      }
    }
  }
  async continueSavedRun(): Promise<void> {
    const session = this.session;
    const overrides = this.gameplaySession.getLaunchOverrides();
    this.loadingPuzzle.set(true);
    let restored = false;
    try {
      restored = await this.puzzle.restoreSavedRun(session.variant as "adventure" | "time-attack" | "free", session.matchLevel, overrides?.freeSeed, overrides?.freeSlotCount, overrides?.freeEffectSelections ?? overrides?.freeEffectsEnabled ?? false);
      if (restored && this.sameSession(session, this.session)) {
        this.scene?.settleRestoredState(this.puzzle.level(), this.puzzle.state());
        this.resumePrompt.set(false);
      }
    } finally {
      if (this.sameSession(session, this.session)) {
        this.loadingPuzzle.set(false);
        if (restored) this.resetTimeAttackTimer();
      }
    }
  }
  restartSavedRun(): void {
    this.resumePrompt.set(false);
    this.puzzle.clearSavedRun(this.session.variant as "adventure" | "time-attack" | "free");
    this.puzzle.dispatch({ type: "RESTART" });
    this.resetTimeAttackTimer();
  }
  private saveCurrentRun(): void { if (this.session.variant === "effect-playground") return; const overrides = this.gameplaySession.getLaunchOverrides(); this.puzzle.saveCurrentRun(this.session.variant as "adventure" | "time-attack" | "free", overrides?.freeSeed, overrides?.freeSlotCount); }
  private changePlaygroundScenario(direction: -1 | 1): void {
    if (this.session.variant !== "effect-playground") return;
    if (direction > 0) this.playground.next(); else this.playground.previous();
    this.reloadPlaygroundLevel();
  }
  private changePlaygroundGroup(direction: -1 | 1): void {
    if (this.session.variant !== "effect-playground") return;
    if (direction > 0) this.playground.nextGroup(); else this.playground.previousGroup();
    this.reloadPlaygroundLevel();
  }
  private reloadPlaygroundLevel(): void {
    this.stopOutcomeAudio();
    this.puzzle.loadDebugLevel(this.playground.level());
    this.outcome.set(null); this.showInfo.set(false); this.selectedGemIndex.set(null); this.selectedGearGemIndex.set(null); this.selectedLinkEffectId.set(null);
  }
  private exitGameplay(): void {
    // Do not depend solely on Ionic's cached-view lifecycle for this transition.
    this.stopOutcomeAudio();
    this.audio.playMusic("menu.main");
    void this.nav.go("/hub");
  }
  private selectAudioPack(packId: string): void {
    const progress = this.state.progress();
    if (!this.audio.audioPacks.some((pack) => pack.id === packId) || !ownsCosmetic(progress, audioCosmeticId(packId)) || selectedAudioPack(progress) === packId) return;
    this.state.mutateProgress((current) => ({ ...current, selectedAudioPack: packId, lastUpdatedAt: new Date().toISOString() }));
    this.audio.playUi("confirm");
    void this.state.persistProgressNow().catch(() => undefined);
  }
  private pauseTimeAttackForView(): void {
    if (this.session.variant !== "time-attack" || this.timeAttackEndAt === undefined || this.timeAttackPausedAt !== undefined) return;
    this.timeAttackPausedAt = performance.now();
    if (this.timeAttackTimer !== undefined) clearInterval(this.timeAttackTimer);
    this.timeAttackTimer = undefined;
  }
  private resumeTimeAttackAfterView(): void {
    if (this.session.variant !== "time-attack" || this.timeAttackEndAt === undefined || this.timeAttackPausedAt === undefined || this.outcome() !== null) return;
    const now = performance.now();
    this.timeAttackEndAt += now - this.timeAttackPausedAt;
    this.timeAttackPausedAt = undefined;
    const update = () => {
      if (this.timeAttackPausedAt !== undefined || this.timeAttackEndAt === undefined || this.outcome() !== null) return;
      const remainingMs = Math.max(0, this.timeAttackEndAt - performance.now());
      this.timeRemainingMs.set(remainingMs);
      this.timeRemaining.set(Math.ceil(remainingMs / 1000));
      this.updateTimeAttackAudio(Math.ceil(remainingMs / 1000));
      if (remainingMs === 0) this.finishTimeAttack("lose");
    };
    update();
    this.timeAttackTimer = setInterval(update, 250);
  }
  private playModeMusic(): void {
    const cue = this.session.variant === "free" ? MODE_AUDIO_CONFIG.FREE.music
      : this.session.variant === "time-attack" ? MODE_AUDIO_CONFIG.TIME_ATTACK.music
      : MODE_AUDIO_CONFIG.ADVENTURE.music;
    this.audio.playMusic(cue);
  }
  private playOutcomeAudio(outcome: "win" | "lose", perfect = false): void {
    this.stopOutcomeAudio();
    this.outcomeCue = outcome === "win" ? perfect ? "game.perfect" : "game.win" : "game.fail";
    this.audio.playLoopingSfx(this.outcomeCue);
    this.audio.duckMusic(.05);
  }
  private stopOutcomeAudio(): void {
    if (this.outcomeCue) this.audio.stopSfx(this.outcomeCue);
    this.outcomeCue = null;
    this.audio.restoreMusic();
  }
  private updateTimeAttackAudio(remaining: number): void {
    if (this.session.variant !== "time-attack") return;
    const intensity = remaining <= 10 ? "CRITICAL" : remaining <= 20 ? "WARNING" : "NORMAL";
    this.audio.setTimeAttackIntensity(intensity);
    const marker = remaining === 20 || remaining === 10 || remaining === 5 || remaining === 3 || remaining === 2 || remaining === 1 ? remaining : undefined;
    if (marker === undefined || this.timeAttackAudioMarkers.has(marker)) return;
    this.timeAttackAudioMarkers.add(marker);
    this.audio.playSfx(marker === 20 ? "time.warning" : "time.critical");
  }
  private sameSession(a: GameplaySession, b: GameplaySession): boolean {
    return a.launchId === b.launchId;
  }
  private recordCompletedLevel(stars: number): { coins: number; bonusClaimed: boolean; adUnavailable: boolean } {
    const completedLevel = this.puzzle.level().number;
    const modeId = this.session.modeId;
    const levelKey = String(completedLevel);
    const normalizedStars = Math.max(1, Math.min(3, Math.floor(stars)));
    const previousStars = Math.max(0, Math.min(3, this.state.progress().gameModeLevelStars?.[modeId]?.[levelKey] ?? 0));
    const coins = previousStars >= 3 ? RDN_LEVEL_COIN_REWARDS.perfectReplayCoins : Math.max(0, rdnCoinsForStars(normalizedStars) - (previousStars > 0 ? rdnCoinsForStars(previousStars) : 0));
    this.state.mutateProgress((progress) => ({
      ...progress,
      coins: progress.coins + coins,
      statistics: {
        ...progress.statistics,
        levelsCompleted: (progress.statistics.levelsCompleted ?? 0) + 1,
        highestLevelReached: Math.max(progress.statistics.highestLevelReached ?? 0, completedLevel),
      },
      gameModeLevels: {
        ...(progress.gameModeLevels ?? {}),
        [modeId]: Math.max(0, Math.min(RDN_MAX_LEVEL, Math.max(progress.gameModeLevels?.[modeId] ?? 0, completedLevel))),
      },
      gameModeLevelStars: {
        ...(progress.gameModeLevelStars ?? {}),
        [modeId]: {
          ...(progress.gameModeLevelStars?.[modeId] ?? {}),
          [levelKey]: Math.max(progress.gameModeLevelStars?.[modeId]?.[levelKey] ?? 0, normalizedStars),
        },
      },
      lastUpdatedAt: new Date().toISOString(),
    }));
    void this.state.persistProgressNow().catch(() => undefined);
    return { coins, bonusClaimed: false, adUnavailable: false };
  }
}
