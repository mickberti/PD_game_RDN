import { CommonModule } from "@angular/common";
import { Component, computed, inject, signal } from "@angular/core";
import { IonContent, IonFooter, IonHeader, IonIcon, IonRange, IonToolbar } from "@ionic/angular/standalone";
import { saveOutline } from "ionicons/icons";
import { ThemeService } from "../../core/services/app/theme/theme.service";
import { UIHeaderComponent } from "src/app/shared/components/ui-header.component";
import { UIBottomNavComponent } from "src/app/shared/components/ui-bottom-nav.component";
import { AppNavigationService } from "../../core/services/app/navigation/app-navigation.service";
import { UIFloatingPanelComponent } from "../../shared/basic/ui-floating-panel.component";
import { FloatingNavigationService } from "../../core/services/app/navigation/floating-navigation.service";
import { GameStateService } from "../../core/services/state/game-state.service";
import { ProgressService } from "../../core/services/data/remote/progress.service";
import { GameProgress } from "../../core/models/remote/progress.models";
import { ModeItem, PriceItem } from "../../core/models/game.models";
import { GameEvent } from "../../core/models/remote/event.model";
import { ModeBoxComponent } from "../../shared/components/box/ui-mode-box.component";
import { UIEventBoxComponent } from "../../shared/components/box/ui-event-box.component";
import { UIEventDetailPopupComponent } from "../../shared/components/popup/ui-event-detail-popup.component";
import { UIButtonSpriteComponent } from "../../shared/basic/ui-button-sprite.component";
import { EventActivationService } from "../../core/services/progression/event-activation.service";
import { GameplaySessionService } from "../../core/services/gameplay/gameplay-session.service";
import { RDN_MAX_LEVEL } from "../../core/game/phaser/config/levels.config";
import { PuzzleDifficulty } from "../../core/game/phaser/puzzle.types";
import { FreeEffectSelections } from "../../core/models/gameplay-session.model";
import { AudioService } from "../../core/audio/audio.service";
import { LanguageService } from "../../core/services/app/i18n/language.service";
import { findProgressDifferences } from "./progress-differences";

const ACTIVE_GAME_MODE_IDS = new Set(["adventure", "time-attack", "free", "ranked"]);

type HubListItem =
  | { type: "mode"; item: ModeItem }
  | { type: "event"; item: GameEvent };

interface LevelPickerItem {
  number: number;
  unlocked: boolean;
  stars: number;
}

