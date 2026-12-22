import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { IonContent, IonFooter, IonHeader, IonToolbar } from "@ionic/angular/standalone";
import { audioCosmeticId, ownsCosmetic, selectedAudioPack, selectedVisualSet, VISUAL_SET_NAMES, VisualSet, visualCosmeticId } from "../../core/models/cosmetics.config";
import { UIButtonComponent } from "src/app/shared/basic/ui-button.component";
import { UISettingChestComponent } from "src/app/shared/components/box/ui-setting-box.component";
import { UIPanelComponent } from "src/app/shared/basic/ui-panel.component";
import { LanguageService } from "../../core/services/app/i18n/language.service";
import { AppNavigationService } from "../../core/services/app/navigation/app-navigation.service";
import { UIHeaderComponent } from "src/app/shared/components/ui-header.component";
import { UIBottomNavComponent } from "src/app/shared/components/ui-bottom-nav.component";
import { StatisticProgressService } from "../../core/services/progression/statistic-progress.service";
import { STATISTIC_TYPES, StatisticType } from "../../core/models/remote/progress.models";
import { GameStateService } from "../../core/services/state/game-state.service";
import { UIButtonSpriteComponent } from "src/app/shared/basic/ui-button-sprite.component";
import { DirectRouteAccessService } from "../../core/services/app/navigation/direct-route-access.service";
import { RDN_MAX_LEVEL } from "../../core/game/phaser/config/levels.config";
import { environment } from "../../../environments/environment";
import { GameplaySessionService } from "../../core/services/gameplay/gameplay-session.service";
import { EffectTutorialService, TutorialResetEntry } from "../../core/services/gameplay/effect-tutorial.service";
import { AudioService } from "../../core/audio/audio.service";
import { GameTutorialWizardComponent } from "../../shared/components/game-tutorial-wizard.component";
import { APP_VERSION } from "../../app-version";