@Component({
  selector: "app-hub",
  standalone: true,
  imports: [IonHeader, IonToolbar, UIHeaderComponent, IonFooter, UIBottomNavComponent, IonContent, IonIcon, IonRange, CommonModule, UIFloatingPanelComponent, ModeBoxComponent, UIEventBoxComponent, UIEventDetailPopupComponent, UIButtonSpriteComponent],
  template: `
    <ion-header>
      <ion-toolbar>
        <ui-header [title]="i18n.t('gameModes')" backPath="/hub" styleClass="hub-header"></ui-header>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div class="screen hub-screen">
        @if (state.hasProgressSyncConflict()) {
          <div class="hub-connection-message" role="alert">
            <p>{{ i18n.t('progressConflict') }}</p>
            <button type="button" class="hub-recovery-button" (click)="openRecoveryConfirmation()">{{ i18n.t('compareProgress') }}</button>
            @if (isAdmin()) {
              <button type="button" class="hub-recovery-button" (click)="openAdminDifferences()">{{ i18n.t('adminProgressDifferences') }}</button>
            }
          </div>
        } @else if (connectionMessage()) {
          <p class="hub-connection-message" role="alert">{{ i18n.t(connectionMessage()!) }}</p>
        } @else if (state.hasPendingProgressSync()) {
          <p class="hub-connection-message hub-connection-message--pending" role="status"><ion-icon [icon]="saveOutline" aria-hidden="true" />{{ i18n.t('pendingSync') }}</p>
        }
        @if (showRecoveryConfirmation()) {
          <div class="level-picker-backdrop" role="presentation">
            <section class="level-picker" role="dialog" aria-modal="true" [attr.aria-label]="i18n.t('resolveConflict')">
              <h2>{{ i18n.t('chooseProgress') }}</h2>
              <p>{{ i18n.t('onDevice') }}: {{ formatProgressDate(state.progress().lastUpdatedAt) }}</p>
              @if (cloudProgressPreview(); as preview) {
                <p>{{ i18n.t('inCloud') }}: {{ preview.exists ? formatProgressDate(preview.progress.lastUpdatedAt) : i18n.t('noSave') }}</p>
                <p>{{ i18n.t('unchosenReplaced') }}</p>
              } @else if (recoveringConflict()) {
                <p>{{ i18n.t('loadingCloudSave') }}</p>
              }
              @if (recoveryChoice() === 'local') {
                <p>{{ i18n.t('confirmLocalProgress') }}</p>
              } @else if (recoveryChoice() === 'cloud') {
                <p>{{ i18n.t('confirmCloudProgress') }}</p>
              }
              @if (recoveryError()) { <p role="alert">{{ i18n.t(recoveryError()!) }}</p> }
              @if (isAdmin() && showAdminDifferences() && cloudProgressPreview()) {
                <section class="hub-progress-differences" [attr.aria-label]="i18n.t('adminProgressDifferences')">
                  <h3>{{ i18n.t('adminProgressDifferences') }} ({{ progressDifferences().length }})</h3>
                  @if (progressDifferences().length === 0) {
                    <p>{{ i18n.t('noProgressDifferences') }}</p>
                  } @else {
                    <div class="hub-progress-differences__list">
                      @for (difference of progressDifferences(); track difference.path) {
                        <div class="hub-progress-differences__item">
                          <strong>{{ difference.path }}</strong>
                          <div class="hub-progress-differences__values">
                            <div class="hub-progress-differences__local"><span>{{ i18n.t('onDevice') }}</span><code>{{ formatDifferenceValue(difference.localValue) }}</code></div>
                            <div><span>{{ i18n.t('inCloud') }}</span><code>{{ formatDifferenceValue(difference.cloudValue) }}</code></div>
                          </div>
                        </div>
                      }
                    </div>
                  }
                </section>
              }
              <div class="hub-recovery-actions">
                <button type="button" [disabled]="recoveringConflict()" (click)="closeRecoveryConfirmation()">{{ i18n.t('cancel') }}</button>
                @if (!cloudProgressPreview()) {
                  <button type="button" [disabled]="recoveringConflict()" (click)="refreshCloudProgressPreview()">{{ i18n.t('retryCloudRead') }}</button>
                }
                @if (recoveryChoice()) {
                  <button type="button" [disabled]="recoveringConflict()" (click)="recoveryChoice.set(null)">{{ i18n.t('back') }}</button>
                  <button type="button" [disabled]="recoveringConflict() || !cloudProgressPreview()" (click)="confirmRecoveryChoice()">{{ i18n.t('confirm') }}</button>
                } @else {
                  <button type="button" [disabled]="recoveringConflict() || !cloudProgressPreview()" (click)="recoveryChoice.set('cloud')">{{ i18n.t('keepCloud') }}</button>
                  <button type="button" [disabled]="recoveringConflict() || !cloudProgressPreview()" (click)="recoveryChoice.set('local')">{{ i18n.t('keepLocal') }}</button>
                }
              </div>
            </section>
          </div>
        }
        <section class="screen-list hub-list">
          @for (entry of hubItems(); track trackHubItem(entry)) {
            @if (entry.type === "mode") {
              <ui-mode-box [mode]="entry.item" (modeSelected)="openMode($event)" (selectLevels)="openLevelPicker($event)" />
            } @else {
			  <ui-event-box  [event]="entry.item" (selected)="openEvent($event)" />
            }
          }
        </section>

        <ui-event-detail-popup
          *ngIf="selectedEvent() as event"
          [event]="event"
          [priceItem]="eventPrice(event)"
          [primaryLabel]="eventPrimaryLabel(event)"
          [primaryDisabled]="isEventAlreadyActive(event)"
          [onPrimaryAction]="activateEvent"
          [onDismiss]="closeEventDetail"
        />

        @if (levelPickerMode(); as mode) {
          <div class="level-picker-backdrop" role="presentation" (click)="closeLevelPicker()">
            <section class="level-picker" role="dialog" aria-modal="true" [attr.aria-label]="i18n.t('levels') + ' ' + i18n.t('mode.' + mode.id + '.title', mode.title)" (click)="$event.stopPropagation()">
              <header class="level-picker__header">
                <div>
                  <span>{{ i18n.t('selectLevel') }}</span>
                  <h2>{{ i18n.t('mode.' + mode.id + '.title', mode.title) }}</h2>
                  <p>★ {{ totalStars(mode) }} / {{ maxGameStars }} {{ i18n.t('starsCollected') }}</p>
                </div>
                <button type="button" class="level-picker__close" (click)="closeLevelPicker()" [attr.aria-label]="i18n.t('closeLevelPicker')">×</button>
              </header>
              <div class="level-picker__grid">
                @for (level of levelsFor(mode); track level.number) {
                  <button
                    type="button"
                    class="level-picker__level"
                    [class.level-picker__level--locked]="!level.unlocked"
                    [disabled]="!level.unlocked"
                    (click)="openLevel(mode, level.number)"
                    [attr.aria-label]="level.unlocked ? i18n.t('playLevel') + ' ' + level.number : i18n.t('level') + ' ' + level.number + ' ' + i18n.t('locked')"
                  >
                    <strong>{{ level.number }}</strong>
                    <span>{{ level.unlocked ? starLabel(level.stars) : '🔒' }}</span>
                  </button>
                }
              </div>
            </section>
          </div>
        }
        @if (freeMode(); as mode) {
          <div class="level-picker-backdrop" role="presentation" (click)="freeMode.set(null)">
            <section class="level-picker free-picker" role="dialog" aria-modal="true" [attr.aria-label]="i18n.t('freeSettings')" (click)="$event.stopPropagation()">
              <header class="level-picker__header"><div><span>{{ i18n.t('freeMode') }}</span><h2>{{ i18n.t('configureChallenge') }}</h2><p>{{ i18n.t('unlimitedGames') }}</p></div><ui-button-sprite class="level-picker__close" styleClass="popup-close-button" size="md" [frame]="{ name: 'icon-close-large', effect: 'none' }" (pressed)="freeMode.set(null)" [ariaLabel]="i18n.t('closeFreeSettings')" /></header>
              <section class="free-picker__section" aria-labelledby="free-spheres-label">
                <div class="free-picker__heading"><span id="free-spheres-label">{{ i18n.t('operationalSpheres') }}</span><strong>{{ freeSlotCount() }}</strong></div>
                <div class="free-picker__tick-labels" aria-hidden="true">@for (count of freeSlotCounts; track count) { <span [class.free-picker__tick-label--selected]="freeSlotCount() === count">{{ count }}</span> }</div>
                <ion-range class="free-picker__range" [min]="4" [max]="9" [step]="1" [snaps]="true" [ticks]="true" [value]="freeSlotCount()" (ionChange)="onFreeSlotCountChange($event)" [attr.aria-label]="i18n.t('sphereCount')"></ion-range>
              </section>










              <section class="free-picker__section" aria-labelledby="free-effects-label">
                <div class="free-picker__heading"><span id="free-effects-label">{{ i18n.t('activeEffects') }}</span><strong>{{ enabledEffectCount() }}/3</strong></div>
                <div class="free-picker__effects" role="group" [attr.aria-label]="i18n.t('effectCategories')">
                  @for (effect of freeEffectOptions; track effect.key) { <button type="button" class="free-picker__effect" [class.free-picker__effect--enabled]="freeEffectSelections()[effect.key]" [attr.aria-pressed]="freeEffectSelections()[effect.key]" (click)="toggleFreeEffect(effect.key)"><span>{{ i18n.t('effectCategory.' + effect.key, effect.label) }}</span><small>{{ i18n.t(freeEffectSelections()[effect.key] ? 'on' : 'off') }}</small></button> }
                </div>
              </section>
              <section class="free-picker__section" aria-labelledby="free-difficulty-label">
                <div class="free-picker__heading"><span id="free-difficulty-label">{{ i18n.t('difficulty') }}</span><strong>{{ i18n.t(freeDifficulty()) }}</strong></div>
                <div class="free-picker__difficulty-labels" aria-hidden="true">@for (difficulty of freeDifficulties; track difficulty) { <span [class.free-picker__difficulty-label--selected]="freeDifficulty() === difficulty">{{ i18n.t(difficulty) }}</span> }</div>
                <ion-range class="free-picker__range" [min]="0" [max]="3" [step]="1" [snaps]="true" [ticks]="true" [value]="freeDifficultyIndex()" (ionChange)="onFreeDifficultyChange($event)" [attr.aria-label]="i18n.t('difficulty')"></ion-range>
                <p class="free-picker__description">{{ freeDescription(freeDifficulty()) }}</p>
              </section>
              <button type="button" class="free-picker__start" (click)="startFree(mode)">{{ i18n.t('startGame') }}</button>
            </section>
          </div>
        }
      </div>

      <ui-floating-panel
        *ngIf="false"
        slot="fixed"
        title="Mario Rossi"
        subtitle="Cliente selezionato · Pratica #1234"
        initials="MR"
        status="active"
        [actions]="contextActions">
      </ui-floating-panel>
    </ion-content>

    <ion-footer>
      <ion-toolbar>
        <ui-bottom-nav />
      </ion-toolbar>
    </ion-footer>
  `,
  styles: [`
    .hub-list { display: grid; gap: 18px; padding-bottom: 96px; }
    .hub-connection-message { margin: 12px 0; padding: 12px; border: 1px solid #e0b959; border-radius: 10px; color: #ffe8a0; background: #292015; }
    .hub-connection-message--pending { display: flex; align-items: center; gap: 8px; }
    .hub-connection-message--pending ion-icon { flex: none; font-size: 1.2rem; }
    .hub-connection-message p { margin: 0 0 10px; }
    .hub-recovery-button, .hub-recovery-actions button { min-height: 40px; padding: 8px 14px; border: 1px solid #e0b959; border-radius: 8px; color: #ffe8a0; background: #47321a; }
    .hub-recovery-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 20px; }
    .level-picker-backdrop { position: fixed; z-index: 1000; inset: 0; display: grid; place-items: center; padding: 20px; background: rgba(3, 5, 10, .76); }
    .level-picker { width: min(560px, 100%); max-height: min(680px, calc(100dvh - 40px)); overflow: auto; border: 2px solid #b98c38; border-radius: 22px; padding: 20px; color: #f7e9c7; background: linear-gradient(145deg, #292015, #0d1219); box-shadow: 0 20px 65px rgba(0, 0, 0, .65); }
    .level-picker__header { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
    .level-picker__header span { color: #e0b959; font-size: .72rem; font-weight: 800; letter-spacing: .12em; }
    .level-picker__header h2 { margin: 4px 0; font-size: 1.5rem; }
    .level-picker__header p { margin: 0; color: #ffdc6d; font-weight: 800; }
    .level-picker__close { width: 36px; height: 36px;color: #ffe8a0; background: rgba(0, 0, 0, .32); font-size: 1.5rem; }
    .level-picker__grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; }
    .level-picker__level { display: grid; min-height: 65px; place-items: center; gap: 4px; border: 1px solid #bf9042; border-radius: 12px; color: #ffedbe; background: rgba(104, 69, 25, .42); }
    .level-picker__level strong { font-size: 1.1rem; }
    .level-picker__level span { min-height: 16px; color: #ffdc5f; font-size: .76rem; letter-spacing: -1px; }
    .level-picker__level--locked { border-color: rgba(255,255,255,.12); color: rgba(255,255,255,.35); background: rgba(0,0,0,.25); }
    .level-picker__level--locked span { color: rgba(255,255,255,.32); letter-spacing: 0; }
    .free-picker { --bar-background: rgba(8, 29, 38, .86); --bar-background-active: #f4bf4c; --bar-height: 8px; --knob-background: #fff0ab; --knob-size: 22px; position: relative; border: 0; border-radius: 0; padding: 42px 46px 38px; background: url('/assets/ui/fantasy_bg/panel/panel2-set2.png') center / 100% 100% no-repeat; filter: drop-shadow(0 20px 30px rgba(0, 0, 0, .58)); }
    .free-picker > * { position: relative; z-index: 1; }
    .free-picker .level-picker__header { margin-bottom: 12px; }
    .free-picker__section { margin-top: 16px; padding: 12px 14px 10px; border: 1px solid rgba(255, 212, 105, .33); border-radius: 12px; background: rgba(5, 20, 29, .5); box-shadow: inset 0 1px rgba(255, 246, 195, .12); }
    .free-picker__heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; color: #f4d47b; font-size: .75rem; font-weight: 900; letter-spacing: .11em; }
    .free-picker__heading strong { color: #fff0ad; font-size: 1rem; letter-spacing: .04em; }
    .free-picker__tick-labels, .free-picker__difficulty-labels { display: grid; align-items: end; margin: 10px 8px -5px; color: #b5c8c7; font-size: .74rem; font-weight: 900; text-align: center; }
    .free-picker__tick-labels { grid-template-columns: repeat(6, 1fr); }
    .free-picker__difficulty-labels { grid-template-columns: repeat(4, 1fr); font-size: .62rem; letter-spacing: .02em; }
    .free-picker__tick-label--selected, .free-picker__difficulty-label--selected { color: #ffea91; text-shadow: 0 0 10px rgba(255, 204, 84, .72); }
    .free-picker__range { padding: 10px 0 0; }
    .free-picker__range::part(tick) { width: 3px; height: 12px; border-radius: 2px; background: #8eb5b7; }
    .free-picker__range::part(tick-active) { background: #ffe487; }
    .free-picker__effects { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-top: 10px; }
    .free-picker__effect { display: grid; min-height: 58px; gap: 3px; place-items: center; border: 1px solid rgba(167, 204, 197, .42); border-radius: 9px; color: #bdcecd; background: rgba(4, 18, 27, .7); font-weight: 900; letter-spacing: .04em; }
    .free-picker__effect small { color: #778c92; font-size: .62rem; }
    .free-picker__effect--enabled { border-color: #f4ca58; color: #fff0ac; background: linear-gradient(180deg, rgba(134, 98, 31, .76), rgba(31, 74, 65, .82)); box-shadow: inset 0 0 16px rgba(255, 219, 112, .22), 0 0 12px rgba(255, 203, 75, .15); }
    .free-picker__effect--enabled small { color: #93f0b9; }
    .free-picker__description { min-height: 18px; margin: 4px 0 0; color: #c6ddd7; font-size: .78rem; text-align: center; }
    .free-picker__start { width: 100%; min-height: 48px; margin-top: 18px; border: 1px solid #ffdf72; border-radius: 11px; color: #fff4bd; background: linear-gradient(180deg, #a76d1e, #623b12); box-shadow: inset 0 1px rgba(255,255,255,.34), 0 5px 0 #2e1a08; font-weight: 900; letter-spacing: .1em; }
    @media (max-width: 420px) { .free-picker { padding: 36px 34px 32px; } .free-picker::before { inset: 24px; } .free-picker__difficulty-labels { font-size: .54rem; } }
  `],
})
export class HubPage {
  readonly saveOutline = saveOutline;
  private readonly audio = inject(AudioService);
  readonly theme = inject(ThemeService);
  readonly nav = inject(AppNavigationService);
  readonly i18n = inject(LanguageService);
  readonly floating = inject(FloatingNavigationService);
  readonly state = inject(GameStateService);
  private readonly progressService = inject(ProgressService);
  private readonly eventActivation = inject(EventActivationService);
  private readonly gameplaySession = inject(GameplaySessionService);

  readonly selectedEvent = signal<GameEvent | null>(null);
  readonly levelPickerMode = signal<ModeItem | null>(null);
  readonly freeMode = signal<ModeItem | null>(null);
  readonly freeDifficulties: readonly PuzzleDifficulty[] = ["EASY", "NORMAL", "HARD", "EXPERT"];
  readonly freeSlotCounts = [4, 5, 6, 7, 8, 9] as const;
  readonly freeSlotCount = signal<number>(4);
  readonly freeDifficulty = signal<PuzzleDifficulty>("EASY");
  readonly freeEffectSelections = signal<FreeEffectSelections>({ gem: false, link: false, area: false });
  readonly connectionMessage = signal<string | null>(null);
  readonly showRecoveryConfirmation = signal(false);
  readonly recoveringConflict = signal(false);
  readonly recoveryError = signal<string | null>(null);
  readonly cloudProgressPreview = signal<{ progress: GameProgress; exists: boolean } | null>(null);
  readonly recoveryChoice = signal<'cloud' | 'local' | null>(null);
  readonly showAdminDifferences = signal(false);
  readonly isAdmin = computed(() => this.state.user() !== null && this.state.player()?.role === 'admin');
  readonly progressDifferences = computed(() => {
    const preview = this.cloudProgressPreview();
    return this.isAdmin() && preview ? findProgressDifferences(this.state.progress(), preview.progress) : [];
  });
  private checkingConnection = false;
  constructor() { this.audio.playMusic("menu.main"); }
  /** Re-applies menu audio when Ionic restores this cached page after a game. */
  ionViewDidEnter(): void { this.audio.playMusic("menu.main"); }
  readonly freeEffectOptions: readonly { key: keyof FreeEffectSelections; label: string }[] = [
    { key: "gem", label: "GEMMA" }, { key: "link", label: "LINK" }, { key: "area", label: "AREA" },
  ];
  readonly freeDifficultyIndex = computed(() => this.freeDifficulties.indexOf(this.freeDifficulty()));
  readonly enabledEffectCount = computed(() => Object.values(this.freeEffectSelections()).filter(Boolean).length);
  readonly maxGameStars = RDN_MAX_LEVEL * 3;
  readonly highlightEvents = computed(() => this.state.events().filter((event) => event.type === "highlight"));
  readonly hubItems = computed<HubListItem[]>(() => this.buildHubItems(
    this.theme.modes().filter((mode) => ACTIVE_GAME_MODE_IDS.has(mode.id)),
    this.highlightEvents(),
  ));