@Component({
  selector: "app-settings",
  standalone: true,
  imports: [IonHeader, IonToolbar, UIHeaderComponent, IonFooter, UIBottomNavComponent, IonContent, UIButtonComponent, UISettingChestComponent, UIPanelComponent, UIButtonSpriteComponent, GameTutorialWizardComponent],
  template: `
    <ion-header>
  <ion-toolbar>
    <ui-header [title]="t('settings')" backPath="/hub"></ui-header>
  </ion-toolbar>
  </ion-header>
  
  <ion-content >
    <div class="screen settings-screen">
      <ui-panel [variant]="'primary'" [title]="t('language')" >
        <div class="settings-menu">
          <ui-button-sprite [frame]="{name: 'icon-backward', effect: 'none'}" [ariaLabel]="t('previousLanguage')" (pressed)="language.previousLanguage()"></ui-button-sprite>
          <span class="s-desc-title">{{ language.activeLanguageLabel() }}</span>
          <ui-button-sprite [frame]="{name: 'icon-forward', effect: 'none'}" [ariaLabel]="t('nextLanguage')" (pressed)="language.nextLanguage()"></ui-button-sprite>
        </div>
      </ui-panel>

      <ui-panel [variant]="'primary'" [title]="t('effects')" >
        <ui-setting-box type="music" [title]="t('music')" [checked]="!audio.musicMuted()" (toggled)="toggleMusic()"></ui-setting-box>
        <label style="display:grid;gap:5px;padding:0 12px 13px;color:#f7e9c7">{{ t('musicVolume') }}: {{ volumePercent(audio.musicVolume()) }}%<input type="range" min="0" max="100" [value]="volumePercent(audio.musicVolume())" (input)="setMusicVolume($any($event.target).value)" /></label>
        <ui-setting-box type="sfx" [title]="t('sfx')" [checked]="!audio.sfxMuted()" (toggled)="toggleSfx()"></ui-setting-box>
        <label style="display:grid;gap:5px;padding:0 12px 13px;color:#f7e9c7">{{ t('sfxVolume') }}: {{ volumePercent(audio.sfxVolume()) }}%<input type="range" min="0" max="100" [value]="volumePercent(audio.sfxVolume())" (input)="setSfxVolume($any($event.target).value)" /></label>
        <div class="cosmetic-settings">
          <strong>{{ t('musicThemes') }}</strong>
          <div class="cosmetic-settings__options">
            @for (pack of audio.audioPacks; track pack.id) {
              <button type="button" class="cosmetic-settings__option" [class.cosmetic-settings__option--selected]="activeAudioPack() === pack.id" [disabled]="!ownsAudioPack(pack.id)" (click)="selectAudioPack(pack.id)">
                <span>{{ pack.label }}</span><small>{{ ownsAudioPack(pack.id) ? (activeAudioPack() === pack.id ? t('selected') : t('available')) : t('lockedShop') }}</small>
              </button>
            }
          </div>
        </div>
        @if (!production) {
          <ui-setting-box type="service" [title]="t('gameService')" [subtitle]="gameServiceModeLabel()" [checked]="gameState.isMockMode()" (toggled)="toggleService()"></ui-setting-box>
          <ui-setting-box type="task" [title]="t('directUrl')" [subtitle]="directRouteAccessLabel()" [checked]="directRouteAccess.enabled()" (toggled)="toggleDirectRouteAccess()"></ui-setting-box>
        }
        @if (audioDebugAvailable) { <div class="settings-links"><ui-button variant="complementary" (pressed)="openAudioDebug()">{{ t('audioDebug') }}</ui-button></div> }
      </ui-panel>

      <ui-panel [variant]="'primary'" [title]="t('visualTheme')" >
        <div class="cosmetic-settings__options">
          @for (set of visualSets; track set) {
            <button type="button" class="cosmetic-settings__option cosmetic-settings__option--visual" [class.cosmetic-settings__option--selected]="activeVisualSet() === set" [disabled]="!ownsVisualSet(set)" (click)="selectVisualSet(set)">
              <img [src]="'assets/game/bg/bg-set' + set + '.png'" alt="" />
              <span>{{ visualSetNames[set] }}</span><small>{{ ownsVisualSet(set) ? (activeVisualSet() === set ? t('selected') : t('available')) : t('lockedShop') }}</small>
            </button>
          }
        </div>
      </ui-panel>

      <ui-panel [variant]="'primary'" [title]="t('resetTutorials')">
        <p class="s-desc-title">{{ t('resetTutorialsDescription') }}</p>
        <div class="settings-links"><ui-button variant="complementary" (pressed)="showBasicTutorial.set(true)">{{ t('tutorialWizardReplay') }}</ui-button></div>
        <div class="settings-links">
          <ui-button variant="secondary" (pressed)="resetTutorialMode('adventure')">{{ t('resetAdventure') }}</ui-button>
          <ui-button variant="secondary" (pressed)="resetTutorialMode('time-attack')">{{ t('resetTimeAttack') }}</ui-button>
          <ui-button variant="secondary" (pressed)="resetTutorialMode('free')">{{ t('resetFree') }}</ui-button>
          <ui-button variant="complementary" (pressed)="resetAllTutorials()">{{ t('resetAllTutorials') }}</ui-button>
        </div>
        <div class="settings-links">
          @for (tutorial of effectTutorial.tutorialEntries(); track tutorial.id) {
            <div class="tutorial-entry">
              <strong>{{ t('tutorial.' + tutorial.id + '.title', tutorial.title) }}</strong>
              <div class="tutorial-entry__actions">
                <ui-button variant="complementary" (pressed)="previewTutorial(tutorial)">{{ t('viewTutorial') }}</ui-button>
                <ui-button variant="secondary" [disabled]="!tutorial.seen" (pressed)="resetTutorial(tutorial.id)">{{ tutorial.seen ? t('reset') : t('toShow') }}</ui-button>
              </div>
              @if (!tutorial.id.startsWith('BASIC:')) { <small>{{ t('tutorialAvailability') }}</small> }
            </div>
          }
        </div>
      </ui-panel>
      @if (showBasicTutorial()) { <app-game-tutorial-wizard [preview]="true" (completed)="showBasicTutorial.set(false)" /> }
      @if (previewEffect(); as tutorial) { <app-game-tutorial-wizard [tutorial]="tutorial" [preview]="true" (completed)="previewEffect.set(null)" /> }

      <ui-panel [variant]="'primary'" [title]="t('achievements')">
        <div class="settings-links">
          <ui-button variant="complementary" [disabled]="resettingAwards()" (pressed)="resetClaimedAwards()">
            {{ resettingAwards() ? t('resettingAwards') : t('resetClaimedAwards') }}
          </ui-button>
        @if (!production) {
          <ui-button variant="complementary" (pressed)="nav.go('utils/component-atlas-icon')" >{{ t('support') }}</ui-button>
          <ui-button variant="complementary" (pressed)="boostAllStatistics()">+50 {{ t('statistics') }}</ui-button>
          <ui-button variant="complementary" (pressed)="boostPlayerResources()">+2000 coin +500 gem +500 dust</ui-button>
        }
        <ui-button variant="complementary" [disabled]="resettingProgress()" (pressed)="resetUserProgress()">{{ resettingProgress() ? t('resettingProgress') : t('resetProgress') }}</ui-button>
        </div>
      </ui-panel>

      <ui-panel [variant]="'primary'" [title]="t('privacyAccount')">
        <div class="settings-links">
          <a href="https://pd-game-rdn.web.app/privacy.html" target="_blank" rel="noopener noreferrer">{{ t('privacyPolicy') }}</a>
          <a href="https://pd-game-rdn.web.app/delete-account.html" target="_blank" rel="noopener noreferrer">{{ t('deleteAccount') }}</a>
          <a href="mailto:passionanddreams.games@gmail.com?subject=GEARITHM%20-%20Supporto">{{ t('contactSupport') }}</a>
        </div>
      </ui-panel>

      <ui-panel [variant]="'primary'" [title]="t('socialNetworks')" >
        <div class="settings-social">
          <ui-button-sprite [frame]="{name: 'social-fb', effect: 'none'}"></ui-button-sprite>
          <ui-button-sprite [frame]="{name: 'social-twitter', effect: 'none'}"></ui-button-sprite>
          <ui-button-sprite [frame]="{name: 'social-instagram', effect: 'none'}"></ui-button-sprite>
        </div>
      </ui-panel>

      <div class="settings-links">
        <ui-button variant="secondary">{{ t('gameInfo') }}</ui-button>
        <ui-button variant="secondary">{{ t('community') }}</ui-button>
        <ui-button variant="secondary">{{ t('aboutUs') }}</ui-button>
      </div>
      
      @if (isAdmin()) {
        <ui-panel [variant]="'primary'" [title]="t('adminTools')">
          <div class="settings-links">
            <ui-button variant="complementary" (pressed)="nav.go('/utils/rnd-solutions/adventure')">{{ t('adventureSolutions') }}</ui-button>
            <ui-button variant="complementary" (pressed)="nav.go('/utils/rnd-solutions/time-attack')">{{ t('timeAttackSolutions') }}</ui-button>
            <ui-button variant="complementary" (pressed)="nav.go('/utils/rnd-effects/adventure')">{{ t('adventureEffects') }}</ui-button>
            <ui-button variant="complementary" (pressed)="nav.go('/utils/rnd-effects/time-attack')">{{ t('timeAttackEffects') }}</ui-button>
            <ui-button variant="complementary" [disabled]="adminLevelActionPending()" (pressed)="resetRdnLevels()">{{ t('resetRdnLevels') }}</ui-button>
            <ui-button variant="complementary" [disabled]="adminLevelActionPending()" (pressed)="unlockAllRdnLevels()">{{ t('unlockRdnLevels') }}</ui-button>
            @if (effectPlaygroundAvailable()) { <ui-button variant="complementary" (pressed)="openEffectPlayground()">🧪 Effect Playground</ui-button> }
          </div>
        </ui-panel>
      }
	  <div class="settings-links">
      <small>{{ t('version') }}: v{{ appVersion }}</small>
      <small>ID: 460003500F73289</small>
	  </div>
    </div>
  </ion-content>
  
  <ion-footer>
  <ion-toolbar>
    <ui-bottom-nav />
  </ion-toolbar>
  </ion-footer>
  `,
  styles: [`
    .cosmetic-settings { display: grid; gap: 8px; padding: 8px 12px 14px; color: #f7e9c7; }
    .cosmetic-settings__options { display: grid; grid-template-columns: repeat(auto-fit, minmax(116px, 1fr)); gap: 8px; }
    .cosmetic-settings__option { display: grid; gap: 5px; place-items: center; min-height: 74px; padding: 9px; border: 1px solid #9a8051; border-radius: 10px; color: #f7e9c7; background: #18282b; text-align: center; }
    .cosmetic-settings__option--visual { min-height: 115px; }
    .cosmetic-settings__option img { width: 100%; height: 54px; object-fit: cover; border-radius: 6px; }
    .cosmetic-settings__option small { color: #d7bd77; font-size: .68rem; }
    .cosmetic-settings__option--selected { border-color: #ffe487; box-shadow: inset 0 0 0 1px #ffe487; }
    .cosmetic-settings__option:disabled { opacity: .58; filter: grayscale(.7); }
    .tutorial-entry { display: grid; gap: 8px; padding: 10px; border: 1px solid #9a8051; border-radius: 10px; color: #f7e9c7; background: #18282b; }
    .tutorial-entry__actions { display: grid; gap: 8px; }
    .tutorial-entry small { color: #d7bd77; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPage {
  readonly appVersion = APP_VERSION;
  readonly language = inject(LanguageService);
  readonly nav = inject(AppNavigationService);
  readonly gameState = inject(GameStateService);
  readonly directRouteAccess = inject(DirectRouteAccessService);
  private readonly statisticProgress = inject(StatisticProgressService);
  private readonly gameplaySession = inject(GameplaySessionService);
  readonly effectTutorial = inject(EffectTutorialService);
  readonly audio = inject(AudioService);

  readonly visualSets: readonly VisualSet[] = [1, 2, 3];
  readonly visualSetNames = VISUAL_SET_NAMES;
  readonly activeVisualSet = computed(() => selectedVisualSet(this.gameState.progress()));
  readonly activeAudioPack = computed(() => selectedAudioPack(this.gameState.progress()));
  readonly isAdmin = computed(() => this.gameState.player()?.role === 'admin');
  readonly gameServiceModeLabel = computed(() => this.gameState.isMockMode() ? this.t('mock') : this.t('remote'));
  readonly directRouteAccessLabel = computed(() => this.directRouteAccess.enabled() ? this.t('directAccessOn') : this.t('goThroughBoot'));
  readonly resettingProgress = signal(false);
  readonly resettingAwards = signal(false);
  readonly showBasicTutorial = signal(false);
  readonly previewEffect = signal<TutorialResetEntry | null>(null);
  readonly adminLevelActionPending = signal(false);
  readonly effectPlaygroundAvailable = computed(() => this.isAdmin());
  readonly audioDebugAvailable = !environment.production;
  readonly production = environment.production;

  t(key: string, fallback?: string): string {
    return this.language.t(key, fallback);
  }

  toggleMusic(): void {
    this.audio.toggleMusicMute();
  }

  toggleSfx(): void {
    this.audio.toggleSfxMute();
  }
  volumePercent(value: number): number { return Math.round(value * 100); }
  setMusicVolume(value: string): void { this.audio.setMusicVolume(Number(value) / 100); }
  setSfxVolume(value: string): void { this.audio.setSfxVolume(Number(value) / 100); }
  ownsVisualSet(set: VisualSet): boolean { return ownsCosmetic(this.gameState.progress(), visualCosmeticId(set)); }
  ownsAudioPack(packId: string): boolean { return ownsCosmetic(this.gameState.progress(), audioCosmeticId(packId)); }
  selectVisualSet(set: VisualSet): void {
    if (!this.ownsVisualSet(set)) return;
    this.gameState.mutateProgress((progress) => ({ ...progress, selectedVisualSet: set, lastUpdatedAt: new Date().toISOString() }));
    void this.gameState.persistProgressNow().catch(() => undefined);
  }
  selectAudioPack(packId: string): void {
    if (!this.ownsAudioPack(packId) || !this.audio.audioPacks.some((pack) => pack.id === packId)) return;
    this.gameState.mutateProgress((progress) => ({ ...progress, selectedAudioPack: packId, lastUpdatedAt: new Date().toISOString() }));
    void this.gameState.persistProgressNow().catch(() => undefined);
  }
  openAudioDebug(): void { if (this.audioDebugAvailable) void this.nav.go("/utils/audio-debug"); }

  toggleService(): void {
    if (this.production) return;
    this.gameState.toggleDataSourceMode();
  }

  toggleDirectRouteAccess(): void {
    if (this.production) return;
    this.directRouteAccess.toggle();
  }

  boostAllStatistics(): void {
    if (this.production) return;
    const statisticBoosts = STATISTIC_TYPES.reduce<Partial<Record<StatisticType, number>>>(
      (updates, type) => ({
        ...updates,
        [type]: 50,
      }),
      {}
    );

    this.statisticProgress.incrementMany(statisticBoosts);
  }

  boostPlayerResources(): void {
    if (this.production) return;
    const currentProgress = this.gameState.progress();

    this.gameState.updateProgress({
      ...currentProgress,
      coins: currentProgress.coins + 2000,
      gems: currentProgress.gems + 500,
      dust: currentProgress.dust + 500,
      lastUpdatedAt: new Date().toISOString(),
    });
  }

  async resetUserProgress(): Promise<void> {
    if (this.resettingProgress()) {
      return;
    }

    this.resettingProgress.set(true);

    try {
      await this.gameState.resetUserProgress();
    } finally {
      this.resettingProgress.set(false);
    }
  }

  async resetClaimedAwards(): Promise<void> {
    if (this.resettingAwards() || !window.confirm(this.t('resetAwardsConfirmation'))) {
      return;
    }

    this.resettingAwards.set(true);
    try {
      const progress = this.gameState.progress();
      this.gameState.updateProgress({
        ...progress,
        claimedStatisticAwardTiers: {},
        lastUpdatedAt: new Date().toISOString(),
      });
      await this.gameState.persistProgressNow();
    } finally {
      this.resettingAwards.set(false);
    }
  }

  /** Admin-only development tools: affect Adventure and Time Attack, never Free or Ranked. */
  resetRdnLevels(): void {
    this.updateRdnLevelAccess(0);
  }

  unlockAllRdnLevels(): void {
    this.updateRdnLevelAccess(RDN_MAX_LEVEL);
  }
  openEffectPlayground(): void {
    if (!this.effectPlaygroundAvailable()) return;
    this.gameplaySession.startEffectPlayground();
    void this.nav.go("/utils/effect-playground");
  }
  resetTutorial(id: string): void { this.effectTutorial.resetTutorial(id); }
  previewTutorial(tutorial: TutorialResetEntry): void {
    if (tutorial.id.startsWith("BASIC:")) this.showBasicTutorial.set(true);
    else this.previewEffect.set(tutorial);
  }
  resetTutorialMode(mode: "adventure" | "time-attack" | "free"): void { this.effectTutorial.resetMode(mode); }
  resetAllTutorials(): void { if (window.confirm(this.t('resetTutorialsConfirmation'))) this.effectTutorial.resetAll(); }

  private updateRdnLevelAccess(level: number): void {
    if (!this.isAdmin() || this.adminLevelActionPending()) return;
    this.adminLevelActionPending.set(true);
    try {
      const progress = this.gameState.progress();
      this.gameState.updateProgress({
        ...progress,
        gameModeLevels: {
          ...(progress.gameModeLevels ?? {}),
          adventure: level,
          "time-attack": level,
        },
        gameModeLevelStars: level === 0
          ? {
              ...(progress.gameModeLevelStars ?? {}),
              adventure: {},
              "time-attack": {},
            }
          : progress.gameModeLevelStars,
        lastUpdatedAt: new Date().toISOString(),
      });
    } finally {
      this.adminLevelActionPending.set(false);
    }
  }

}