  contextActions = this.floating.contextActions;

  openMode(mode: ModeItem): void {
    if (mode.disabled) return;
    if (mode.id === "ranked") { this.nav.go("/award"); return; }
    if (mode.id === "free") { this.freeMode.set(mode); return; }
    const completedLevel = Math.max(0, Math.min(RDN_MAX_LEVEL, this.state.progress().gameModeLevels?.[mode.id] ?? 0));
    this.launchLevel(mode, Math.min(RDN_MAX_LEVEL, completedLevel + 1));
  }

  async startFree(mode: ModeItem): Promise<void> {
    if (!await this.canStartOnline()) return;
    const selections = this.freeEffectSelections();
    const session = this.gameplaySession.startSession(mode, 1, mode.mastery ?? 1, { variant: "free", overrides: { freeDifficulty: this.freeDifficulty(), freeSeed: Math.floor(Math.random() * 0x7fffffff), freeSlotCount: this.freeSlotCount(), freeEffectsEnabled: this.enabledEffectCount() > 0, freeEffectSelections: selections } });
    this.freeMode.set(null); this.nav.go(this.gameplaySession.getRouteForVariant(session.variant));
  }
  onFreeSlotCountChange(event: Event): void { this.freeSlotCount.set(Number((event as CustomEvent<{ value: number }>).detail.value)); }
  onFreeDifficultyChange(event: Event): void { this.freeDifficulty.set(this.freeDifficulties[Math.round(Number((event as CustomEvent<{ value: number }>).detail.value))] ?? "EASY"); }
  toggleFreeEffect(effect: keyof FreeEffectSelections): void { this.freeEffectSelections.update((selections) => ({ ...selections, [effect]: !selections[effect] })); }
  freeDescription(difficulty: PuzzleDifficulty): string { return this.i18n.t(`freeDescription${difficulty}`); }

  openLevelPicker(mode: ModeItem): void {
    if (mode.disabled) return;
    this.levelPickerMode.set(mode);
  }

  closeLevelPicker(): void {
    this.levelPickerMode.set(null);
  }

  openLevel(mode: ModeItem, level: number): void {
    if (mode.disabled) return;
    if (level > this.unlockedThrough(mode)) return;
    this.closeLevelPicker();
    this.launchLevel(mode, level);
  }

  levelsFor(mode: ModeItem): LevelPickerItem[] {
    const unlockedThrough = this.unlockedThrough(mode);
    const stars = this.state.progress().gameModeLevelStars?.[mode.id] ?? {};
    return Array.from({ length: RDN_MAX_LEVEL }, (_, index) => {
      const number = index + 1;
      return { number, unlocked: number <= unlockedThrough, stars: Math.max(0, Math.min(3, Number(stars[String(number)]) || 0)) };
    });
  }

  totalStars(mode: ModeItem): number {
    return Object.values(this.state.progress().gameModeLevelStars?.[mode.id] ?? {})
      .reduce((total, stars) => total + Math.max(0, Math.min(3, Number(stars) || 0)), 0);
  }

  starLabel(stars: number): string {
    return stars > 0 ? "★".repeat(stars) + "☆".repeat(3 - stars) : "☆☆☆";
  }

  private unlockedThrough(mode: ModeItem): number {
    const completedLevel = Math.max(0, Math.min(RDN_MAX_LEVEL, this.state.progress().gameModeLevels?.[mode.id] ?? 0));
    return Math.min(RDN_MAX_LEVEL, completedLevel + 1);
  }

  private async launchLevel(mode: ModeItem, matchLevel: number): Promise<void> {
    if (mode.disabled) return;
    if (!await this.canStartOnline()) return;
    const session = this.gameplaySession.startSession(mode, matchLevel, mode.mastery ?? 1);
    this.nav.go(this.gameplaySession.getRouteForVariant(session.variant));
  }

  openEvent(event: GameEvent): void {
    this.selectedEvent.set(event);
    this.audio.playUi("open");
  }

  readonly closeEventDetail = (): void => {
    this.selectedEvent.set(null);
    this.audio.playUi("close");
  };

  readonly activateEvent = async (event: GameEvent | null): Promise<void> => {
    if (!event || this.eventActivation.isActive(event, this.state.progress())) return;
    if (!await this.canStartOnline()) return;
    const nextProgress = this.eventActivation.activate(event, this.state.progress());
    if (!nextProgress) return;
    this.state.updateProgress(nextProgress);
    this.audio.playUi("confirm");
    await this.state.persistProgressNow().catch(() => undefined);
    this.selectedEvent.set(null);
  };

  private async canStartOnline(): Promise<boolean> {
    if (this.checkingConnection) return false;
    if (this.state.hasProgressSyncConflict()) {
      this.connectionMessage.set('syncConflictMessage');
      return false;
    }
    const uid = this.state.user()?.uid;
    if (!uid || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      this.connectionMessage.set('connectionRequired');
      return false;
    }

    this.checkingConnection = true;
    try {
      await this.progressService.loadUserProgress(uid);
      if (this.state.hasPendingProgressSync()) {
        await this.state.persistProgressNow();
        if (this.state.hasPendingProgressSync()) {
          this.connectionMessage.set('syncPendingRetry');
          return false;
        }
      }
      this.connectionMessage.set(null);
      return true;
    } catch {
      this.connectionMessage.set(this.state.hasProgressSyncConflict()
        ? 'syncConflictMessage'
        : 'firebaseUnavailable');
      return false;
    } finally {
      this.checkingConnection = false;
    }
  }

  formatProgressDate(value: string): string {
    const date = new Date(value);
    return Number.isFinite(date.getTime()) && date.getTime() > 0
      ? new Intl.DateTimeFormat(this.i18n.activeLanguage(), { dateStyle: 'medium', timeStyle: 'short' }).format(date)
      : this.i18n.t('dateUnavailable');
  }

  async openRecoveryConfirmation(): Promise<void> {
    this.showAdminDifferences.set(false);
    this.showRecoveryConfirmation.set(true);
    this.cloudProgressPreview.set(null);
    this.recoveryChoice.set(null);
    await this.refreshCloudProgressPreview();
  }

  async openAdminDifferences(): Promise<void> {
    if (!this.isAdmin() || !this.state.hasProgressSyncConflict()) return;
    await this.openRecoveryConfirmation();
    this.showAdminDifferences.set(true);
  }

  formatDifferenceValue(value: unknown): string {
    return value === undefined ? this.i18n.t('missingProgressValue') : JSON.stringify(value);
  }

  closeRecoveryConfirmation(): void {
    this.showRecoveryConfirmation.set(false);
    this.cloudProgressPreview.set(null);
    this.recoveryChoice.set(null);
    this.recoveryError.set(null);
    this.showAdminDifferences.set(false);
  }

  async refreshCloudProgressPreview(): Promise<void> {
    if (this.recoveringConflict()) return;
    this.recoveryError.set(null);
    this.recoveringConflict.set(true);
    try {
      const uid = this.state.user()?.uid;
      if (!uid) throw new Error('PROGRESS_CONFLICT_RECOVERY_UNAVAILABLE');
      const preview = await this.progressService.loadUserProgressPreview(uid);
      if (this.state.user()?.uid !== uid || !this.showRecoveryConfirmation()) return;
      this.cloudProgressPreview.set(preview);
    } catch {
      this.recoveryError.set('cloudReadError');
    } finally {
      this.recoveringConflict.set(false);
    }
  }

  async confirmRecoveryChoice(): Promise<void> {
    const choice = this.recoveryChoice();
    const preview = this.cloudProgressPreview();
    if (this.recoveringConflict() || !choice || !preview) return;
    this.recoveryError.set(null);
    this.recoveringConflict.set(true);
    try {
      if (choice === 'local') {
        await this.state.useLocalProgressAfterConflict(preview.progress, preview.exists);
      } else {
        await this.state.useCloudProgressAfterConflict(preview.progress, preview.exists);
      }
      this.closeRecoveryConfirmation();
      this.connectionMessage.set(null);
    } catch (error) {
      if (error instanceof Error && error.message === 'PROGRESS_SYNC_CONFLICT') {
        this.cloudProgressPreview.set(null);
        this.recoveryChoice.set(null);
        this.recoveryError.set('cloudChanged');
      } else {
        this.recoveryError.set('resolveError');
      }
    } finally {
      this.recoveringConflict.set(false);
    }
  }

  eventPrice(event: GameEvent): PriceItem {
    return this.eventActivation.resolvePrice(event);
  }

  eventPrimaryLabel(event: GameEvent): string {
    return this.isEventAlreadyActive(event) ? this.i18n.t('eventPurchased') : this.i18n.t('buyEvent');
  }

  isEventAlreadyActive(event: GameEvent): boolean {
    return this.eventActivation.isActive(event, this.state.progress());
  }

  trackHubItem(entry: HubListItem): string {
    return `${entry.type}-${entry.item.id}`;
  }

  private buildHubItems(modes: ModeItem[], events: GameEvent[]): HubListItem[] {
    const items: HubListItem[] = [];
    const maxCycles = Math.ceil(modes.length / 2);

    for (let cycle = 0; cycle < maxCycles; cycle += 1) {
      const firstMode = modes[cycle * 2];
      const secondMode = modes[cycle * 2 + 1];
      const event = events[cycle];

      if (firstMode) {
        items.push({ type: "mode", item: firstMode });
      }
      if (secondMode) {
        items.push({ type: "mode", item: secondMode });
      }
      if (event) {
        items.push({ type: "event", item: event });
      }
    }

    if (events.length > maxCycles) {
      items.push(...events.slice(maxCycles).map((event) => ({ type: "event" as const, item: event })));
    }

    return items;
  }
}
