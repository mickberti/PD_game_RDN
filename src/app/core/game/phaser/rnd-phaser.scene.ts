import * as Phaser from "phaser";
import { AlignmentPreview, FlowState, ImpulseResolutionPlan, LevelDefinition, PuzzleOperator, PuzzleState, QueueState } from "./puzzle.types";
import { getPuzzleScorePolicy, getPuzzleStars } from "./puzzle-score.policy";
import { atlasData as gameActionAtlas } from "../../../../assets/game/fantasy_bg/atlas/atlas-game-action-set1";
import { atlasData as effectAtlas } from "../../../../assets/game/fantasy_bg/atlas/atlas-effect-set1";
import { atlasData as effectActionAtlas } from "../../../../assets/game/fantasy_bg/atlas/atlas-effect-set2";
import { atlasData as gemAtlas } from "../../../../assets/game/fantasy_bg/atlas/atlas-gem-set1";
import { atlasData as uiIconAtlas } from "../../../../assets/ui/fantasy_bg/atlas/atlas-icons-set1";
import { RDN_GEM_NUMERAL_CONFIG, RDN_MOTION, RDN_PHASER_VISUAL_CONFIG, RDN_QUEUE_PREVIEW_VISUAL, RdnBoardLayout, RdnQueuePreviewOffset, getRdnBoardLayout, getRdnGemSlotOffset, getRdnQueuePreviewPlacementCalibration, getRdnThemeDecorationCalibration, rdnGearTextureKey, rdnRingTextureKey } from "./config/board-layout.config";
import { LevelEffectConfigResolver } from "./effects/level-effect-config.resolver";
import { AreaEffectRange, AreaEffectType, EffectEngineEvent, EffectScope, ElementalAffinity, GemEffectType, LinkEffectType, ResolvedEffect } from "./effects/effects.models";
import { EffectPhaserRenderer, EffectGemPosition } from "./effects/effect-phaser.renderer";
import { EFFECT_PHASER_VISUAL, LinkFlowPolicy, impulseImpactDelayMs } from "./effects/effect-phaser-visual.config";
import { ParticleAttractionEffect } from "./effects/particle-attraction.effect";
import { EffectTutorialDefinition } from "./effects/effect-tutorial.config";
import { effectAssetFrame, effectAssetTexture, isEffectVisuallyActive, shouldPresentEffectEvent, TIMER_PRESENTATION, timerUnitOf } from "./effects/effect-presentation.config";
import { RdnActionId } from "./config/rdn-actions.config";

export interface RdnHudAction { id: RdnActionId; icon: string; label: string; description: string; charges: number; disabled: boolean; }
export interface RdnHudAudio { musicMuted: boolean; sfxMuted: boolean; musicVolume: number; sfxVolume: number; activePackId: string; packs: readonly { id: string; label: string; owned: boolean }[]; }
export interface RdnSceneModel { level: LevelDefinition; state: PuzzleState; previews: AlignmentPreview[]; nextPreviews: AlignmentPreview[]; flows: FlowState[]; effectPreviewEvents: readonly EffectEngineEvent[]; queueStates: readonly QueueState[]; actions: readonly RdnHudAction[]; modeLabel: string; visualSet: 1 | 2 | 3; freeSettings?: { difficulty: "EASY" | "NORMAL" | "HARD" | "EXPERT"; slotCount: number; effectsEnabled: boolean; }; playground?: { group: string; groupIndex: number; groupTotal: number; scenario: string; index: number; total: number; lines: readonly string[] }; tutorial: EffectTutorialDefinition | null; selectedGemIndex: number | null; selectedGearGemIndex: number | null; selectedLinkEffectId: string | null; outcome: "win" | "lose" | null; levelReward?: { coins: number; bonusClaimed: boolean; adUnavailable: boolean }; timeRemaining: number | null; timeRemainingMs?: number | null; timeTotalSeconds?: number; showInfo: boolean; showSettings: boolean; audio: RdnHudAudio; }
export interface RdnSceneActions { rotate(direction: "CW" | "CCW", steps: number): void; impulse(): ImpulseResolutionPlan | null; action(slot: number): boolean; restart(): void; undo(): void; continue(): void; retry(): void; exit(): void; claimDoubleReward(): void; info(): void; closeInfo(): void; openSettings(): void; closeSettings(): void; toggleMusicMute(): void; toggleSfxMute(): void; adjustMusicVolume(delta: number): void; adjustSfxVolume(delta: number): void; selectAudioPack(packId: string): void; dismissTutorial(id: string): void; gemInfo(index: number, source?: "ring" | "gear"): void; linkInfo(effectId: string): void; /** Presentation emits semantic cues; Angular owns playback. */ audioCue(cue: string): void; stopSfx(): void; nextPlaygroundGroup?(): void; previousPlaygroundGroup?(): void; nextPlaygroundScenario?(): void; previousPlaygroundScenario?(): void; }
export interface RdnSceneModel { locale: string; }
export interface RdnSceneActions { translate(key: string, fallback?: string): string; }
const formatOperator = (value: PuzzleOperator | null): string => value === null ? "—" : value === "divide2" ? "÷2" : value === "divide3" ? "÷3" : value === "zero" ? "0" : value === "invert" ? "±" : value === "skip" ? "≫" : value > 0 ? `+${value}` : String(value);
const format = (value: number | null): string => value === null ? "—" : value > 0 ? `+${value}` : String(value);
const GEM_THEME_CONFIG = {
  1: { frame: "gem-sphere-green", tint: 0xffffff },
  2: { frame: "gem-sphere-green", tint: 0xffffff },
  3: { frame: "gem-sphere-green", tint: 0xffffff },
} as const;
const UI_ICON_BY_BUTTON_LABEL: Readonly<Record<string, string>> = { "⌂": "icon-home", "↻": "icon-reload", "SETTINGS": "icon-settings", "▶": "icon-forward", "›": "icon-forward", "‹": "icon-backward", "×": "icon-close", "x": "icon-close", "X": "icon-close", "OK": "icon-confirm" };
type ImpactEffectPresentation = { frame: string; breaks: boolean; audioCue?: string };
type UserActionTarget = { id: number; position: Phaser.Math.Vector2; previousValue: number };
type UserActionEffectPresentation = { frame: string; texture: "rdn-effects" | "rdn-effect-actions"; cue: string };
type QueueAnimationSlot = { index: number; stage: 0 | 1 | 2; sphere: Phaser.GameObjects.Image; text?: Phaser.GameObjects.Text; localX: number; localY: number; radius: number; fontSize: number; reservedWidthRatio: number; elementalAffinity: ElementalAffinity | null; visualSet: number };

/** Phaser-only presentation layer. It never calculates puzzle rules. */
export class RdnPhaserScene extends Phaser.Scene {
  renderVersion = 0;
  private model?: RdnSceneModel;
  private dragStart = 0;
  private dragDelta = 0;
  private dragging = false;
  private busy = false;
  private renderPending = false;
  private wheelCenter = { x: 0, y: 0, radius: 0 };
  private wheel?: Phaser.GameObjects.Container;
  private layout: RdnBoardLayout = getRdnBoardLayout(6);
  private gearThemeAngleOffset = 0;
  /** Unwrapped rotation used by tweens; Phaser's `angle` property itself wraps at +/-180°. */
  private visualAngle = 0;
  private trailFlows: Array<{ progress: number }> = [];
  private trailEffects: Phaser.GameObjects.Graphics[] = [];
  private lastZeroBurstKey = "";
  private lastOperationFloatKey = "";
  /** Direct operation labels are pre-rendered together with an effect discharge. */
  private skipOperationFloatKey = "";
  private operationFloatStartedAt = 0;
  private readonly effectResolver = new LevelEffectConfigResolver();
  private effectRenderer?: EffectPhaserRenderer;
  private lastEffectVisualKey = "";
  /** Persistent Time Attack HUD: updated without rebuilding the board every timer tick. */
  private countdownArc?: Phaser.GameObjects.Graphics;
  private countdownCaption?: Phaser.GameObjects.Text;
  private countdownValue?: Phaser.GameObjects.Text;
  /** Value spheres are outside the gear container so they can render above energy trails. */
  private innerSlots: Array<{ sphere: Phaser.GameObjects.Image; text: Phaser.GameObjects.Text; badge?: Phaser.GameObjects.Container; localX: number; localY: number }> = [];
  private queuePreviewSlots: Array<{ sphere: Phaser.GameObjects.Image; text?: Phaser.GameObjects.Text; localX: number; localY: number }> = [];
  private queueAnimationSlots: QueueAnimationSlot[] = [];
  private queueTransitionGhosts: Array<{ sphere: Phaser.GameObjects.Image; text?: Phaser.GameObjects.Text; localX: number; localY: number }> = [];
  private queueTransitionTweens: Phaser.Tweens.Tween[] = [];
  private readonly pendingQueueTransitions = new Map<number, [PuzzleOperator, PuzzleOperator, PuzzleOperator]>();
  /** Kept during an impulse so each number can change at its own arrival instant. */
  private outerSlots = new Map<number, { gem: Phaser.GameObjects.Image; text: Phaser.GameObjects.Text }>();
  private readonly impactObjects = new Set<Phaser.GameObjects.GameObject>();
  private readonly impactSlots = new Map<number, number>();
  /** Short-lived feedback circles are recycled within the scene to cap allocations on dense flows. */
  private impactParticlePool: Phaser.GameObjects.Arc[] = [];
  private infoScrollOffset = 0;
  private infoScrollMax = 0;
  private infoScrollDragY: number | null = null;
  private infoScrollForGem: number | null = null;
  /** Prevents the release following a close tap from reaching board interaction. */
  private consumeNextPointerUp = false;
  /** Phaser may re-hit-test the pointer-up after an overlay is synchronously removed. */
  private suppressBoardTapUntil = 0;
  /** Pointer origin lets gem details react to a tap only, never a gear drag. */
  private pointerDownAt: { x: number; y: number } | null = null;
  private lastHudStarCount: number | null = null;
  private lastHudImpulseCount = -1;
  /** Each upcoming flow fades in only once during a board session. */
  private readonly revealedYellowPreviewKeys = new Set<string>();
  /** Active flow gets the same calm first appearance as its secondary preview. */
  private readonly revealedActiveFlowKeys = new Set<string>();
  /** Fade-in is armed only by a successful impulse, never by a wheel rotation. */
  private fadeFlowsAfterImpulse = false;
  /** The action tray is kept in-scene so opening it does not require an Angular state update. */
  private actionPanelOpen = false;
  private actionPanelHandleStartY: number | null = null;
  /** Starting scroll position used only for the open/close transition. */
  private actionPanelTransitionFrom?: number;
  private actionHoldTimer?: Phaser.Time.TimerEvent;
  private actionHoldTriggered = false;
  /** Generic visual used by tray actions; it stays deliberately independent from action rules. */
  private userActionParticleEffect?: ParticleAttractionEffect;
  /** Invalidates every delayed visual callback belonging to an interrupted impulse. */
  private impulsePresentationEpoch = 0;
  private activeImpulsePlan?: ImpulseResolutionPlan;
  private impulseCompletionTimer?: Phaser.Time.TimerEvent;
  private userActionPresentationTimer?: Phaser.Time.TimerEvent;
  private readonly queuedVisualTextures = new Set<string>();
  constructor(private readonly actions: RdnSceneActions, private readonly initialVisualAssets: { positions: number; set: 1 | 2 | 3 }) { super("rdn-board"); }
  private t(key: string, fallback?: string): string { return this.actions.translate(key, fallback); }
  /** Stop presentation callbacks when Ionic caches the page; puzzle actions have already been committed. */
  suspendPresentation(): void {
    this.impulsePresentationEpoch += 1;
    this.impulseCompletionTimer?.remove(false);
    this.impulseCompletionTimer = undefined;
    this.userActionPresentationTimer?.remove(false);
    this.userActionPresentationTimer = undefined;
    this.actionHoldTimer?.remove(false);
    this.actionHoldTimer = undefined;
    this.activeImpulsePlan = undefined;
    this.tweens?.killTweensOf(this);
    this.dragging = false;
    this.dragDelta = 0;
    this.busy = false;
    this.renderPending = true;
  }
  /** A restored snapshot is already resolved; its last operation must not animate again. */
  settleRestoredState(level: LevelDefinition, state: PuzzleState): void {
    this.suspendPresentation();
    this.model = undefined;
    this.pendingQueueTransitions.clear();
    const key = `${level.id}-${state.impulses}`;
    this.lastZeroBurstKey = key;
    this.lastOperationFloatKey = key;
    this.skipOperationFloatKey = key;
    this.lastHudStarCount = getPuzzleStars(level, state);
    this.lastHudImpulseCount = state.impulses;
    this.fadeFlowsAfterImpulse = false;
  }
  preload(): void {
    this.load.on(Phaser.Loader.Events.COMPLETE, () => this.queuedVisualTextures.clear());
    this.load.atlas("rdn-actions", "assets/game/fantasy_bg/game-action-set1.png", gameActionAtlas);
    this.load.atlas("rdn-effects", "assets/game/fantasy_bg/effect-set1.png", effectAtlas);
    this.load.atlas("rdn-effect-actions", "assets/game/fantasy_bg/effect-set2.png", effectActionAtlas);
    this.load.atlas("rdn-gems", "assets/game/fantasy_bg/gem-set1.png", gemAtlas);
    this.load.atlas("rdn-ui-icons", "assets/ui/fantasy_bg/icon-set1.png", uiIconAtlas);

    this.queueVisualAssets(this.initialVisualAssets.positions, this.initialVisualAssets.set);
  }
  /** Loads only the current board assets; a cached Ionic page may later receive a different level or theme. */
  private queueVisualAssets(positions: number, set: 1 | 2 | 3): boolean {
    const layout = getRdnBoardLayout(positions);
    let pending = false;
    const addImage = (key: string, path: string): void => {
      if (this.textures.exists(key)) return;
      pending = true;
      if (this.queuedVisualTextures.has(key)) return;
      this.queuedVisualTextures.add(key);
      this.load.image(key, path);
    };
    addImage(`rdn-info-panel-set${set}`, `assets/ui/fantasy_bg/panel/panel2-set${set}.png`);
    addImage(`rdn-bg-${set}`, `assets/game/bg/bg-set${set}.png`);
    addImage(rdnRingTextureKey(layout, set), `assets/game/ring/ring-${layout.positions}-set${set}.png`);
    addImage(rdnGearTextureKey(layout, set), `assets/game/gear/gear-${layout.positions}-set${set}.png`);
    return pending;
  }
  create(): void {
    // Phaser canvas text does not automatically repaint when a web font arrives.
    this.scale.on("resize", () => this.requestRender());
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => this.beginDrag(pointer));
    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => this.drag(pointer));
    this.input.on("pointerup", () => { if (this.consumeNextPointerUp) { this.consumeNextPointerUp = false; return; } this.release(); if (this.actionHoldTriggered) this.render(); });
    this.input.on("wheel", (_pointer: Phaser.Input.Pointer, _objects: Phaser.GameObjects.GameObject[], _deltaX: number, deltaY: number) => this.scrollInfo(deltaY));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.clearImpactFeedback(); this.userActionParticleEffect?.destroy(); this.userActionParticleEffect = undefined; });
    this.render();
  }
  setModel(model: RdnSceneModel): void {
    const previous = this.model;
    if (model.level !== previous?.level) { this.revealedYellowPreviewKeys.clear(); this.revealedActiveFlowKeys.clear(); this.pendingQueueTransitions.clear(); }
    else if (previous && model.state.impulses > previous.state.impulses) {
      for (let index = 0; index < model.level.positions; index += 1) {
        const oldQueue = previous.queueStates[index];
        const newQueue = model.queueStates[index];
        if (oldQueue?.refillRule !== "circular" || newQueue?.refillRule !== "circular" || model.state.queueCursors[index] <= previous.state.queueCursors[index] || oldQueue.current === null || oldQueue.preview.length < 2) continue;
        this.pendingQueueTransitions.set(index, [oldQueue.current, oldQueue.preview[0], oldQueue.preview[1]]);
      }
    }
    if (model.selectedGemIndex !== this.model?.selectedGemIndex || model.selectedGearGemIndex !== this.model?.selectedGearGemIndex) { this.infoScrollForGem = null; this.infoScrollOffset = 0; this.infoScrollMax = 0; }
    const countdownOnlyUpdate = this.isCountdownOnlyUpdate(model);
    this.model = model;
    if (this.sys.isActive() && this.queueVisualAssets(model.level.positions, model.visualSet)) {
      this.load.once(Phaser.Loader.Events.COMPLETE, () => this.requestRender());
      this.load.start();
      return;
    }
    if (countdownOnlyUpdate) { this.updateCountdownHud(model); return; }
    this.requestRender();
  }
  /** Angular emits a new model every 250 ms in Time Attack; these changes must not reset Phaser tweens. */
  private isCountdownOnlyUpdate(next: RdnSceneModel): boolean {
    const previous = this.model;
    return !!previous && !next.showSettings && previous.timeRemaining !== null && next.timeRemaining !== null && previous.level === next.level && previous.state === next.state && previous.outcome === next.outcome && previous.showInfo === next.showInfo && previous.showSettings === next.showSettings && previous.tutorial === next.tutorial && previous.selectedGemIndex === next.selectedGemIndex && previous.selectedGearGemIndex === next.selectedGearGemIndex && previous.selectedLinkEffectId === next.selectedLinkEffectId && previous.modeLabel === next.modeLabel && previous.locale === next.locale && previous.timeTotalSeconds === next.timeTotalSeconds;
  }
  private requestRender(): void {
    if (!this.sys.isActive()) return;
    if (this.dragging || this.busy) { this.renderPending = true; return; }
    this.renderPending = false;
    this.render();
  }
  private flushPendingRender(): void { if (this.renderPending) this.requestRender(); }
  /** Uses the same score policy as the completion dialog, avoiding a separate HUD rule. */
  private starProgressHud(cx: number, y: number, model: RdnSceneModel): void {
    const policy = getPuzzleScorePolicy(model.level);
    const stars = getPuzzleStars(model.level, model.state);
    const progressed = model.state.impulses > this.lastHudImpulseCount;
    const lostStar = this.lastHudStarCount !== null && stars < this.lastHudStarCount;
    const reduced = EFFECT_PHASER_VISUAL.impactFeedback.reducedMotion || globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    this.add.rectangle(cx, y, 164, 30, 0x101c18, .88).setStrokeStyle(1, 0xb18b48, .9).setDepth(18);
    for (let index = 0; index < 3; index += 1) {
      const available = index < stars;
      const star = this.label(cx - 52 + index * 32, y, available ? "★" : "☆", 23, available ? 0xffdf70 : 0x5d675f).setDepth(19);
      if (!reduced && lostStar && index >= stars && index < (this.lastHudStarCount ?? 0)) this.tweens.add({ targets: star, alpha: 0, scaleX: 1.45, scaleY: 1.45, duration: 180, ease: "Cubic.Out" });
      else if (!reduced && progressed && available) this.tweens.add({ targets: star, scaleX: 1.12, scaleY: 1.12, duration: 120, yoyo: true, ease: "Sine.Out" });
    }
    const nextStarThreshold = stars === 3 ? policy.perfectImpulses : stars === 2 ? policy.twoStarImpulseLimit : policy.oneStarImpulseLimit;
    const impulsesBeforeNextStarLoss = Math.max(0, nextStarThreshold - model.state.impulses);
    this.label(cx + 55, y, String(impulsesBeforeNextStarLoss), 19, stars === 1 ? 0xffcf75 : 0xe6dfc3).setDepth(19);
    this.lastHudStarCount = stars;
    this.lastHudImpulseCount = model.state.impulses;
  }
  render(): void {
    if (!this.model) return; const { width, height } = this.scale; const m = this.model; const cx = width / 2; const cy = height * .49; const outerR = Math.min(width * RDN_PHASER_VISUAL_CONFIG.boardWidthRadiusRatio, height * RDN_PHASER_VISUAL_CONFIG.boardHeightRadiusRatio); const visualSet = this.visualSet(m); this.layout = getRdnBoardLayout(m.level.positions); const layout = this.layout; const themeDecoration = getRdnThemeDecorationCalibration(layout.positions, visualSet); this.gearThemeAngleOffset = themeDecoration.gear.angleOffset; const wheelR = outerR * (layout.gear.diameter + themeDecoration.gear.diameterOffset) / 2; const ringX = cx + outerR * (layout.ring.offsetX + themeDecoration.ring.offsetX); const ringY = cy + outerR * (layout.ring.offsetY + themeDecoration.ring.offsetY); const gearX = cx + outerR * (layout.gear.offsetX + themeDecoration.gear.offsetX); const gearY = cy + outerR * (layout.gear.offsetY + themeDecoration.gear.offsetY);
    for (const tween of this.queueTransitionTweens) tween.stop();
    this.queueTransitionTweens = [];
    this.queueTransitionGhosts = [];
    for (const flow of this.trailFlows) this.tweens.killTweensOf(flow);
    this.trailFlows = [];
    for (const effect of this.trailEffects) this.tweens.killTweensOf(effect);
    this.trailEffects = [];
    this.effectRenderer?.destroy();
    this.effectRenderer = undefined;
    this.countdownArc = undefined;
    this.countdownCaption = undefined;
    this.countdownValue = undefined;
    this.clearImpactFeedback();
    this.userActionParticleEffect?.destroy();
    this.userActionParticleEffect = undefined;
    this.impactParticlePool = [];
    this.children.removeAll(true);
    this.innerSlots = [];
    this.queuePreviewSlots = [];
    this.queueAnimationSlots = [];
    this.outerSlots.clear();
    this.addBackground(cx, height / 2, width, height, `rdn-bg-${visualSet}`);
    this.add.rectangle(cx, height / 2, width, height, 0x07100c, .22).setDepth(-3);
    const hudWidth = Math.min(Math.max(0, width - RDN_PHASER_VISUAL_CONFIG.hudSideMargin * 2), RDN_PHASER_VISUAL_CONFIG.hudMaxWidth); const hudLeft = cx - hudWidth / 2; const hudOffsetY = RDN_PHASER_VISUAL_CONFIG.hudVerticalOffset;
    this.button(hudLeft + 38, 48 + hudOffsetY, "⌂", () => this.actions.exit());
    this.label(cx - hudWidth * .25, 46 + hudOffsetY, m.modeLabel, 11, 0xf3d27c); this.label(cx - hudWidth * .25, 73 + hudOffsetY, m.freeSettings ? m.freeSettings.difficulty : String(m.level.number), 22, 0xf3d27c);
    if (m.timeRemaining !== null) this.createCountdownHud(cx - hudWidth * .04, m, hudOffsetY);
    this.label(cx + hudWidth * .12, 46 + hudOffsetY, "IMPULSI", 10, 0xf3d27c); this.label(cx + hudWidth * .12, 73 + hudOffsetY, String(m.state.impulses), 27, 0xf3d27c);
    this.label(cx + hudWidth * .29, 46 + hudOffsetY, "ROT.", 10, 0xf3d27c); this.label(cx + hudWidth * .29, 73 + hudOffsetY, String(m.state.rotationSteps), 27, 0xf3d27c);
    this.starProgressHud(hudLeft + 88, 111 + hudOffsetY, m);
    this.button(hudLeft + hudWidth - 38, 48 + hudOffsetY, "SETTINGS", () => this.openSettingsFromHud()); const info = this.add.circle(cx, 48 + hudOffsetY, 27, 0x183e28).setInteractive(); info.on("pointerup", () => this.actions.info()); this.add.image(cx, 48 + hudOffsetY, "rdn-ui-icons", "icon-info").setDisplaySize(48, 48).setDepth(1);
    this.addDecor(ringX, ringY, outerR * (layout.ring.diameter + themeDecoration.ring.diameterOffset), rdnRingTextureKey(layout, visualSet), layout.ring.angle + themeDecoration.ring.angleOffset, layout.ring.widthScale * themeDecoration.ring.widthScaleMultiplier, layout.ring.heightScale * themeDecoration.ring.heightScaleMultiplier); this.drawConnections(ringX, ringY, gearX, gearY, outerR, m, this.fadeFlowsAfterImpulse); this.fadeFlowsAfterImpulse = false;
    const effectGemPositions = new Map<string, EffectGemPosition>();
    const numeralConfig = RDN_GEM_NUMERAL_CONFIG[layout.positions];
    for (let index = 0; index < m.state.outerValues.length; index += 1) { const point = this.outerSlotPoint(ringX, ringY, outerR, index, m.level.positions, layout.outerSlots.angleOffset, visualSet); const sphereRadius = outerR * layout.outerSlots.sphereRadius; effectGemPositions.set(`target-${index}`, { x: point.x, y: point.y, radius: sphereRadius }); const preview = m.previews.find((item) => item.slot.outerIndex === index); const sphere = this.sphere(point.x, point.y, sphereRadius, m.state.outerValues[index], m.state.targetVisualStates[index] === "OFF", index, visualSet, outerR * numeralConfig.outerFontSizeRatio, numeralConfig.reservedWidthRatio); sphere.gem.setInteractive().on("pointerup", (pointer: Phaser.Input.Pointer) => this.openGemInfoFromTap(pointer, index)); this.outerSlots.set(index, sphere); if (preview) this.resultBadge(point.x + outerR * layout.outerSlots.badgeOffsetX, point.y + outerR * layout.outerSlots.badgeOffsetY, format(preview.result), preview.trend); }
    const resolvedEffects = this.effectResolver.resolve(m.level.effectConfiguration, m.level.positions).effects;
    if (resolvedEffects.length) {
      this.effectRenderer = new EffectPhaserRenderer(
        this,
        effectGemPositions,
        new Phaser.Math.Vector2(ringX, ringY),
        (effectId, pointer) => this.openLinkInfoFromTap(pointer, effectId),
        (delayMs) => this.scheduleImpulseTask(delayMs, () => this.actions.audioCue("link.travel")),
        (cue, delayMs = 0) => this.scheduleImpulseTask(delayMs, () => this.actions.audioCue(cue)),
      );
      this.effectRenderer.renderPersistent(resolvedEffects, m.state.effectRuntime, m.state.outerValues, m.effectPreviewEvents);
      this.effectRenderer.setActiveLinkPreview(m.effectPreviewEvents);
      // One-shot particles are dispatched from the actual impact callbacks;
      // replaying all engine events after the board rebuild would desync them.
    }
    this.targetEffectsHud(width, m, resolvedEffects);
    const rejectedOperation = m.state.lastOperationResults.find((result) => !result.valid);
    if (rejectedOperation) this.label(cx, height - RDN_PHASER_VISUAL_CONFIG.actionButtonsBottomOffset - 52, this.operationFeedback(rejectedOperation.rejectedReason), 12, 0xffcf75);
    else if (m.flows.find((flow) => !flow.interactable)?.blockedReason) this.label(cx, height - RDN_PHASER_VISUAL_CONFIG.actionButtonsBottomOffset - 52, this.operationFeedback(m.flows.find((flow) => !flow.interactable)?.blockedReason), 12, 0xffcf75);
    if (m.state.impulses === 0) { this.lastZeroBurstKey = ""; this.lastOperationFloatKey = ""; this.skipOperationFloatKey = ""; this.lastEffectVisualKey = ""; this.operationFloatStartedAt = 0; }
    const burstKey = `${m.level.id}-${m.state.impulses}`;
    if (m.state.impulses > 0 && burstKey !== this.lastZeroBurstKey) {
      for (const result of m.state.lastImpulseResults) if (result.result === 0) { const point = this.outerSlotPoint(ringX, ringY, outerR, result.outerIndex, m.level.positions, layout.outerSlots.angleOffset, visualSet); this.zeroBurst(point.x, point.y, outerR * layout.outerSlots.sphereRadius); }
      this.lastZeroBurstKey = burstKey;
    }
    this.wheelCenter = { x: gearX, y: gearY, radius: wheelR }; this.wheel = this.add.container(gearX, gearY); this.wheel.add(this.addGear(wheelR * 2, rdnGearTextureKey(layout, visualSet)));
    const blockedSources = new Set(m.flows.filter((flow) => flow.active && !flow.interactable).map((flow) => flow.sourceId));
    for (let index = 0; index < m.level.positions; index += 1) {
      const point = this.innerSlotPoint(0, 0, wheelR, index, m.level.positions, layout.innerSlots.angleOffset, visualSet);
      const queue = m.queueStates[index];
      const rawValue = queue ? queue.current : m.level.variant === "persistent" ? m.level.innerValues[index] : null;
      const consumed = typeof rawValue === "string" && queue?.refillRule !== "circular" && m.state.consumedSpecialOperatorIndexes.includes(index);
      const exhausted = queue?.exhausted ?? false;
      const value = consumed || exhausted ? null : rawValue;
      const elementalAffinity = this.gearOperatorElement(m.level, m.state, index);
      const sphereRadius = outerR * layout.innerSlots.sphereRadius;
      const deactivated = blockedSources.has(index) || consumed || exhausted;

      if (queue?.refillRule === "circular") {
        const placement = getRdnQueuePreviewPlacementCalibration(m.level.positions, visualSet, index);
        queue.preview.slice(0, 2).forEach((operator, previewIndex) => {
          const offset = previewIndex === 0 ? placement.first : placement.second;
          this.addQueuePreview(gearX, gearY, point, sphereRadius, operator, index, visualSet, this.gearOperatorElement(m.level, m.state, index, previewIndex + 1), offset, previewIndex);
        });
      }

      const specialIcon = deactivated ? undefined : this.gearSpecialIcon(value);
      const gem = specialIcon ? this.add.image(gearX + point.x, gearY + point.y, specialIcon.texture, specialIcon.frame).setDisplaySize(sphereRadius * 2.18, sphereRadius * 2.18).setDepth(4) : this.gem(gearX + point.x, gearY + point.y, sphereRadius, index, visualSet, deactivated, typeof rawValue === "string", elementalAffinity).setDepth(4);
      gem.setInteractive().on("pointerup", (pointer: Phaser.Input.Pointer) => this.openGemInfoFromTap(pointer, index, "gear"));
      const fontSize = outerR * numeralConfig.innerFontSizeRatio;
      const text = this.sphereLabel(gearX + point.x, gearY + point.y, specialIcon ? "" : consumed || exhausted ? "" : formatOperator(value), sphereRadius, deactivated ? 0xd8d8d8 : 0xffffff, fontSize, numeralConfig.reservedWidthRatio).setDepth(5);
      const badge = queue?.refillRule === "none" ? this.queueBadge(gearX + point.x + sphereRadius * .72, gearY + point.y + sphereRadius * .72, queue.remainingCount, exhausted) : undefined;
      this.innerSlots.push({ sphere: gem, text, badge, localX: point.x, localY: point.y });
      if (queue?.refillRule === "circular") this.queueAnimationSlots.push({ index, stage: 0, sphere: gem, text, localX: point.x, localY: point.y, radius: sphereRadius, fontSize, reservedWidthRatio: numeralConfig.reservedWidthRatio, elementalAffinity, visualSet });
    }
    const impulse = this.add.circle(gearX, gearY, wheelR * layout.impulse.radius, 0x2b6240).setStrokeStyle(5, 0xd6b75d).setDepth(2).setInteractive();
    impulse.on("pointerdown", () => this.fireImpulse(impulse));
    const impulseIcon = this.actionIcon(gearX, gearY, wheelR * layout.impulse.iconSize, "action-holy-star", 3);
    this.addImpulseIdlePulse(impulseIcon);
    // Containers do not provide a hit area by themselves. This transparent disk makes
    // drag input dependable for mouse, touch, and pointer devices. It stays below the
    // impulse object in display order, so the impulse keeps priority at the centre.
    const wheelHit = this.add.circle(gearX, gearY, wheelR, 0xffffff, .001).setInteractive();
    wheelHit.on("pointerdown", (pointer: Phaser.Input.Pointer) => this.beginDrag(pointer));
    wheelHit.on("pointermove", (pointer: Phaser.Input.Pointer) => this.drag(pointer));
    wheelHit.on("pointerup", () => this.release());
    wheelHit.on("pointerout", () => this.release());
    this.setWheelAngle(m.state.rotationTurns * 360 / m.level.positions); this.wheel.setSize(wheelR * 2, wheelR * 2);
    this.playQueueTransitions();
    const operationFloatKey = `${m.level.id}-${m.state.impulses}`;
    if (m.state.impulses > 0 && operationFloatKey !== this.lastOperationFloatKey) {
      this.lastOperationFloatKey = operationFloatKey;
      this.operationFloatStartedAt = this.time.now;
    }
    const operationFloatElapsed = this.time.now - this.operationFloatStartedAt;
    if (m.state.impulses > 0 && operationFloatKey !== this.skipOperationFloatKey && operationFloatElapsed < RDN_MOTION.operationFloatMs) {
      for (const result of m.state.lastOperationResults.filter((item) => item.valid)) {
        const target = this.outerSlotPoint(ringX, ringY, outerR, result.outerIndex, m.level.positions, layout.outerSlots.angleOffset, visualSet);
        this.operationFloat(target.x, target.y, outerR * layout.outerSlots.sphereRadius, result.operator, operationFloatElapsed);
      }
    }
    if (m.actions.length) this.actionPanel(cx, height, m.actions);
    if (m.playground) this.playgroundOverlay(width, height, m.playground);
    if (m.tutorial) this.tutorialDialog(cx, cy, m.tutorial); else if (m.outcome) this.dialog(cx, cy, m.outcome, m); else if (this.hasInfoOverlay(m)) { this.infoBackdrop(cx, cy, width, height); if (m.showSettings) this.settingsDialog(cx, cy, m); else if (m.selectedLinkEffectId !== null) this.linkInfoDialog(cx, cy, m, m.selectedLinkEffectId); else if (m.selectedGearGemIndex !== null) this.gearGemInfoDialog(cx, cy, m, m.selectedGearGemIndex); else if (m.selectedGemIndex !== null) this.gemInfoDialog(cx, cy, m, m.selectedGemIndex); else if (m.showInfo) { if (m.playground) this.playgroundInfoDialog(cx, cy); else if (m.freeSettings) this.freeInfoDialog(cx, cy, m); else this.infoDialog(cx, cy, m); } }
    this.renderVersion += 1;
  }
  private beginDrag(pointer: Phaser.Input.Pointer): void { if (performance.now() < this.suppressBoardTapUntil) return; this.pointerDownAt = { x: pointer.x, y: pointer.y }; if (this.model?.selectedGemIndex !== null && this.infoScrollMax > 0) { this.infoScrollDragY = pointer.y; return; } if (this.busy || !this.model || this.model.outcome || this.hasInfoOverlay(this.model) || this.model.tutorial) return; const dx = pointer.x - this.wheelCenter.x; const dy = pointer.y - this.wheelCenter.y; const distance = Math.hypot(dx, dy); if (distance > this.wheelCenter.radius || distance < this.wheelCenter.radius * .3) return; this.dragging = true; this.dragStart = Math.atan2(dy, dx); this.dragDelta = 0; }
  private drag(pointer: Phaser.Input.Pointer): void { if (this.infoScrollDragY !== null) { const delta = this.infoScrollDragY - pointer.y; this.infoScrollDragY = pointer.y; this.scrollInfo(delta); return; } if (!this.dragging || !this.wheel || !pointer.isDown || !this.model) return; const a = Math.atan2(pointer.y - this.wheelCenter.y, pointer.x - this.wheelCenter.x); let delta = (a - this.dragStart) * 180 / Math.PI; if (delta > 180) delta -= 360; if (delta < -180) delta += 360; this.dragDelta = delta; this.setWheelAngle(this.model.state.rotationTurns * 360 / this.model.level.positions + delta); }
  private release(): void {
    if (this.infoScrollDragY !== null) { this.infoScrollDragY = null; return; }
    if (!this.dragging || !this.model || !this.wheel) return;
    this.dragging = false;
    const minimumDragAngle = 3;
    const snapAngle = 360 / this.model.level.positions;
    const base = this.model.state.rotationTurns * snapAngle;
    if (Math.abs(this.dragDelta) < minimumDragAngle) {
      this.setWheelAngle(base);
      this.dragDelta = 0;
      this.flushPendingRender();
      return;
    }
    const direction = this.dragDelta > 0 ? 1 : -1;
    const step = direction * Math.max(1, Math.round(Math.abs(this.dragDelta) / snapAngle));
    const target = base + step * snapAngle;
    this.busy = true;
    // Commit at release: a cached page must never apply this move after another session starts.
    this.actions.rotate(step > 0 ? "CW" : "CCW", Math.abs(step));
    this.actions.audioCue("gear.rotate");
    this.tweens.add({ targets: this, visualAngle: target, duration: RDN_MOTION.dragSnapMs, ease: "Cubic.Out", onUpdate: () => this.setWheelAngle(this.visualAngle), onComplete: () => { this.actions.audioCue("gear.snap"); this.dragDelta = 0; this.busy = false; this.flushPendingRender(); } });
  }
  private hasInfoOverlay(model: RdnSceneModel = this.model!): boolean { return !!model && (model.showSettings || model.showInfo || model.selectedGemIndex !== null || model.selectedGearGemIndex !== null || model.selectedLinkEffectId !== null); }
  private openGemInfoFromTap(pointer: Phaser.Input.Pointer, index: number, source: "ring" | "gear" = "ring"): void { if (performance.now() < this.suppressBoardTapUntil) return; const start = this.pointerDownAt; const moved = !start || Math.hypot(pointer.x - start.x, pointer.y - start.y) > 8; if (!moved && !this.busy && !this.hasInfoOverlay()) this.actions.gemInfo(index, source); }
  private openLinkInfoFromTap(pointer: Phaser.Input.Pointer, effectId: string): void { if (performance.now() < this.suppressBoardTapUntil) return; const start = this.pointerDownAt; const moved = !start || Math.hypot(pointer.x - start.x, pointer.y - start.y) > 8; if (!moved && !this.busy && !this.hasInfoOverlay()) this.actions.linkInfo(effectId); }
  /** Blocks the board while keeping dismissal discoverable: tap anywhere outside the card. */
  private infoBackdrop(cx: number, cy: number, width: number, height: number): void { const backdrop = this.add.rectangle(cx, cy, width, height, 0x020907, .46).setDepth(19).setInteractive(); backdrop.on("pointerup", () => this.closeInfoFromPointer()); }
  private closeInfoFromPointer(): void { this.consumeNextPointerUp = true; this.suppressBoardTapUntil = performance.now() + 120; this.dragging = false; this.infoScrollDragY = null; this.pointerDownAt = null; if (this.model?.showSettings) this.actions.closeSettings(); else this.actions.closeInfo(); }
  /**
   * Open only after the HUD tap has fully completed.  Scheduling a zero-delay
   * timer from `pointerdown` can create the backdrop before that same tap's
   * `pointerup`; the backdrop then immediately closes the settings modal.
   */
  private openSettingsFromHud(): void { this.input.once("pointerup", () => this.actions.openSettings()); }
  private scrollInfo(delta: number): void { if (!this.model || this.model.selectedGemIndex === null || this.infoScrollMax <= 0) return; const next = Phaser.Math.Clamp(this.infoScrollOffset + delta, 0, this.infoScrollMax); if (next === this.infoScrollOffset) return; this.infoScrollOffset = next; this.render(); }
  private setWheelAngle(angle: number): void { if (!this.wheel) return; this.visualAngle = angle; this.wheel.setAngle(((angle + this.layout.gear.angle + this.gearThemeAngleOffset + 180) % 360 + 360) % 360 - 180); this.keepLabelsUpright(); }
  /** A quiet visual cue that keeps the central action discoverable without distracting from the board. */
  private addImpulseIdlePulse(impulseIcon: Phaser.GameObjects.Image): void {
    if (globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
    this.tweens.add({ targets: impulseIcon, scaleX: impulseIcon.scaleX * 1.035, scaleY: impulseIcon.scaleY * 1.035, alpha: .92, duration: 1250, ease: "Sine.InOut", yoyo: true, repeat: -1 });
  }
  private keepLabelsUpright(): void { if (!this.wheel) return; const angle = this.wheel.rotation; const cos = Math.cos(angle); const sin = Math.sin(angle); for (const slot of this.innerSlots) { const x = this.wheel.x + slot.localX * cos - slot.localY * sin; const y = this.wheel.y + slot.localX * sin + slot.localY * cos; slot.sphere.setPosition(x, y); slot.text.setPosition(x, y).setAngle(0); slot.badge?.setPosition(x + slot.sphere.displayWidth * .33, y + slot.sphere.displayHeight * .33).setAngle(0); } for (const slot of [...this.queuePreviewSlots, ...this.queueTransitionGhosts]) { const x = this.wheel.x + slot.localX * cos - slot.localY * sin; const y = this.wheel.y + slot.localX * sin + slot.localY * cos; slot.sphere.setPosition(x, y); slot.text?.setPosition(x, y).setAngle(0); } }
  private fireImpulse(core: Phaser.GameObjects.Arc): void {
    if (this.busy) this.interruptImpulsePresentation();
    if (!this.model || this.model.state.won || this.model.outcome || this.hasInfoOverlay(this.model) || this.model.tutorial || this.model.flows.some((flow) => !flow.interactable)) return;
    const before = this.model; this.busy = true; const plan = this.actions.impulse();
    if (!plan) { this.busy = false; return; }
    this.activeImpulsePlan = plan; this.impulsePresentationEpoch += 1;
    this.actions.audioCue("pulse.start"); this.fadeFlowsAfterImpulse = true;
    if (core.active) this.tweens.add({ targets: core, scaleX: 1.22, scaleY: 1.22, yoyo: true, duration: RDN_MOTION.impulseChargeMs, repeat: 1 });
    this.cameras.main.flash(110, 90, 235, 150);
    const transactionDuration = this.playImpulseDischarge(before, plan);
    this.impulseCompletionTimer = this.scheduleImpulseTask(transactionDuration, () => { this.busy = false; this.activeImpulsePlan = undefined; this.impulseCompletionTimer = undefined; this.flushPendingRender(); });
  }
  /** Resolves the already-calculated move immediately, leaving its applied values readable for the next impulse. */
  private interruptImpulsePresentation(): void {
    const plan = this.activeImpulsePlan;
    this.impulsePresentationEpoch += 1;
    this.impulseCompletionTimer?.remove(false); this.impulseCompletionTimer = undefined;
    this.activeImpulsePlan = undefined; this.busy = false; this.actions.stopSfx();
    this.renderPending = false; this.render();
    if (plan) this.showInterruptedImpulseResults(plan);
  }
  /** All delayed presentation work belongs to the current impulse epoch and becomes inert when skipped. */
  private scheduleImpulseTask(delayMs: number, callback: () => void): Phaser.Time.TimerEvent {
    const epoch = this.impulsePresentationEpoch;
    return this.time.delayedCall(delayMs, () => { if (epoch === this.impulsePresentationEpoch) callback(); });
  }
  /** One-shot, multi-particle current from the impulse to every currently active gem. */
  private playImpulseDischarge(model: RdnSceneModel, plan: ImpulseResolutionPlan): number {
    const { width, height } = this.scale; const layout = this.layout;
    const outerRadius = Math.min(width * .39, height * .31); const centerX = width / 2; const centerY = height * .49; const themeDecoration = getRdnThemeDecorationCalibration(layout.positions, this.visualSet(model));
    const ringX = centerX + outerRadius * (layout.ring.offsetX + themeDecoration.ring.offsetX); const ringY = centerY + outerRadius * (layout.ring.offsetY + themeDecoration.ring.offsetY);
    const startX = this.wheelCenter.x; const startY = this.wheelCenter.y;
    this.actions.audioCue("pulse.travel");
    for (const flow of model.flows.filter((item) => item.interactable)) {
      const destination = this.outerSlotPoint(ringX, ringY, outerRadius, flow.targetId, model.level.positions, layout.outerSlots.angleOffset, this.visualSet(model));
      this.animateImpulseDischargeSegment(startX, startY, destination.x, destination.y, 0, `target-${flow.targetId}`);
    }
    const effectPresentations = new Map<string, readonly ImpactEffectPresentation[]>();
    for (const impact of plan.impacts) effectPresentations.set(this.impactTimingKey(impact.targetId, impact.generation), this.effectPresentationsForImpact(plan.effectEvents, impact));
    const schedule = this.impulsePresentationSchedule(model, plan, effectPresentations);
    this.effectRenderer?.playImpulseDischarge(model.effectPreviewEvents, schedule.linkStartDelays);
    if (model.effectPreviewEvents.length) {
      this.skipOperationFloatKey = `${model.level.id}-${model.state.impulses + 1}`;
    }
    let end = 0;
    for (const impact of plan.impacts) {
      const delay = schedule.impactDelays.get(this.impactTimingKey(impact.targetId, impact.generation)) ?? impulseImpactDelayMs(impact.generation);
      const presentations = effectPresentations.get(this.impactTimingKey(impact.targetId, impact.generation)) ?? [];
      end = Math.max(end, delay + this.impactTimelineDurationMs(impact, presentations) + this.chainReleaseTimelineDurationMs(model, impact));
      this.scheduleImpulseTask(delay, () => this.presentImpulseImpact(impact, presentations, this.effectEventsForImpact(plan.effectEvents, impact)));
    }
    const impactKeys = new Set(plan.impacts.map((impact) => this.impactTimingKey(impact.targetId, impact.generation)));
    for (const event of plan.effectEvents) if ((event.type === "AREA_ICE_APPLIED" || event.type === "AREA_INVERTER_APPLIED") && event.gemId && event.effectId) {
      const targetId = Number(event.gemId.replace("target-", "")); if (!Number.isInteger(targetId) || model.state.outerValues[targetId] === 0 || impactKeys.has(this.impactTimingKey(targetId, event.generation))) continue;
      const triggerType = event.type === "AREA_ICE_APPLIED" ? "AREA_ICE_TRIGGERED" : "AREA_INVERTER_TRIGGERED";
      const trigger = plan.effectEvents.find((candidate) => candidate.type === triggerType && candidate.effectId === event.effectId && candidate.generation === event.generation);
      if (!trigger?.gemId) continue;
      const sourceId = Number(trigger.gemId.replace("target-", "")); if (!Number.isInteger(sourceId)) continue;
      const sourceKey = this.impactTimingKey(sourceId, event.generation); const sourceImpact = plan.impacts.find((impact) => this.impactTimingKey(impact.targetId, impact.generation) === sourceKey);
      const sourceDelay = schedule.impactDelays.get(sourceKey) ?? impulseImpactDelayMs(event.generation);
      const delay = sourceDelay + (sourceImpact ? this.effectResolutionDurationMs(effectPresentations.get(sourceKey) ?? []) : 0);
      end = Math.max(end, delay + this.effectIconTimelineDurationMs(false));
      this.scheduleImpulseTask(delay, () => this.presentAreaEffectApplication(event));
    }
    for (const event of plan.effectEvents) if (event.type === "CHAIN_BLOCKED" && event.gemId) {
      const targetId = Number(event.gemId.replace("target-", ""));
      if (!Number.isInteger(targetId)) continue;
      const delay = schedule.impactDelays.get(this.impactTimingKey(targetId, event.generation)) ?? impulseImpactDelayMs(event.generation);
      this.scheduleImpulseTask(delay, () => this.actions.audioCue("effect.link.chain"));
    }
    return end;
  }
  /**
   * Keeps the resolver atomic while allowing the visual Link hand-off to be
   * tuned independently. Branches calculate independently, then converge at
   * the latest visual arrival.
   */
  private impulsePresentationSchedule(model: RdnSceneModel, plan: ImpulseResolutionPlan, presentationsByImpact: ReadonlyMap<string, readonly ImpactEffectPresentation[]>): { impactDelays: ReadonlyMap<string, number>; linkStartDelays: ReadonlyMap<string, number> } {
    const impactDelays = new Map<string, number>(); const linkStartDelays = new Map<string, number>();
    const impactsByKey = new Map(plan.impacts.map((impact) => [this.impactTimingKey(impact.targetId, impact.generation), impact]));
    const linksById = new Map(this.effectResolver.resolve(model.level.effectConfiguration, model.level.positions).effects.filter((effect) => effect.config.scope === EffectScope.LINK && effect.target.type === EffectScope.LINK).map((effect) => [effect.id, effect]));
    const propagatedByImpact = new Map<string, EffectEngineEvent[]>();
    for (const event of plan.effectEvents) if (event.type === "FLOW_PROPAGATED" && event.linkId && event.gemId) {
      const targetId = Number(event.gemId.replace("target-", "")); if (!Number.isInteger(targetId)) continue;
      const key = this.impactTimingKey(targetId, event.generation); const list = propagatedByImpact.get(key) ?? []; list.push(event); propagatedByImpact.set(key, list);
    }
    for (const impact of [...plan.impacts].sort((left, right) => left.generation - right.generation || left.targetId - right.targetId)) {
      const key = this.impactTimingKey(impact.targetId, impact.generation); let delay = impulseImpactDelayMs(impact.generation);
      for (const event of propagatedByImpact.get(key) ?? []) {
        const link = event.linkId ? linksById.get(event.linkId) : undefined;
        if (!link || link.target.type !== EffectScope.LINK) continue;
        const source = link.target.fromGem.id === event.gemId ? link.target.toGem : link.target.fromGem;
        const sourceKey = this.impactTimingKey(source.index, event.generation - 1);
        const sourceImpact = impactsByKey.get(sourceKey);
        const sourceDelay = impactDelays.get(sourceKey) ?? impulseImpactDelayMs(Math.max(0, event.generation - 1));
        const sourcePresentations = presentationsByImpact.get(sourceKey) ?? [];
        const linkStart = sourceDelay + (sourceImpact ? this.linkFlowPresentationDelayMs(plan.effectEvents, source.index, event.generation - 1, sourcePresentations) : 0);
        if (event.flowId) linkStartDelays.set(event.flowId, linkStart);
        delay = Math.max(delay, linkStart + EFFECT_PHASER_VISUAL.impulseDischarge.linkSegmentDurationMs);
      }
      impactDelays.set(key, delay);
    }
    return { impactDelays, linkStartDelays };
  }
  private impactTimingKey(targetId: number, generation: number): string { return `${targetId}:${generation}`; }
  private hasVisibleGemEffectResolution(events: readonly EffectEngineEvent[], targetId: number, generation: number): boolean {
    const gemId = `target-${targetId}`;
    const visibleGemEvents: readonly EffectEngineEvent["type"][] = ["SHIELD_ABSORBED", "WALL_HIT", "ICE_HIT", "FIRE_HIT", "MIRROR_APPLIED", "GEM_AMPLIFIER_APPLIED", "GEM_INVERTER_APPLIED", "ELEMENTAL_BYPASSED", "ELEMENTAL_BLOCKED", "TIMER_TICK", "TIMER_EXPIRED", "TIMER_COMPLETED", "CORRUPTION_APPLIED"];
    return events.some((event) => event.gemId === gemId && event.generation === generation && visibleGemEvents.includes(event.type) && shouldPresentEffectEvent(event));
  }
  /** Chooses the visual gate without ever altering the already-resolved flow value. */
  private linkFlowPresentationDelayMs(events: readonly EffectEngineEvent[], targetId: number, generation: number, presentations: readonly ImpactEffectPresentation[]): number {
    const policy: LinkFlowPolicy = EFFECT_PHASER_VISUAL.impulseDischarge.linkFlowPolicy;
    if (policy === "continue-immediately") return 0;
    if (policy === "wait-for-resolution") return this.hasVisibleGemEffectResolution(events, targetId, generation) ? this.effectResolutionDurationMs(presentations) : 0;
    return this.causalGemEffectResolutionDurationMs(events, targetId, generation, presentations);
  }
  /** Only these pre-operation effects can alter the value carried by an outgoing Link. */
  private causalGemEffectResolutionDurationMs(events: readonly EffectEngineEvent[], targetId: number, generation: number, presentations: readonly ImpactEffectPresentation[]): number {
    const gemId = `target-${targetId}`;
    const causalFrames = new Set(events
      .filter((event) => event.gemId === gemId && event.generation === generation && shouldPresentEffectEvent(event)
        && (event.type === "SHIELD_ABSORBED" || event.type === "MIRROR_APPLIED" || event.type === "GEM_AMPLIFIER_APPLIED"))
      .map((event) => this.effectFrameForEvent(event))
      .filter((frame): frame is string => !!frame));
    return this.effectResolutionDurationMs(presentations.filter((presentation) => causalFrames.has(presentation.frame)));
  }
  private animateImpulseDischargeSegment(startX: number, startY: number, endX: number, endY: number, delay: number, destinationGemId: string): void {
    const visual = EFFECT_PHASER_VISUAL.impulseDischarge; const dx = endX - startX; const dy = endY - startY; const length = Math.max(1, Math.hypot(dx, dy));
    for (let tail = 0; tail < visual.tailCount; tail += 1) for (let index = 0; index < visual.particleCount; index += 1) {
      const halo = this.add.circle(startX, startY, visual.haloRadius, visual.haloColor, visual.haloAlpha).setDepth(visual.depth);
      const particle = this.add.circle(startX, startY, visual.particleRadius, visual.color, visual.particleAlpha).setStrokeStyle(visual.particleStrokeWidth, visual.particleStrokeColor, 1).setDepth(visual.depth + 1);
      const progress = { value: 0 }; const phase = tail * visual.tailPhaseSpread + index * visual.phaseSpread;
      this.tweens.add({ targets: progress, value: 1, delay: delay + index * visual.particleStaggerMs, duration: visual.directDurationMs, ease: "Sine.InOut", onUpdate: () => {
        const baseX = startX + dx * progress.value; const baseY = startY + dy * progress.value; const weave = Math.sin(progress.value * Math.PI * 2 * visual.weaveTurns + phase) * visual.weaveAmplitude; const intensity = Math.sin(progress.value * Math.PI * .82);
        const x = baseX - dy / length * weave; const y = baseY + dx / length * weave;
        halo.setPosition(x, y).setScale(visual.haloMinScale + intensity * visual.haloScaleRange).setAlpha(intensity * visual.haloAlpha);
        particle.setPosition(x, y).setScale(visual.particleMinScale + intensity * visual.particleScaleRange).setAlpha(intensity * visual.particleAlpha);
      }, onComplete: () => { this.tweens.add({ targets: [halo, particle], alpha: 0, scale: .3, duration: visual.arrivalBurstDurationMs, ease: "Cubic.Out", onComplete: () => { halo.destroy(); particle.destroy(); } }); } });
    }
    // The leading particle determines the logical arrival; trailing particles stay scenic only.
    this.impulseDischargeArrival(destinationGemId, delay + visual.directDurationMs);
  }
  private impulseDischargeArrival(gemId: string, delay: number): void {
    const index = Number(gemId.replace("target-", "")); const model = this.model; if (!model || !Number.isInteger(index)) return;
    const { width, height } = this.scale; const outerRadius = Math.min(width * .39, height * .31); const themeDecoration = getRdnThemeDecorationCalibration(this.layout.positions, this.visualSet(model)); const point = this.outerSlotPoint(width / 2 + outerRadius * (this.layout.ring.offsetX + themeDecoration.ring.offsetX), height * .49 + outerRadius * (this.layout.ring.offsetY + themeDecoration.ring.offsetY), outerRadius, index, model.level.positions, this.layout.outerSlots.angleOffset, this.visualSet(model)); const visual = EFFECT_PHASER_VISUAL.impulseDischarge;
    for (let sparkIndex = 0; sparkIndex < visual.arrivalBurstCount; sparkIndex += 1) { const angle = sparkIndex * Math.PI * 2 / visual.arrivalBurstCount + .23; const spark = this.add.circle(point.x, point.y, Math.max(1.4, visual.particleRadius * .8), visual.color, visual.particleAlpha).setDepth(visual.depth + 1); this.tweens.add({ targets: spark, x: point.x + Math.cos(angle) * visual.arrivalBurstDistance, y: point.y + Math.sin(angle) * visual.arrivalBurstDistance, alpha: 0, scale: .3, delay, duration: visual.arrivalBurstDurationMs, ease: "Cubic.Out", onComplete: () => spark.destroy() }); }
  }
  /** Values arrive with their own flow, so chained gems never wait for the first target's label. */
  private playDischargeValueFloats(model: RdnSceneModel, ringX: number, ringY: number, outerRadius: number): void {
    const visual = EFFECT_PHASER_VISUAL.impulseDischarge; const occurrences = new Map<string, number>();
    for (const event of model.effectPreviewEvents) {
      if (event.type !== "FLOW_ARRIVED" || !event.gemId || !event.value) continue;
      const index = Number(event.gemId.replace("target-", "")); if (!Number.isInteger(index)) continue;
      const count = occurrences.get(event.gemId) ?? 0; occurrences.set(event.gemId, count + 1);
      const target = this.outerSlotPoint(ringX, ringY, outerRadius, index, model.level.positions, this.layout.outerSlots.angleOffset, this.visualSet(model));
      const delay = event.generation === 0 ? visual.directDurationMs + (visual.particleCount - 1) * visual.particleStaggerMs : visual.directDurationMs + (event.generation - 1) * visual.linkGenerationDelayMs + visual.linkSegmentDurationMs + (visual.particleCount - 1) * visual.particleStaggerMs;
      this.dischargeValueFloat(target.x + (count % 2 ? 13 : -13), target.y, outerRadius * this.layout.outerSlots.sphereRadius, event.value, delay);
    }
  }
  private dischargeValueFloat(x: number, y: number, radius: number, value: number, delay: number): void {
    const visual = EFFECT_PHASER_VISUAL.impulseDischarge; const text = this.sphereLabel(x, y - radius * .9 - 10, format(value), radius * 1.15, visual.valueFloatColor).setDepth(visual.depth + 2); const scaleX = text.scaleX; const scaleY = text.scaleY;
    text.setScale(scaleX * .78, scaleY * .78).setAlpha(0);
    this.tweens.add({ targets: text, y: y - radius * .9 - 10 - visual.valueFloatRise, alpha: 0, scaleX, scaleY, delay, duration: visual.valueFloatDurationMs, ease: "Cubic.Out", onStart: () => text.setAlpha(1), onComplete: () => text.destroy() });
  }
  /** Presentation-only commit: the plan is already calculated, this only reveals it at impact. */
  private presentImpulseImpact(impact: ImpulseResolutionPlan["impacts"][number], effectPresentations: readonly ImpactEffectPresentation[] = [], effectEvents: readonly EffectEngineEvent[] = []): void {
    const slot = this.outerSlots.get(impact.targetId); if (!slot) return;
    this.events.emit("IMPULSE_GEM_IMPACT", impact);
    this.effectRenderer?.playImpactEffects(effectEvents);
    // Effects explain the incoming value before the board shows its resulting
    // number. Cues without an icon still belong to that same first phase.
    for (const presentation of effectPresentations.filter((item) => !item.frame)) {
      const cue = this.effectCue(presentation);
      if (cue) this.actions.audioCue(cue);
    }
    const resolveValue = () => {
      const valueChanged = impact.resultValue !== impact.previousValue;
      const zero = valueChanged && impact.resultValue === 0;
      const noChange = !valueChanged && impact.appliedValue === 0;
      const showNoChangeFeedback = !noChange || EFFECT_PHASER_VISUAL.impactFeedback.noChange.enabled;
      if (valueChanged) this.actions.audioCue(zero ? "gem.zero" : "gem.change");
      else if (noChange && showNoChangeFeedback) this.actions.audioCue(impact.operation === "skip" ? "effect.skip" : "gem.noChange");
      const gemTintBeforeImpact = slot.gem.tintTopLeft;
      slot.text.setText(format(impact.resultValue)).setColor(impact.resultValue === 0 ? "#e6e6e6" : "#ffffff");
      if (impact.resultValue === 0) slot.gem.setTint(0x909090);
      const radius = Math.max(slot.gem.displayWidth, slot.gem.displayHeight) / 2;
      const absorbed = !zero && impact.resultValue === impact.previousValue;
      if (zero) this.lastZeroBurstKey = `${this.model?.level.id}-${this.model?.state.impulses}`;
      if (showNoChangeFeedback) this.pulseImpactGem(slot.gem, zero ? "zero" : absorbed ? "absorbed" : "normal");
      if (zero) this.startChainRelease(`target-${impact.targetId}`);
      if (showNoChangeFeedback) this.playImpactFeedback(slot.gem, slot.text, impact.targetId, radius, zero ? "zero" : absorbed ? "absorbed" : "normal", gemTintBeforeImpact);
      const blockedByBarrier = effectPresentations.some((effect) => effect.frame === "effect-wall" || effect.frame === "effect-ice" || effect.frame === "fire");
      const absorbedByShield = effectPresentations.some((effect) => effect.frame === "effect-shield");
      const displayedOperation = blockedByBarrier || absorbedByShield || impact.operation === null ? format(impact.appliedValue) : formatOperator(impact.operation);
      if (showNoChangeFeedback) this.showImpactLabel(impact.targetId, slot.text.x, slot.text.y, radius, displayedOperation, zero);
    };
    if (effectPresentations.some((effect) => !!effect.frame)) {
      const reduce = EFFECT_PHASER_VISUAL.impactFeedback.reducedMotion || globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
      const radius = Math.max(slot.gem.displayWidth, slot.gem.displayHeight) / 2;
      this.showImpactEffectIcons(slot.gem.x, slot.gem.y, radius, effectPresentations, reduce, resolveValue);
    } else resolveValue();
  }
  private playImpactFeedback(gem: Phaser.GameObjects.Image, gemValue: Phaser.GameObjects.Text, targetId: number, radius: number, variant: "normal" | "absorbed" | "zero", gemTintBeforeImpact?: number, onZeroBreakComplete?: () => void): void {
    const visual = EFFECT_PHASER_VISUAL.impactFeedback; const style = visual[variant]; const reduce = visual.reducedMotion || globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const x = gem.x; const y = gem.y; const count = reduce ? Math.max(2, Math.ceil(style.particles / 3)) : style.particles;
    if (variant !== "zero") {
      const flash = this.acquireImpactCircle(x, y, radius * .8, style.color, .28, visual.depth);
      this.tweens.add({ targets: flash, scale: 1.45, alpha: 0, duration: reduce ? 120 : style.durationMs, ease: "Cubic.Out", onComplete: () => this.releaseImpact(flash) });
    }
    const ring = style.ring;
    if (ring.enabled) {
      const contactRing = this.trackImpact(this.add.circle(x, y, radius * ring.radiusRatio, style.color, 0).setStrokeStyle(Math.max(2, radius * ring.strokeWidthRatio), ring.color, ring.alpha).setDepth(visual.depth + 1));
      this.tweens.add({ targets: contactRing, scale: ring.targetScale, alpha: ring.alpha, duration: reduce ? 110 : ring.durationMs, yoyo: true, hold: ring.holdMs, ease: "Sine.Out", onComplete: () => this.releaseImpact(contactRing) });
    }
    for (let index = 0; index < count; index += 1) { const angle = Math.PI * 2 * index / count + targetId * .43; const distance = radius * style.distanceRatio * (.9 + (index % 3) * .2); const color = index % 6 === 4 ? style.secondaryParticleColor : index % 6 === 5 ? style.tertiaryParticleColor : style.particleColor; const spark = this.acquireImpactCircle(x, y, Math.max(9.6, radius * style.particleRadiusRatio), color, 1, visual.depth + 2); this.tweens.add({ targets: spark, x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance, scale: .12, alpha: 0, duration: reduce ? 140 : style.durationMs, delay: reduce ? 0 : index * 12, ease: "Cubic.Out", onComplete: () => this.releaseImpact(spark) }); }
    if (variant === "zero" && !reduce) this.showZeroGemShatter(gem, gemValue, gemTintBeforeImpact ?? 0xffffff, onZeroBreakComplete);
    else if (variant === "zero") this.scheduleImpulseTask(0, () => { this.actions.audioCue("gem.break"); onZeroBreakComplete?.(); });
    this.events.emit("IMPULSE_FEEDBACK_SOUND", { variant });
    this.triggerImpactHaptic(variant === "zero");
  }
  /** The value commit is a physical response of the gem, not merely a ring around it. */
  private pulseImpactGem(gem: Phaser.GameObjects.Image, variant: "normal" | "absorbed" | "zero"): void {
    if (EFFECT_PHASER_VISUAL.impactFeedback.reducedMotion || globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
    const style = EFFECT_PHASER_VISUAL.impactFeedback[variant]; const scaleX = gem.scaleX; const scaleY = gem.scaleY;
    this.tweens.add({ targets: gem, scaleX: scaleX * style.pulseScale, scaleY: scaleY * style.pulseScale, duration: 115, yoyo: true, ease: "Sine.Out" });
  }
  private effectPresentationsForImpact(events: readonly EffectEngineEvent[], impact: ImpulseResolutionPlan["impacts"][number]): readonly ImpactEffectPresentation[] {
    const gemId = `target-${impact.targetId}`;
    const eventsForGem = this.effectEventsForImpact(events, impact);
    const presentations: ImpactEffectPresentation[] = eventsForGem.flatMap((event) => {
      if (!shouldPresentEffectEvent(event)) return [];
      const frame = this.effectFrameForEvent(event);
      if (!frame) return [];
      const breakingType = event.type === "WALL_HIT" ? "WALL_BROKEN" : event.type === "ICE_HIT" ? "ICE_BROKEN" : event.type === "FIRE_HIT" ? "FIRE_BROKEN" : event.type === "SHIELD_ABSORBED" ? "SHIELD_DEPLETED" : undefined;
      const audioCue = event.type === "ELEMENTAL_BLOCKED"
        ? event.elementalAffinity === "ice" ? "effect.iceResist" : "effect.fireResist"
        : event.type === "ELEMENTAL_BYPASSED"
          ? event.elementalAffinity === "ice" ? "effect.iceMelt" : "effect.fireExtinguish"
          : undefined;
      return [{ frame, breaks: !!breakingType && eventsForGem.some((candidate) => candidate.type === breakingType), audioCue }];
    });
    // Inverter is applied after the value mutation; retain a semantic fallback so
    // its icon is still presented if its event belongs to a later resolution phase.
    if (!presentations.some((effect) => effect.frame === "effect-inverter") && this.model) {
      const inverter = this.effectResolver.resolve(this.model.level.effectConfiguration, this.model.level.positions).effects.find((effect) => effect.config.type === GemEffectType.INVERTER && effect.target.type === EffectScope.GEM && effect.target.gem.id === gemId);
      if (inverter && impact.resultValue !== impact.previousValue) presentations.push({ frame: "effect-inverter", breaks: false });
    }
    return presentations;
  }
  private effectEventsForImpact(events: readonly EffectEngineEvent[], impact: ImpulseResolutionPlan["impacts"][number]): readonly EffectEngineEvent[] { return events.filter((event) => event.gemId === `target-${impact.targetId}` && event.generation === impact.generation); }
  private effectFrameForEvent(event: EffectEngineEvent): string | undefined {
    if (event.type === "SHIELD_ABSORBED") return "effect-shield";
    if (event.type === "WALL_HIT") return "effect-wall";
    if (event.type === "ICE_HIT") return "effect-ice";
    if (event.type === "FIRE_HIT") return "fire";
    if (event.type === "MIRROR_APPLIED") return "effect-mirror-sign";
    if (event.type === "GEM_AMPLIFIER_APPLIED") return "effect-amplifier";
    if (event.type === "GEM_INVERTER_APPLIED") return "effect-inverter";
    if (event.type === "TIMER_TICK" || event.type === "TIMER_EXPIRED" || event.type === "TIMER_COMPLETED") return "effect-timer";
    if (event.type === "CORRUPTION_APPLIED") return "effect-corruption";
    if (event.type === "ELEMENTAL_BLOCKED" || event.type === "ELEMENTAL_BYPASSED") return event.elementalAffinity === "ice" ? "effect-ice" : "fire";
    if (event.type === "BOMB_TRIGGERED" || event.type === "AREA_TRIGGERED") return "effect-area-bomb";
    if (event.type === "AREA_ICE_TRIGGERED") return "effect-ice";
    if (event.type === "AREA_INVERTER_TRIGGERED") return "effect-inverter";
    if (event.type === "AREA_ICE_APPLIED") return "effect-ice";
    if (event.type === "AREA_INVERTER_APPLIED") return "effect-inverter";
    if (event.type === "FLOW_PROPAGATED" && event.linkId && this.model) {
      const effect = this.effectResolver.resolve(this.model.level.effectConfiguration, this.model.level.positions).effects.find((item) => item.id === event.linkId);
      return effect ? effectAssetFrame(effect) : undefined;
    }
    return undefined;
  }
  /** Area ICE and INVERTER alter target state without a numeric impact; present them explicitly on every affected gem. */
  private presentAreaEffectApplication(event: EffectEngineEvent): void {
    const targetId = event.gemId ? Number(event.gemId.replace("target-", "")) : Number.NaN; const slot = this.outerSlots.get(targetId); if (!slot) return;
    const frame = event.type === "AREA_ICE_APPLIED" ? "effect-ice" : event.type === "AREA_INVERTER_APPLIED" ? "effect-inverter" : undefined; if (!frame) return;
    this.effectRenderer?.playImpactEffects([event]);
    const reduce = EFFECT_PHASER_VISUAL.impactFeedback.reducedMotion || globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const radius = Math.max(slot.gem.displayWidth, slot.gem.displayHeight) / 2;
    this.showImpactEffectIcons(slot.gem.x, slot.gem.y, radius, [{ frame, breaks: false }], reduce, () => undefined);
  }
  /** Advances only when the preceding icon animation actually completes. */
  private showImpactEffectIcons(x: number, y: number, radius: number, effects: readonly ImpactEffectPresentation[], reduced: boolean, onComplete: () => void): void {
    const sequence = effects.filter((item) => !!item.frame); let index = 0;
    const next = () => {
      const effect = sequence[index++];
      if (!effect) { onComplete(); return; }
      const cue = this.effectCue(effect); if (cue) this.actions.audioCue(cue);
      this.showAbsorbedEffectIcon(x, y, radius, effect.frame, effect.breaks, reduced, next);
    };
    next();
  }
  /** Maps the semantic presentation to its independently configurable audio cue. */
  private effectCue(presentation: ImpactEffectPresentation): string | undefined {
    return presentation.audioCue ?? (presentation.frame.includes("shield") ? "effect.shield"
      : presentation.frame.includes("area-bomb") ? "effect.area.bombs"
      : presentation.frame.includes("wall") ? "effect.wall"
      : presentation.frame.includes("ice") ? "effect.freeze"
      : presentation.frame === "fire" ? "effect.fire"
      : presentation.frame.includes("mirror") ? "effect.mirror"
      : presentation.frame.includes("amplifier") ? "effect.amplifier"
      : presentation.frame.includes("inverter") ? "effect.inverter"
      : presentation.frame.includes("timer") ? "effect.timer"
      : presentation.frame.includes("corruption") ? "effect.corruption" : undefined);
  }
  private showAbsorbedEffectIcon(x: number, y: number, radius: number, frame: string, breaks: boolean, reduced: boolean, onComplete: () => void, textureOverride?: "rdn-effects" | "rdn-effect-actions"): void {
    const config = EFFECT_PHASER_VISUAL.impactFeedback.absorbedIcon;
    const texture = textureOverride ?? (frame === "fire" ? "rdn-effect-actions" : "rdn-effects");
    const icon = this.trackImpact(this.add.image(x, y - radius * config.offsetYRatio, texture, frame).setDisplaySize(radius * config.sizeRatio, radius * config.sizeRatio).setDepth(EFFECT_PHASER_VISUAL.impactFeedback.depth + config.depthOffset).setAlpha(0).setScale(config.initialScale));
    const fadeIn = reduced ? 0 : config.fadeInMs; const hold = reduced ? 0 : config.holdMs; const fadeOut = reduced ? 120 : config.fadeOutMs;
    this.tweens.add({ targets: icon, alpha: config.alpha, scaleX: config.finalScale, scaleY: config.finalScale, duration: fadeIn, ease: "Sine.Out", onComplete: () => {
      if (breaks && config.shatter.enabled && !reduced) this.tweens.add({ targets: icon, alpha: config.alpha, duration: Math.max(1, config.durationMs - fadeIn), ease: "Linear", onComplete: () => { this.actions.audioCue("effect.barrierBreak"); this.shatterImage(texture, frame, x, y - radius * config.offsetYRatio, radius * config.sizeRatio * config.finalScale, undefined, false, onComplete); this.releaseImpact(icon); } });
      else this.tweens.add({ targets: icon, alpha: 0, delay: hold, duration: fadeOut, ease: "Sine.In", onComplete: () => { this.releaseImpact(icon); onComplete(); } });
    } });
  }
  /** Keep the original coloured gem visible for the icon phase, then break that sprite apart. */
  private showZeroGemShatter(gem: Phaser.GameObjects.Image, gemValue: Phaser.GameObjects.Text, tint: number, onComplete?: () => void): void {
    const icon = EFFECT_PHASER_VISUAL.impactFeedback.zeroGemIcon;
    const size = Math.max(gem.displayWidth, gem.displayHeight);
    const shardGem = this.trackImpact(this.add.image(gem.x, gem.y, gem.texture.key, gem.frame.name)
      .setDisplaySize(size * icon.sizeRatio / icon.finalScale, size * icon.sizeRatio / icon.finalScale)
      .setTint(tint).setDepth(EFFECT_PHASER_VISUAL.impactFeedback.depth + icon.depthOffset)
      .setAlpha(0).setScale(icon.initialScale));
    const zeroValue = this.trackImpact(this.add.text(gem.x, gem.y, "0", {
      fontFamily: gemValue.style.fontFamily,
      fontSize: gemValue.style.fontSize,
      fontStyle: gemValue.style.fontStyle,
      color: "#ffffff",
      stroke: gemValue.style.stroke,
      strokeThickness: gemValue.style.strokeThickness,
    }).setOrigin(gemValue.originX, gemValue.originY).setScale(gemValue.scaleX, gemValue.scaleY)
      .setDepth(EFFECT_PHASER_VISUAL.impactFeedback.depth + EFFECT_PHASER_VISUAL.impactFeedback.label.depthOffset)
      .setAlpha(0));
    this.tweens.add({ targets: zeroValue, alpha: 1, duration: icon.fadeInMs, ease: "Sine.Out" });
    this.tweens.add({ targets: shardGem, alpha: icon.alpha, scaleX: icon.finalScale, scaleY: icon.finalScale, duration: icon.fadeInMs, ease: "Sine.Out", onComplete: () => {
      if (icon.shatter.enabled) this.tweens.add({ targets: shardGem, alpha: icon.alpha, duration: Math.max(1, icon.durationMs - icon.fadeInMs), ease: "Linear", onComplete: () => {
        this.actions.audioCue("gem.break");
        this.shatterImage(gem.texture.key, gem.frame.name, gem.x, gem.y - size * icon.offsetYRatio, size * icon.sizeRatio, tint, true, onComplete);
        this.releaseImpact(shardGem);
        this.releaseImpact(zeroValue);
      } });
      else {
        this.actions.audioCue("gem.break");
        this.tweens.add({ targets: [shardGem, zeroValue], alpha: 0, delay: icon.holdMs, duration: icon.fadeOutMs, ease: "Sine.In", onComplete: () => { this.releaseImpact(shardGem); this.releaseImpact(zeroValue); onComplete?.(); } });
      }
    } });
  }
  private shatterImage(textureKey: string, frame: string | number, x: number, y: number, size: number, tint?: number, zeroGem = false, onComplete?: () => void): void {
    const config = zeroGem ? EFFECT_PHASER_VISUAL.impactFeedback.zeroGemIcon.shatter : EFFECT_PHASER_VISUAL.impactFeedback.absorbedIcon.shatter;
    const textureFrame = this.textures.getFrame(textureKey, frame); if (!textureFrame) { onComplete?.(); return; }
    const columns = 4; const rows = Math.ceil(config.fragments / columns); const cropWidth = textureFrame.width / columns; const cropHeight = textureFrame.height / rows;
    let remaining = config.fragments;
    for (let index = 0; index < config.fragments; index += 1) {
      const column = index % columns; const row = Math.floor(index / columns); const angle = Math.PI * 2 * index / config.fragments + .18;
      const fragment = this.trackImpact(this.add.image(x + (column - (columns - 1) / 2) * size / columns, y + (row - (rows - 1) / 2) * size / rows, textureKey, frame).setCrop(column * cropWidth, row * cropHeight, cropWidth, cropHeight).setDisplaySize(size / columns, size / rows).setAlpha(config.alpha).setDepth(EFFECT_PHASER_VISUAL.impactFeedback.depth + EFFECT_PHASER_VISUAL.impactFeedback.absorbedIcon.depthOffset));
      if (tint !== undefined) fragment.setTint(tint);
      const distance = size * config.distanceRatio * (.7 + (index % 3) * .17);
      this.tweens.add({ targets: fragment, x: fragment.x + Math.cos(angle) * distance, y: fragment.y + Math.sin(angle) * distance, angle: (index % 2 ? -1 : 1) * 360 * config.rotation, alpha: 0, scaleX: config.finalScale, scaleY: config.finalScale, duration: config.durationMs, ease: "Cubic.Out", onComplete: () => { this.releaseImpact(fragment); remaining -= 1; if (remaining === 0) onComplete?.(); } });
    }
  }
  /** Effects explain the hit first; the resulting gem feedback follows them. */
  private impactTimelineDurationMs(impact: ImpulseResolutionPlan["impacts"][number], effects: readonly ImpactEffectPresentation[]): number {
    const visual = EFFECT_PHASER_VISUAL.impactFeedback;
    const noChange = impact.resultValue === impact.previousValue && impact.appliedValue === 0;
    const base = noChange && !visual.noChange.enabled ? 0 : impact.resultValue === 0 && impact.previousValue !== 0 ? Math.max(visual.zero.durationMs, this.zeroGemShatterTimelineDurationMs()) : visual.settleMs;
    return this.effectResolutionDurationMs(effects) + base;
  }
  private effectResolutionDurationMs(effects: readonly ImpactEffectPresentation[]): number { return effects.filter((effect) => !!effect.frame).reduce((total, effect) => total + this.effectIconTimelineDurationMs(effect.breaks), 0); }
  private effectIconTimelineDurationMs(breaks: boolean): number {
    const icon = EFFECT_PHASER_VISUAL.impactFeedback.absorbedIcon;
    const visibleDuration = breaks && icon.shatter.enabled ? icon.durationMs : icon.fadeInMs + icon.holdMs + icon.fadeOutMs;
    return visibleDuration + (breaks && icon.shatter.enabled ? icon.shatter.durationMs : 0);
  }
  private zeroGemShatterTimelineDurationMs(): number {
    const gem = EFFECT_PHASER_VISUAL.impactFeedback.zeroGemIcon;
    return gem.durationMs + (gem.shatter.enabled ? gem.shatter.durationMs : 0);
  }
  /** Reserve time for the arrival, standard effect reveal and chain-emblem shatter. */
  private chainReleaseTimelineDurationMs(model: RdnSceneModel, impact: ImpulseResolutionPlan["impacts"][number]): number {
    if (impact.previousValue === 0 || impact.resultValue !== 0) return 0;
    const sourceGemId = `target-${impact.targetId}`;
    const releasesChain = this.effectResolver.resolve(model.level.effectConfiguration, model.level.positions).effects.some((effect) => effect.config.scope === EffectScope.LINK && effect.config.type === LinkEffectType.CHAIN && effect.target.type === EffectScope.LINK && effect.target.fromGem.id === sourceGemId);
    const shatter = EFFECT_PHASER_VISUAL.links.chain.destinationIcon.shatter;
    const flow = EFFECT_PHASER_VISUAL.impulseDischarge;
    const reveal = EFFECT_PHASER_VISUAL.impactFeedback.absorbedIcon;
    const chainTimeline = flow.linkSegmentDurationMs + reveal.durationMs + (shatter.enabled ? shatter.durationMs : 0);
    return releasesChain ? Math.max(0, chainTimeline - this.zeroGemShatterTimelineDurationMs()) : 0;
  }
  /** The chain follows the normal flow timing: destruction begins at the destination arrival. */
  private startChainRelease(sourceGemId: string): void {
    this.effectRenderer?.propagateChainReleaseFrom(sourceGemId, () => this.effectRenderer?.releaseChainsFrom(sourceGemId));
  }
  /** A compact final overlay shown only when a player skips an in-flight presentation. */
  private showInterruptedImpulseResults(plan: ImpulseResolutionPlan): void {
    const finalImpactByTarget = new Map<number, ImpulseResolutionPlan["impacts"][number]>();
    for (const impact of plan.impacts) finalImpactByTarget.set(impact.targetId, impact);
    const visual = EFFECT_PHASER_VISUAL.impactFeedback;
    for (const impact of finalImpactByTarget.values()) {
      const slot = this.outerSlots.get(impact.targetId); if (!slot) continue;
      const radius = Math.max(slot.gem.displayWidth, slot.gem.displayHeight) / 2;
      const label = this.trackImpact(this.sphereLabel(slot.text.x, slot.text.y - radius * 1.18, format(impact.appliedValue), radius * visual.label.sizeRatio, visual.label.color).setDepth(visual.depth + visual.label.depthOffset));
      label.setShadow(0, 0, "#4fffa0", 9, true, true).setAlpha(0);
      this.tweens.add({ targets: label, alpha: 1, duration: 70, ease: "Sine.Out" });
      this.tweens.add({ targets: label, y: label.y - radius * visual.label.riseRatio, delay: visual.label.holdMs, duration: visual.label.durationMs, alpha: 0, ease: "Cubic.Out", onComplete: () => this.releaseImpact(label) });
    }
  }
  private showImpactLabel(targetId: number, x: number, y: number, radius: number, value: string, zero: boolean): void {
    const visual = EFFECT_PHASER_VISUAL.impactFeedback; const slot = this.impactSlots.get(targetId) ?? 0; this.impactSlots.set(targetId, (slot + 1) % visual.label.maxSlots);
    const offset = (slot - (visual.label.maxSlots - 1) / 2) * visual.label.slotOffset; const startY = y - radius * 1.18 - slot * 8; const text = this.trackImpact(this.sphereLabel(x + offset, startY, value, radius * visual.label.sizeRatio, zero ? 0xffffff : visual.label.color).setDepth(visual.depth + visual.label.depthOffset)); text.setShadow(0, 0, zero ? "#8dffe2" : "#4fffa0", 9, true, true).setAlpha(0); const endY = startY - radius * visual.label.riseRatio; this.tweens.add({ targets: text, alpha: 1, duration: 80, ease: "Sine.Out" }); this.tweens.add({ targets: text, y: endY, delay: visual.label.holdMs, duration: visual.label.durationMs, alpha: 0, ease: "Cubic.Out", onComplete: () => this.releaseImpact(text) });
  }
  private trackImpact<T extends Phaser.GameObjects.GameObject>(object: T): T { this.impactObjects.add(object); return object; }
  private acquireImpactCircle(x: number, y: number, radius: number, color: number, alpha: number, depth: number): Phaser.GameObjects.Arc { const circle = this.impactParticlePool.pop() ?? this.add.circle(x, y, radius, color, alpha); circle.setActive(true).setVisible(true).setPosition(x, y).setRadius(radius).setFillStyle(color, alpha).setAlpha(alpha).setStrokeStyle(0, 0, 0).setScale(1).setDepth(depth); return this.trackImpact(circle); }
  private releaseImpact(object: Phaser.GameObjects.GameObject): void { this.tweens.killTweensOf(object); this.impactObjects.delete(object); if (object instanceof Phaser.GameObjects.Arc) { object.setVisible(false).setActive(false); this.impactParticlePool.push(object); return; } if (object.active) object.destroy(); }
  private clearImpactFeedback(): void { for (const object of this.impactObjects) { this.tweens.killTweensOf(object); if (object instanceof Phaser.GameObjects.Arc) object.destroy(); else if (object.active) object.destroy(); } this.impactObjects.clear(); this.impactParticlePool.forEach((object) => object.destroy()); this.impactParticlePool = []; this.impactSlots.clear(); }
  private triggerImpactHaptic(zero: boolean): void { const haptics = EFFECT_PHASER_VISUAL.impactFeedback.haptics; const vibrate = typeof navigator === "undefined" ? undefined : navigator.vibrate; if (!haptics.enabled || typeof vibrate !== "function") return; try { vibrate.call(navigator, zero ? haptics.zeroMs : haptics.normalMs); } catch { /* Haptics are optional and must never disrupt gameplay. */ } }
  private drawConnections(ringX: number, ringY: number, sourceX: number, sourceY: number, radius: number, model: RdnSceneModel, fadeInAfterImpulse: boolean): void {
    const currentTargets = new Set(model.flows.map((flow) => flow.targetId));
    // The yellow path is a topology preview, not a validity hint: it remains visible
    // even when the next operation will become blocked (for example a spent DIV2).
    // Draw it first so the active green flow always remains the visual priority.
    for (const preview of model.nextPreviews) if (!currentTargets.has(preview.slot.outerIndex)) {
      const key = `${model.level.id}:${model.state.impulses}:${preview.innerIndex}:${preview.slot.outerIndex}`;
      const firstAppearance = !this.revealedYellowPreviewKeys.has(key);
      this.revealedYellowPreviewKeys.add(key);
      this.drawTrail(ringX, ringY, sourceX, sourceY, radius, preview.slot.outerIndex, model.level.positions, EFFECT_PHASER_VISUAL.yellowFlows, true, fadeInAfterImpulse && firstAppearance ? EFFECT_PHASER_VISUAL.yellowFlows.initialAppearanceFadeInMs : 0);
    }
    for (const flow of model.flows) {
      if (flow.interactable) {
        const key = `${model.level.id}:${model.state.impulses}:${flow.sourceId}:${flow.targetId}`;
        const firstAppearance = !this.revealedActiveFlowKeys.has(key);
        this.revealedActiveFlowKeys.add(key);
        this.drawTrail(ringX, ringY, sourceX, sourceY, radius, flow.targetId, model.level.positions, EFFECT_PHASER_VISUAL.activeFlows, true, fadeInAfterImpulse && firstAppearance ? EFFECT_PHASER_VISUAL.activeFlows.initialAppearanceFadeInMs : 0);
      }
      else {
        this.drawTrail(ringX, ringY, sourceX, sourceY, radius, flow.targetId, model.level.positions, EFFECT_PHASER_VISUAL.blockedFlows, false);
        this.drawBlockedGearSegment(ringX, ringY, sourceX, sourceY, radius, flow.targetId, model.level.positions);
      }
    }
  }
  /** A blocked move remains readable: green up to the gear, red from there to the target. */
  private drawBlockedGearSegment(ringX: number, ringY: number, sourceX: number, sourceY: number, radius: number, outerIndex: number, total: number): void {
    const config = this.layout.trail;
    const point = this.outerSlotPoint(ringX, ringY, radius, outerIndex, total, this.layout.outerSlots.angleOffset, this.model ? this.visualSet(this.model) : 1);
    const angle = Math.atan2(point.y - sourceY, point.x - sourceX);
    const startX = sourceX + Math.cos(angle) * radius * config.startRadius;
    const startY = sourceY + Math.sin(angle) * radius * config.startRadius;
    // This is the edge of the rotating gear, immediately before the outgoing red conduit.
    const gearDiameter = this.layout.gear.diameter + getRdnThemeDecorationCalibration(this.layout.positions, this.model ? this.visualSet(this.model) : 1).gear.diameterOffset;
    const endX = sourceX + Math.cos(angle) * radius * gearDiameter * .34;
    const endY = sourceY + Math.sin(angle) * radius * gearDiameter * .34;
    const graphics = this.add.graphics().setDepth(2);
    const active = EFFECT_PHASER_VISUAL.activeFlows;
    const glow = this.add.graphics().setDepth(2);
    glow.lineStyle(radius * config.glowWidth * active.widthMultiplier, active.color, active.alpha * active.glowTraceAlphaMultiplier);
    glow.lineBetween(startX, startY, endX, endY);
    glow.setAlpha(active.glowInitialAlpha);
    this.trailEffects.push(glow);
    this.tweens.add({ targets: glow, alpha: active.glowPeakAlpha, duration: active.glowPulseDurationMs, ease: "Sine.InOut", yoyo: true, repeat: -1 });
    graphics.lineStyle(radius * config.middleWidth * active.widthMultiplier, active.color, active.alpha * .22);
    graphics.lineBetween(startX, startY, endX, endY);
    graphics.lineStyle(radius * config.coreWidth * active.widthMultiplier, active.coreTrailColor, active.alpha * .72);
    graphics.lineBetween(startX, startY, endX, endY);
  }
  /** A curved conduit from the impulse core that coils once around the target sphere. */
  private drawTrail(ringX: number, ringY: number, sourceX: number, sourceY: number, radius: number, outerIndex: number, total: number, flowVisual: typeof EFFECT_PHASER_VISUAL.activeFlows | typeof EFFECT_PHASER_VISUAL.yellowFlows | typeof EFFECT_PHASER_VISUAL.blockedFlows, animate = true, appearanceFadeInMs = 0): void {
    const { color, alpha, widthMultiplier } = flowVisual;
    const config = this.layout.trail; const point = this.outerSlotPoint(ringX, ringY, radius, outerIndex, total, this.layout.outerSlots.angleOffset, this.model ? this.visualSet(this.model) : 1); const angle = Math.atan2(point.y - sourceY, point.x - sourceX); const unitX = Math.cos(angle); const unitY = Math.sin(angle);
    const startX = sourceX + unitX * radius * config.startRadius; const startY = sourceY + unitY * radius * config.startRadius; const sphereRadius = radius * config.sphereRadius; const endX = point.x - unitX * sphereRadius; const endY = point.y - unitY * sphereRadius;
    const trace = (width: number, opacity: number): Phaser.GameObjects.Graphics => { const graphics = this.add.graphics().setDepth(1); graphics.lineStyle(width, color, opacity); graphics.lineBetween(startX, startY, endX, endY); graphics.strokeCircle(point.x, point.y, sphereRadius); return graphics; };
    const pulseGlowAlpha = animate && "glowInitialAlpha" in flowVisual ? flowVisual.glowInitialAlpha : .58;
    const pulseGlow = trace(radius * config.glowWidth * widthMultiplier, animate && "glowTraceAlphaMultiplier" in flowVisual ? alpha * flowVisual.glowTraceAlphaMultiplier : alpha * .28).setAlpha(appearanceFadeInMs > 0 ? 0 : pulseGlowAlpha);
    const middle = trace(radius * config.middleWidth * widthMultiplier, animate ? alpha * .22 : alpha * .42).setAlpha(appearanceFadeInMs > 0 ? 0 : 1);
    const core = trace(radius * config.coreWidth * widthMultiplier, animate ? alpha * .72 : alpha * .78).setAlpha(appearanceFadeInMs > 0 ? 0 : 1);
    const startPulse = () => { if (animate && "glowPulseDurationMs" in flowVisual) { this.trailEffects.push(pulseGlow); this.tweens.add({ targets: pulseGlow, alpha: flowVisual.glowPeakAlpha, duration: flowVisual.glowPulseDurationMs, ease: "Sine.InOut", yoyo: true, repeat: -1 }); } };
    if (appearanceFadeInMs > 0) { this.tweens.add({ targets: [middle, core], alpha: 1, duration: appearanceFadeInMs, ease: "Sine.InOut" }); this.tweens.add({ targets: pulseGlow, alpha: pulseGlowAlpha, duration: appearanceFadeInMs, ease: "Sine.InOut", onComplete: startPulse }); }
    else startPulse();
    if (animate && "particleCount" in flowVisual) for (let index = 0; index < flowVisual.particleCount; index += 1) this.animateTrailFlow(startX, startY, endX, endY, point.x, point.y, sphereRadius, angle, flowVisual, index * flowVisual.particleStaggerMs);
  }
  private animateTrailFlow(startX: number, startY: number, endX: number, endY: number, sphereX: number, sphereY: number, sphereRadius: number, startAngle: number, flowVisual: typeof EFFECT_PHASER_VISUAL.activeFlows | typeof EFFECT_PHASER_VISUAL.yellowFlows, delay: number): void {
    const flow = { progress: 0 }; this.trailFlows.push(flow);
    const halo = this.add.circle(startX, startY, flowVisual.haloRadius, flowVisual.color, flowVisual.alpha * flowVisual.haloAlphaMultiplier).setDepth(3);
    const particle = this.add.circle(startX, startY, flowVisual.particleRadius, flowVisual.coreColor, flowVisual.alpha).setStrokeStyle(flowVisual.particleStrokeWidth, flowVisual.color, 1).setDepth(4);
    this.tweens.add({ targets: flow, progress: 1, delay, duration: flowVisual.durationMs, repeat: -1, repeatDelay: flowVisual.repeatDelayMs, ease: "Sine.InOut", onUpdate: () => {
      const t = flow.progress; let x: number; let y: number;
      if (t < flowVisual.directPathRatio) { const p = t / flowVisual.directPathRatio; x = startX + (endX - startX) * p; y = startY + (endY - startY) * p; }
      else { const p = (t - flowVisual.directPathRatio) / (1 - flowVisual.directPathRatio); const a = startAngle + Math.PI + p * Math.PI * 2; x = sphereX + Math.cos(a) * sphereRadius; y = sphereY + Math.sin(a) * sphereRadius; }
      const intensity = flowVisual.intensityBase + Math.sin(t * Math.PI) * flowVisual.intensityRange;
      halo.setPosition(x, y).setScale(flowVisual.haloMinScale + intensity * flowVisual.haloScaleRange).setAlpha(intensity * flowVisual.alpha * flowVisual.haloFadeAlphaMultiplier);
      particle.setPosition(x, y).setScale(flowVisual.particleMinScale + intensity * flowVisual.particleScaleRange).setAlpha(intensity * flowVisual.alpha);
    } });
  }
  /** Fixed visual identity: Adventure = set 1, Time Attack = set 2, Free = set 3. */
  private visualSet(model: RdnSceneModel): 1 | 2 | 3 { return model.visualSet; }
  private infoPanelTexture(model: RdnSceneModel | undefined = this.model): string { return `rdn-info-panel-set${model ? this.visualSet(model) : 1}`; }
  private addBackground(x: number, y: number, width: number, height: number, key: string): void { const background = this.add.image(x, y, key); const scale = RDN_PHASER_VISUAL_CONFIG.backgroundScalePercent / 100; background.setDisplaySize(width * scale, height * scale).setDepth(-4); }
  private addDecor(x: number, y: number, diameter: number, key: string, angle: number, widthScale = 1, heightScale = 1): void { const ring = this.add.image(x, y, key); const baseScale = diameter / Math.max(ring.width, ring.height); ring.setScale(baseScale * widthScale, baseScale * heightScale).setAngle(angle); }
  private addGear(diameter: number, key: string): Phaser.GameObjects.Image { const gear = this.add.image(0, 0, key); return gear.setScale(diameter / Math.max(gear.width, gear.height)); }
  private gearSpecialIcon(operator: PuzzleOperator | null): { texture: string; frame: string } | undefined { return operator === "zero" ? { texture: "rdn-effect-actions", frame: "reset-zero" } : operator === "divide2" ? { texture: "rdn-effect-actions", frame: "divide-2" } : operator === "divide3" ? { texture: "rdn-effect-actions", frame: "divide-3" } : operator === "invert" ? { texture: "rdn-effects", frame: "effect-inverter" } : operator === "skip" ? { texture: "rdn-effect-actions", frame: "skip-flow" } : undefined; }
  /** The preview cluster follows its gem while the wheel turns, with all labels kept upright. */
  private addQueuePreview(gearX: number, gearY: number, current: { x: number; y: number }, mainRadius: number, operator: PuzzleOperator, index: number, visualSet: number, elementalAffinity: ElementalAffinity | null, offset: RdnQueuePreviewOffset, previewIndex: number): void {
    const distanceFromCenter = Math.hypot(current.x, current.y);
    const radialX = current.x / distanceFromCenter;
    const radialY = current.y / distanceFromCenter;
    const localX = current.x - radialX * mainRadius * offset.inwardDistance - radialY * mainRadius * offset.tangentialDistance;
    const localY = current.y - radialY * mainRadius * offset.inwardDistance + radialX * mainRadius * offset.tangentialDistance;
    const baseRadius = mainRadius * offset.sizeScale;
    const radius = baseRadius + RDN_QUEUE_PREVIEW_VISUAL.diameterIncreasePx / 2.18;
    const icon = this.gearSpecialIcon(operator);
    const sphere = icon
      ? this.add.image(gearX + localX, gearY + localY, icon.texture, icon.frame).setDisplaySize(radius * 2.18, radius * 2.18)
      : this.gem(gearX + localX, gearY + localY, radius, index, visualSet, false, false, elementalAffinity);
    sphere.setDepth(previewIndex === 0 ? 3.2 : 3.1).setTint(RDN_QUEUE_PREVIEW_VISUAL.iconTint).setAlpha(previewIndex === 0 ? RDN_QUEUE_PREVIEW_VISUAL.firstAlpha : RDN_QUEUE_PREVIEW_VISUAL.secondAlpha);
    const fontSize = Math.max(12, baseRadius * 2.18 * .8) + RDN_QUEUE_PREVIEW_VISUAL.fontSizeIncreasePx;
    const text = icon ? undefined : this.sphereLabel(gearX + localX, gearY + localY, formatOperator(operator), radius, 0xffffff, fontSize, .9).setDepth(previewIndex === 0 ? 3.4 : 3.3).setAlpha(previewIndex === 0 ? RDN_QUEUE_PREVIEW_VISUAL.firstLabelAlpha : RDN_QUEUE_PREVIEW_VISUAL.secondLabelAlpha);
    this.queuePreviewSlots.push({ sphere, text, localX, localY });
    this.queueAnimationSlots.push({ index, stage: previewIndex === 0 ? 1 : 2, sphere, text, localX, localY, radius, fontSize, reservedWidthRatio: .9, elementalAffinity, visualSet });
  }
  /** One short cascade per advanced queue: smallest preview, first preview, active gem. */
  private playQueueTransitions(): void {
    if (!this.pendingQueueTransitions.size) return;
    const transitions = new Map(this.pendingQueueTransitions);
    this.pendingQueueTransitions.clear();
    if (globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;

    const visual = RDN_QUEUE_PREVIEW_VISUAL;
    const duration = visual.fadeOutMs + visual.fadeInMs;
    for (const slot of this.queueAnimationSlots) {
      const oldValue = transitions.get(slot.index)?.[slot.stage];
      if (oldValue === undefined) continue;

      const x = slot.sphere.x;
      const y = slot.sphere.y;
      const oldIcon = this.gearSpecialIcon(oldValue);
      const oldSphere = oldIcon
        ? this.add.image(x, y, oldIcon.texture, oldIcon.frame).setDisplaySize(slot.radius * 2.18, slot.radius * 2.18)
        : this.gem(x, y, slot.radius, slot.index, slot.visualSet, false, false, this.model ? this.gearOperatorElement(this.model.level, this.model.state, slot.index, slot.stage - 1) : slot.elementalAffinity);
      const sphereAlpha = slot.sphere.alpha;
      const labelAlpha = slot.text?.alpha ?? 0;
      oldSphere.setDepth(slot.sphere.depth + .15).setAlpha(sphereAlpha);
      if (slot.stage !== 0) oldSphere.setTint(visual.iconTint);
      const oldText = oldIcon ? undefined : this.sphereLabel(x, y, formatOperator(oldValue), slot.radius, 0xffffff, slot.fontSize, slot.reservedWidthRatio).setDepth((slot.text?.depth ?? slot.sphere.depth) + .15).setAlpha(labelAlpha);
      const ghost = { sphere: oldSphere, text: oldText, localX: slot.localX, localY: slot.localY };
      this.queueTransitionGhosts.push(ghost);

      const oldSphereScaleX = oldSphere.scaleX;
      const oldSphereScaleY = oldSphere.scaleY;
      const oldTextScaleX = oldText?.scaleX ?? 1;
      const oldTextScaleY = oldText?.scaleY ?? 1;
      const newSphereScaleX = slot.sphere.scaleX;
      const newSphereScaleY = slot.sphere.scaleY;
      const newTextScaleX = slot.text?.scaleX ?? 1;
      const newTextScaleY = slot.text?.scaleY ?? 1;
      slot.sphere.setAlpha(0).setScale(newSphereScaleX * visual.popInScale, newSphereScaleY * visual.popInScale);
      slot.text?.setAlpha(0).setScale(newTextScaleX * visual.popInScale, newTextScaleY * visual.popInScale);

      const progress = { elapsed: 0 };
      const tween = this.tweens.add({ targets: progress, elapsed: duration, duration, delay: (2 - slot.stage) * visual.stageDelayMs, ease: "Linear", onUpdate: () => {
        const out = Math.min(1, progress.elapsed / visual.fadeOutMs);
        const popOut = 1 + (visual.popOutScale - 1) * out;
        oldSphere.setAlpha(sphereAlpha * (1 - out)).setScale(oldSphereScaleX * popOut, oldSphereScaleY * popOut);
        oldText?.setAlpha(labelAlpha * (1 - out)).setScale(oldTextScaleX * popOut, oldTextScaleY * popOut);
        const incoming = Math.max(0, Math.min(1, (progress.elapsed - visual.fadeOutMs) / visual.fadeInMs));
        const popIn = visual.popInScale + (1 - visual.popInScale) * incoming;
        slot.sphere.setAlpha(sphereAlpha * incoming).setScale(newSphereScaleX * popIn, newSphereScaleY * popIn);
        slot.text?.setAlpha(labelAlpha * incoming).setScale(newTextScaleX * popIn, newTextScaleY * popIn);
      }, onComplete: () => {
        oldSphere.destroy();
        oldText?.destroy();
        const ghostIndex = this.queueTransitionGhosts.indexOf(ghost);
        if (ghostIndex >= 0) this.queueTransitionGhosts.splice(ghostIndex, 1);
        slot.sphere.setAlpha(sphereAlpha).setScale(newSphereScaleX, newSphereScaleY);
        slot.text?.setAlpha(labelAlpha).setScale(newTextScaleX, newTextScaleY);
      } });
      this.queueTransitionTweens.push(tween);
    }
  }
  private outerSlotPoint(cx: number, cy: number, boardRadius: number, index: number, total: number, angleOffset: number, visualSet: number): { x: number; y: number } { return this.calibratedSlotPoint(cx, cy, boardRadius, this.layout.outerSlots.radius, index, total, angleOffset, visualSet, "outerSlots"); }
  private innerSlotPoint(cx: number, cy: number, gearRadius: number, index: number, total: number, angleOffset: number, visualSet: number): { x: number; y: number } { return this.calibratedSlotPoint(cx, cy, gearRadius, this.layout.innerSlots.radius, index, total, angleOffset, visualSet, "innerSlots"); }
  private calibratedSlotPoint(cx: number, cy: number, parentRadius: number, baseRadius: number, index: number, total: number, angleOffset: number, visualSet: number, group: "outerSlots" | "innerSlots"): { x: number; y: number } { const offset = getRdnGemSlotOffset(this.layout.positions, visualSet, group, index); return this.point(cx, cy, parentRadius * (baseRadius + offset.radialOffset), index, total, angleOffset + offset.angularOffset); }
  private point(cx: number, cy: number, radius: number, index: number, total: number, angleOffset = 0): { x: number; y: number } { const a = -Math.PI / 2 + angleOffset * Math.PI / 180 + index * Math.PI * 2 / total; return { x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius }; }
  private gearOperatorElement(level: LevelDefinition, state: PuzzleState, index: number, offset = 0): ElementalAffinity | null {
    if (level.variant === "loader") return level.queueElements?.[index]?.[state.queueCursors[index] + offset] ?? null;
    const queueElements = level.circularQueueElements?.[index];
    if (queueElements?.length) return queueElements[((state.queueCursors[index] + offset) % queueElements.length + queueElements.length) % queueElements.length] ?? null;
    return level.innerElements?.[index] ?? null;
  }
  private gem(x: number, y: number, radius: number, _index: number, visualSet: number, off: boolean, special = false, elementalAffinity: ElementalAffinity | null = null): Phaser.GameObjects.Image { const theme = GEM_THEME_CONFIG[visualSet as 1 | 2 | 3]; const frame = special ? "gem-sphere-purple" : elementalAffinity === "fire" ? "gem-sphere-red" : elementalAffinity === "ice" ? "gem-sphere-blue" : theme.frame; const gem = this.add.image(x, y, "rdn-gems", frame).setDisplaySize(radius * 2.18, radius * 2.18); return off ? gem.setTint(0x858585).setAlpha(.78) : gem.setTint(elementalAffinity ? 0xffffff : theme.tint); }
  private sphere(x: number, y: number, radius: number, value: number, off: boolean, index: number, visualSet: number, fontSize: number, reservedWidthRatio: number): { gem: Phaser.GameObjects.Image; text: Phaser.GameObjects.Text } { const gem = this.gem(x, y, radius, index, visualSet, off).setDepth(6); const text = this.sphereLabel(x, y, off ? "0" : format(value), radius, off ? 0xe6e6e6 : 0xffffff, fontSize, reservedWidthRatio).setDepth(7); return { gem, text }; }
  /** Every gem reserves -99, so signed one- and two-digit values share a stable visual scale. */
  private sphereLabel(x: number, y: number, value: string, radius: number, color: number, fontSize = Math.round(radius * 2.18 * .8), reservedWidthRatio = .8): Phaser.GameObjects.Text { const diameter = radius * 2.18; const text = this.label(x, y, "-99", Math.round(fontSize), color, true); const reservedWidth = text.width; text.setText(value); const scale = Math.min(1, diameter * reservedWidthRatio / reservedWidth); text.setScale(scale); return text; }
  private operationFloat(x: number, y: number, radius: number, operator: PuzzleOperator | null, elapsedMs = 0): void { if (operator === null) return; const verticalOffset = 10; const startY = y - radius * .9 - verticalOffset; const endY = y - radius * 2.45 - verticalOffset; const progress = Math.max(0, Math.min(1, elapsedMs / RDN_MOTION.operationFloatMs)); const text = this.sphereLabel(x, startY + (endY - startY) * progress, formatOperator(operator), radius * 1.15, operator === "divide2" || operator === "divide3" ? 0xdca8ff : 0xc5ffe0).setDepth(14); const scaleX = text.scaleX; const scaleY = text.scaleY; const initialScale = .78 + .22 * progress; text.setScale(scaleX * initialScale, scaleY * initialScale).setAlpha(1 - progress); this.tweens.add({ targets: text, y: endY, alpha: 0, scaleX, scaleY, duration: Math.max(1, RDN_MOTION.operationFloatMs - elapsedMs), ease: "Cubic.Out", onComplete: () => text.destroy() }); }
  private zeroBurst(x: number, y: number, radius: number): void { const flash = this.add.circle(x, y, radius, 0xd9fff3, 1).setDepth(10); const shockwave = this.add.circle(x, y, radius * .7, 0x64f4c8, 0).setStrokeStyle(Math.max(2, radius * .16), 0xb8ffe9, .95).setDepth(10); this.tweens.add({ targets: flash, scale: 5.2, alpha: 0, duration: RDN_MOTION.zeroImpactMs, ease: "Cubic.Out", onComplete: () => flash.destroy() }); this.tweens.add({ targets: shockwave, scale: 4.5, alpha: .86, duration: 120, ease: "Quad.Out", yoyo: true, hold: 70, onComplete: () => shockwave.destroy() }); for (let index = 0; index < RDN_MOTION.maxZeroParticles; index += 1) { const angle = index * Math.PI * 2 / RDN_MOTION.maxZeroParticles + Math.PI / RDN_MOTION.maxZeroParticles; const distance = radius * (2.1 + (index % 5) * .3); const spark = this.add.circle(x, y, Math.max(2, radius * (.1 + (index % 3) * .035)), 0x8dffe2, .98).setDepth(11); this.tweens.add({ targets: spark, x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance, scale: .08, alpha: 0, duration: RDN_MOTION.zeroImpactMs, delay: index * 11, ease: "Cubic.Out", onComplete: () => spark.destroy() }); } }
  private resultBadge(x: number, y: number, value: string, trend: AlignmentPreview["trend"]): void { const background = trend === "zero" ? 0x287a47 : trend === "closer" ? 0x176b79 : trend === "farther" ? 0x882f3b : 0x82652a; const icon = trend === "zero" ? "✓" : trend === "closer" ? "↓" : trend === "farther" ? "↑" : "•"; this.add.rectangle(x, y, 43, 18, background, .94).setStrokeStyle(1, 0xe1bd63).setDepth(8); this.label(x, y, `${value}${icon}`, 10, 0xffffff).setDepth(9); }
  private queueBadge(x: number, y: number, remaining: number, exhausted: boolean): Phaser.GameObjects.Container { const color = exhausted ? 0x5d5d5d : 0x241b12; const border = exhausted ? 0x9a9a9a : 0xb18b48; const background = this.add.circle(0, 0, 11, color).setStrokeStyle(1, border); const text = this.label(0, 0, String(remaining), 11, exhausted ? 0xd8d8d8 : 0xffffff); return this.add.container(x, y, [background, text]).setDepth(6); }
  private createCountdownHud(x: number, model: RdnSceneModel, verticalOffset = 0): void {
    this.countdownCaption = this.label(x, 46 + verticalOffset, "TEMPO", 10, 0xf3d27c);
    this.countdownValue = this.label(x, 73 + verticalOffset, this.formatTime(model.timeRemaining ?? 0), 22, 0xf3d27c);
    this.countdownArc = this.add.graphics().setDepth(-2).disableInteractive();
    this.updateCountdownHud(model);
  }
  private updateCountdownHud(model: RdnSceneModel): void {
    if (!this.countdownArc || !this.countdownValue || !this.countdownCaption) { if (this.sys.isActive()) this.requestRender(); return; }
    if (model.timeRemaining === null || model.timeRemainingMs === null || model.timeRemainingMs === undefined || !model.timeTotalSeconds) { this.countdownArc.clear(); this.countdownCaption.setVisible(false); this.countdownValue.setVisible(false); return; }
    const ratio = Math.max(0, Math.min(1, model.timeRemainingMs / (model.timeTotalSeconds * 1000)));
    const color = ratio > .5 ? 0x63e586 : ratio > .25 ? 0xf3ce55 : 0xef6b69;
    this.countdownValue.setText(this.formatTime(model.timeRemaining)).setColor(`#${color.toString(16).padStart(6, "0")}`);
    const { width, height } = this.scale; const outerRadius = Math.min(width * RDN_PHASER_VISUAL_CONFIG.boardWidthRadiusRatio, height * RDN_PHASER_VISUAL_CONFIG.boardHeightRadiusRatio); const layout = this.layout; const themeDecoration = getRdnThemeDecorationCalibration(layout.positions, this.visualSet(model));
    this.drawCountdownArc(width / 2 + outerRadius * (layout.ring.offsetX + themeDecoration.ring.offsetX), height * .49 + outerRadius * (layout.ring.offsetY + themeDecoration.ring.offsetY), outerRadius * (layout.ring.diameter + themeDecoration.ring.diameterOffset) / 2, ratio, color);
  }
  private drawCountdownArc(cx: number, cy: number, radius: number, ratio: number, color: number): void {
    const graphics = this.countdownArc; if (!graphics) return;
    graphics.clear();
    // Decorative only: it stays behind the ring and never participates in pointer input.
    const start = -Math.PI / 2;
    const end = start + Math.PI * 2 * ratio;
    const arcRadius = radius * .985;
    for (const [width, alpha] of [[.145, .12], [.095, .29], [.048, .72]] as const) {
      graphics.lineStyle(Math.max(4, radius * width), color, alpha);
      graphics.beginPath();
      graphics.arc(cx, cy, arcRadius, start, end, false);
      graphics.strokePath();
    }
  }
  private formatTime(seconds: number): string { return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`; }
  private playgroundOverlay(width: number, height: number, playground: NonNullable<RdnSceneModel["playground"]>): void {
    const x = width * .5; const y = height - 62; const panelWidth = Math.min(width - 20, 360);
    this.add.rectangle(x, y, panelWidth, 112, 0x101c18, .9).setStrokeStyle(1, 0x6edfff).setDepth(30);
    this.label(x, y - 43, "EFFECT PLAYGROUND", 11, 0x9cf5ff).setDepth(31);
    this.label(x, y - 22, `TIPO PRINCIPALE · ${playground.group} (${playground.groupIndex + 1}/${playground.groupTotal})`, 10, 0xf8dc8b).setDepth(31);
    this.button(x - 145, y - 22, "‹", () => this.actions.previousPlaygroundGroup?.(), 32);
    this.button(x + 145, y - 22, "›", () => this.actions.nextPlaygroundGroup?.(), 32);
    this.label(x, y + 5, `COMBINAZIONE · ${playground.scenario} (${playground.index + 1}/${playground.total})`, 10, 0x9cf5ff).setDepth(31);
    this.button(x - 145, y + 5, "‹", () => this.actions.previousPlaygroundScenario?.(), 32);
    this.button(x + 145, y + 5, "›", () => this.actions.nextPlaygroundScenario?.(), 32);
    this.label(x, y + 29, playground.lines.slice(0, 2).join("  |  "), 9, 0xe6dfc3).setDepth(31);
  }
  /** Development-only visual key for the declarative effect scenarios. */
  private playgroundInfoDialog(cx: number, cy: number): void {
    const depth = 20;
    this.add.rectangle(cx, cy, 354, 430, 0x101c18, .98).setStrokeStyle(2, 0x6edfff).setDepth(depth).setInteractive();
    this.label(cx, cy - 180, "LEGENDA EFFETTI", 18, 0x9cf5ff).setDepth(depth + 1);
    const rows: ReadonlyArray<readonly [string, string, number, string]> = [
      ["SHIELD", "assorbe gli impatti fino alla forza indicata", 0x72dfff, "effect-shield"],
      ["WALL", "blocca il flusso; il numero mostra la resistenza", 0xbca477, "effect-wall"],
      ["MIRROR", "inverte il contributo ricevuto dalla gemma", 0xdba0ff, "effect-mirror-sign"],
      ["ECHO", "propaga lo stesso valore al bersaglio", 0x7edbff, "effect-echo-link"],
      ["AMPLIFY x2", "propaga il valore moltiplicato", 0xffcd62, "effect-double-link"],
      ["INVERT", "propaga il valore con segno invertito", 0xc890ff, "effect-mirror-link"],
      ["BOMB", "a zero colpisce le gemme adiacenti", 0xff9378, "effect-area-bomb"],
    ];
    rows.forEach(([name, description, color, icon], index) => {
      const y = cy - 135 + index * 42;
      this.effectLegendIcon(cx - 142, y, icon, color, depth + 1);
      this.label(cx - 124, y, name, 14, color).setOrigin(0, .5).setDepth(depth + 1);
      this.add.text(cx - 8, y, description, { fontFamily: "Arial, Helvetica, sans-serif", fontSize: "12px", fontStyle: "bold", color: "#e6dfc3", stroke: "#111814", strokeThickness: 2, wordWrap: { width: 168, useAdvancedWrap: true } }).setOrigin(0, .5).setDepth(depth + 1);
    });
    this.label(cx, cy + 153, "Le particelle sugli archi mostrano la propagazione del flow.", 10, 0xe6dfc3).setDepth(depth + 1);
    this.button(cx, cy + 186, "x", () => this.actions.closeInfo(), depth + 2);
  }
  /** Compact HUD for the first active target: it mirrors the gem info dialog and never decides rules. */
  private targetEffectsHud(width: number, model: RdnSceneModel, effects: readonly ResolvedEffect[]): void {
    const preview = model.previews.find((item) => item.active) ?? model.previews[0];
    if (!preview) return;
    const targetIndex = preview.slot.outerIndex;
    const gemEffects = effects.filter((effect) => this.isEffectActive(effect, model.state.outerValues, model.state.effectRuntime) && effect.config.scope !== EffectScope.LINK && (effect.target.type === EffectScope.GEM ? effect.target.gem.index === targetIndex : effect.target.type === EffectScope.AREA ? effect.target.sourceGem.index === targetIndex : false));
    const activeLinkIds = new Set(model.effectPreviewEvents.filter((event) => event.type === "FLOW_PROPAGATED" && event.linkId).map((event) => event.linkId!));
    const linkEffects = effects.filter((effect) => effect.config.scope === EffectScope.LINK && activeLinkIds.has(effect.id) && this.isEffectActive(effect, model.state.outerValues, model.state.effectRuntime));
    const categoryCount = Number(gemEffects.length > 0) + Number(linkEffects.length > 0);
    const x = width - 100; const y = 144; const cardWidth = 184; const cardHeight = 64 + categoryCount * 37;
    this.add.image(x, y, this.infoPanelTexture(model)).setDisplaySize(cardWidth, cardHeight).setDepth(16);
    this.label(x, y - cardHeight / 2 + 13, `${this.t("scene.BERSAGLIO", "BERSAGLIO")} ${targetIndex + 1}`, 10, 0xf8dc8b).setDepth(17);
    const previewY = y - cardHeight / 2 + 31;
    const previewColor = preview.trend === "zero" ? 0x287a47 : preview.trend === "closer" ? 0x176b79 : preview.trend === "farther" ? 0x882f3b : 0x82652a;
    const previewIcon = preview.trend === "zero" ? "✓" : preview.trend === "closer" ? "↓" : preview.trend === "farther" ? "↑" : "•";
    // Overlay the raw-operation label below with the complete, effect-aware result.
    this.add.rectangle(x, previewY, cardWidth - 40, 24, 0x101c18, 1).setDepth(18);
    this.label(x - 35, previewY, `${format(preview.outerValue)}  →`, 14, 0xe6dfc3).setDepth(19);
    this.add.rectangle(x + 36, previewY, 43, 18, previewColor, .94).setStrokeStyle(1, 0xe1bd63).setDepth(19);
    this.label(x + 36, previewY, `${format(preview.result)}${previewIcon}`, 10, 0xffffff).setDepth(20);
    this.label(x, y - cardHeight / 2 + 31, `${format(preview.outerValue)}  →  ${format(preview.result)}`, 14, preview.result === 0 ? 0x9df3a8 : 0xffffff).setDepth(17);
    if (!categoryCount) { this.label(x, y + 14, "Nessun effetto attivo", 10, 0xe6dfc3).setDepth(17); return; }
    let categoryY = previewY + 30;
    const drawCategory = (label: string, categoryEffects: readonly ResolvedEffect[], actionFor: (effect: ResolvedEffect) => () => void): void => {
      if (!categoryEffects.length) return;
      this.label(x - 76, categoryY, label, 9, 0xf8dc8b).setOrigin(0, .5).setDepth(17);
      const shown = categoryEffects.slice(0, 4); const spacing = 31;
      shown.forEach((effect, index) => this.targetEffectHudIcon(x - 8 + index * spacing, categoryY, effect, actionFor(effect), true));
      if (categoryEffects.length > shown.length) this.label(x + 67, categoryY, `+${categoryEffects.length - shown.length}`, 9, 0xe6dfc3).setDepth(18);
      categoryY += 37;
    };
    drawCategory("GEMMA", gemEffects, () => () => this.actions.gemInfo(targetIndex));
    drawCategory("LINK", linkEffects, (effect) => () => this.actions.linkInfo(effect.id));
  }
  private targetEffectHudIcon(x: number, y: number, effect: ResolvedEffect, action: () => void, active = false): void { const color = this.effectColor(effect); const background = this.add.circle(x, y, 13, 0x151917, .96).setStrokeStyle(1, color, 1).setDepth(17).setInteractive({ useHandCursor: true }); const icon = this.effectIconOrFallback(x, y, this.effectIconTexture(effect), this.effectIconFrame(effect), color, 21, 18); background.on("pointerdown", action); icon.setInteractive({ useHandCursor: true }).on("pointerdown", action); if (active) this.tweens.add({ targets: [background, icon], scale: EFFECT_PHASER_VISUAL.hudActiveEffectPulseScale, duration: EFFECT_PHASER_VISUAL.hudActiveEffectPulseDurationMs, ease: "Sine.InOut", yoyo: true, repeat: -1 }); }
  private gemInfoDialog(cx: number, cy: number, model: RdnSceneModel, index: number): void {
    const depth = 20; const effects = this.effectsForGem(model, index);
    if (this.infoScrollForGem !== index) { this.infoScrollForGem = index; this.infoScrollOffset = 0; }
    const height = Math.min(Math.max(300, this.scale.height - 36), 610);
    const contentTop = cy - height / 2 + 112; const contentBottom = cy + height / 2 - 62; const viewportHeight = contentBottom - contentTop;
    this.add.image(cx, cy, this.infoPanelTexture(model)).setDisplaySize(342, height).setDepth(depth).setInteractive();
    const headerY = cy - height / 2 + 57; const off = model.state.targetVisualStates[index] === "OFF";
    const headerSphere = this.sphere(cx - 112, headerY, 27, model.state.outerValues[index], off, index, this.visualSet(model), 44, .8);
    headerSphere.gem.setDepth(depth + 2); headerSphere.text.setDepth(depth + 3);
    this.label(cx - 46, headerY - 13, `${this.t("scene.GEMMA", "GEMMA")} ${index + 1}`, 18, 0x9cf5ff).setOrigin(0, .5).setDepth(depth + 2);
    this.label(cx - 46, headerY + 15, off ? "RISOLTA" : "ATTIVA", 12, off ? 0x9df3a8 : 0xffdf70).setOrigin(0, .5).setDepth(depth + 2);
    const maskShape = this.make.graphics({ x: 0, y: 0 }); maskShape.fillStyle(0xffffff); maskShape.fillRect(cx - 154, contentTop, 308, viewportHeight);
    const content = this.add.container(0, 0).setDepth(depth + 1).setMask(maskShape.createGeometryMask());
    if (this.game.renderer.type === Phaser.WEBGL) content.enableFilters();
    content.filters?.external.addMask(maskShape);
    content.once(Phaser.GameObjects.Events.DESTROY, () => maskShape.destroy());
    let nextY = contentTop + 12;
    if (!effects.length) content.add(this.label(cx, nextY + 16, "Nessun effetto attivo", 13, 0xe6dfc3).setDepth(depth + 1));
    effects.forEach((effect) => {
      const color = this.effectColor(effect);
      const iconBackground = this.add.circle(cx - 119, nextY + 25, 25, 0x101c18, .95).setStrokeStyle(2, color, .95);
      const icon = this.effectIconOrFallback(cx - 119, nextY + 25, this.effectIconTexture(effect), this.effectIconFrame(effect), color, 41);
      const title = this.wrappedLabel(cx - 80, nextY + 5, this.effectLabel(effect, model), 194, 15, color, depth + 1);
      const [nature, behavior, solution] = this.effectDetails(effect, model);
      const detailsY = Math.max(nextY + 58, title.y + title.height + 10);
      const details = this.wrappedLabel(cx - 80, detailsY, `${nature}\n${behavior}\n${solution}`, 194, 13, 0xe6dfc3, depth + 1);
      content.add([iconBackground, icon, title, details]);
      nextY = Math.max(nextY + 58, detailsY + details.height) + 24;
    });
    const contentHeight = Math.max(44, nextY - contentTop);
    this.infoScrollMax = Math.max(0, contentHeight - viewportHeight);
    this.infoScrollOffset = Math.min(this.infoScrollOffset, this.infoScrollMax);
    content.setY(-this.infoScrollOffset);
    if (this.infoScrollMax > 0) { const railY = (contentTop + contentBottom) / 2; this.add.rectangle(cx + 157, railY, 4, viewportHeight, 0x5b695f, .45).setDepth(depth + 2); const thumbHeight = Math.max(24, viewportHeight * viewportHeight / contentHeight); const thumbY = contentTop + thumbHeight / 2 + (viewportHeight - thumbHeight) * (this.infoScrollOffset / this.infoScrollMax); this.add.rectangle(cx + 157, thumbY, 7, thumbHeight, 0x9df3a8, .9).setDepth(depth + 3); }
    this.button(cx + 145, cy - height / 2 + 28, "x", () => this.actions.closeInfo(), depth + 3);
  }
  /** Gear slots carry operators, so their information must never be confused with ring targets. */
  private gearGemInfoDialog(cx: number, cy: number, model: RdnSceneModel, index: number): void {
    const depth = 20;
    const queue = model.queueStates[index];
    const queued = queue ? queue.current : model.level.variant === "persistent" ? model.level.innerValues[index] : null;
    const consumed = typeof queued === "string" && queue?.refillRule !== "circular" && model.state.consumedSpecialOperatorIndexes.includes(index);
    const operator = consumed ? null : queued;
    const special = typeof operator === "string";
    const elementalAffinity = this.gearOperatorElement(model.level, model.state, index);
    const presentation = this.gearOperatorPresentation(operator, elementalAffinity, queue?.refillRule === "circular");
    const specialIcon = this.gearSpecialIcon(operator);
    this.add.image(cx, cy, this.infoPanelTexture(model)).setDisplaySize(342, 330).setDepth(depth).setInteractive();
    this.label(cx, cy - 126, "OPERATORE INGRANAGGIO", 16, 0x9cf5ff).setDepth(depth + 2);
    if (specialIcon) this.add.image(cx - 112, cy - 76, specialIcon.texture, specialIcon.frame).setDisplaySize(54, 54).setTint(presentation.color).setDepth(depth + 2);
    else {
      const gem = this.gem(cx - 112, cy - 76, 27, index, this.visualSet(model), operator === null, special, elementalAffinity).setDepth(depth + 2);
      this.sphereLabel(cx - 112, cy - 76, formatOperator(operator), 27, special ? 0xffffff : 0xe6dfc3, 31, .76).setDepth(depth + 3);
      gem.setDepth(depth + 2);
    }
    this.label(cx - 72, cy - 88, presentation.title, 17, presentation.color).setOrigin(0, .5).setDepth(depth + 2);
    this.label(cx - 72, cy - 62, operator === null ? "ESAURITO" : special ? "OPERATORE SPECIALE" : elementalAffinity ? `${this.t("scene.OPERATORE ELEMENTALE", "OPERATORE ELEMENTALE")} · ${this.t(`scene.${elementalAffinity}`, elementalAffinity.toUpperCase())}` : "OPERATORE NUMERICO", 11, operator === null ? 0xd8d8d8 : special ? 0xdca8ff : presentation.color).setOrigin(0, .5).setDepth(depth + 2);
    this.wrappedLabel(cx - 130, cy - 25, presentation.description, 260, 14, 0xe6dfc3, depth + 2);
    if (queue?.refillRule === "circular") {
      this.label(cx - 130, cy + 68, "PROSSIMI VALORI", 12, 0x9cf5ff).setOrigin(0, .5).setDepth(depth + 2);
      queue.preview.slice(0, 2).forEach((value, previewIndex) => {
        const x = cx - 74 + previewIndex * 138;
        const radius = previewIndex === 0 ? 23 : 21;
        const icon = this.gearSpecialIcon(value);
        if (icon) this.add.image(x, cy + 112, icon.texture, icon.frame).setDisplaySize(radius * 2.18, radius * 2.18).setDepth(depth + 2);
        else {
          this.gem(x, cy + 112, radius, index, this.visualSet(model), false, false, this.gearOperatorElement(model.level, model.state, index, previewIndex + 1)).setDepth(depth + 2);
          this.sphereLabel(x, cy + 112, formatOperator(value), radius, 0xffffff, 25, .9).setDepth(depth + 3);
        }
        this.label(x + 35, cy + 112, `${previewIndex + 1}.`, 12, 0xe6dfc3).setDepth(depth + 3);
      });
    }
    this.button(cx + 145, cy - 137, "x", () => this.actions.closeInfo(), depth + 3);
  }
  private gearOperatorPresentation(operator: PuzzleOperator | null, elementalAffinity: ElementalAffinity | null = null, circular = false): { title: string; description: string; color: number } {
    if (this.model?.locale !== "it") {
      const afterUse = this.t(`scene.op.${circular ? "circular" : "consumed"}`);
      const special = operator === "divide2" || operator === "divide3" || operator === "zero" || operator === "invert" || operator === "skip";
      if (special) {
        const key = `scene.op.${operator}`;
        return { title: this.t(`${key}.title`), description: `${this.t(`${key}.detail`)} ${afterUse}`, color: operator === "zero" ? 0xffcf75 : operator === "invert" ? 0xc890ff : operator === "skip" ? 0x9cf5ff : 0xdca8ff };
      }
      if (operator === null) return { title: this.t("scene.op.none.title"), description: this.t("scene.op.none.detail"), color: 0xd8d8d8 };
      const code = elementalAffinity ?? "number";
      const value = formatOperator(operator);
      const description = code === "number" ? this.t("scene.op.number.detail") : `${this.t("scene.op.applies")} ${value} ${this.t("scene.op.toTarget")} ${this.t(`scene.op.${code}.detail`)}`;
      return { title: `${this.t(`scene.op.${code}.title`)} ${value}`, description, color: code === "fire" ? 0xff6558 : code === "ice" ? 0x8cecff : 0x9df3a8 };
    }
    const afterUse = circular ? "Dopo l'uso torna in fondo alla coda." : "Si consuma dopo l'uso.";
    if (operator === "divide2") return { title: "DIVIDI PER 2", description: `Divide per 2 il valore del bersaglio allineato. Si attiva solo sui numeri pari diversi da zero. ${afterUse}`, color: 0xdca8ff };
    if (operator === "divide3") return { title: "DIVIDI PER 3", description: `Divide per 3 il valore del bersaglio allineato. Si attiva solo sui multipli di 3 diversi da zero. ${afterUse}`, color: 0xdca8ff };
    if (operator === "zero") return { title: "AZZERAMENTO", description: `Porta a zero il bersaglio allineato. ${afterUse}`, color: 0xffcf75 };
    if (operator === "invert") return { title: "INVERTITORE", description: `Inverte il segno del valore del bersaglio allineato. ${afterUse}`, color: 0xc890ff };
    if (operator === "skip") return { title: "SALTA FLUSSO", description: `Non modifica il bersaglio allineato. ${afterUse}`, color: 0x9cf5ff };
    if (operator === null) return { title: "NESSUN OPERATORE", description: "Questo slot dell'ingranaggio è stato consumato oppure non contiene più un operatore disponibile.", color: 0xd8d8d8 };
    if (elementalAffinity === "fire") return { title: `OPERATORE FUOCO ${formatOperator(operator)}`, description: `Applica ${formatOperator(operator)} al bersaglio. Attraversa i muri di ghiaccio senza consumarli, ma viene fermato dai muri di fuoco.`, color: 0xff6558 };
    if (elementalAffinity === "ice") return { title: `OPERATORE GHIACCIO ${formatOperator(operator)}`, description: `Applica ${formatOperator(operator)} al bersaglio. Attraversa i muri di fuoco senza consumarli, ma viene fermato dai muri di ghiaccio.`, color: 0x8cecff };
    return { title: `OPERATORE ${formatOperator(operator)}`, description: `Applica ${formatOperator(operator)} al valore del bersaglio allineato durante l'impulso.`, color: 0x9df3a8 };
  }
  private linkInfoDialog(cx: number, cy: number, model: RdnSceneModel, effectId: string): void {
    const effect = this.effectResolver.resolve(model.level.effectConfiguration, model.level.positions).effects.find((candidate) => candidate.id === effectId && candidate.target.type === EffectScope.LINK && this.isEffectActive(candidate, model.state.outerValues, model.state.effectRuntime));
    if (!effect || effect.target.type !== EffectScope.LINK) return;
    const depth = 20;
    const fromIndex = effect.target.fromGem.index;
    const toIndex = effect.target.toGem.index;
    const color = this.effectColor(effect);
    this.add.image(cx, cy, this.infoPanelTexture(model)).setDisplaySize(350, 382).setDepth(depth).setInteractive();
    this.label(cx, cy - 156, "COLLEGAMENTO EFFETTO", 17, 0x9cf5ff).setDepth(depth + 1);
    this.effectLegendIcon(cx - 119, cy - 116, this.effectIconFrame(effect), color, depth + 1, this.effectIconTexture(effect));
    this.label(cx - 97, cy - 116, this.effectLabel(effect, model), 15, color).setOrigin(0, .5).setDepth(depth + 1);
    const forwardOnly = effect.config.scope === EffectScope.LINK && (effect.config.type === LinkEffectType.CHAIN || effect.config.direction === "FORWARD");
    const reverseOnly = effect.config.scope === EffectScope.LINK && effect.config.direction === "REVERSE";
    const direction = forwardOnly ? "origine → destinazione" : reverseOnly ? "destinazione → origine" : "bidirezionale";
    this.label(cx, cy - 77, `${this.t("scene.Direzione", "Direzione")}: ${this.t(`scene.${direction}`, direction)}`, 12, 0xe6dfc3).setDepth(depth + 1);
    const gem = this.t("scene.GEMMA", "Gemma");
    this.label(cx, cy - 47, `${gem} ${fromIndex + 1}: ${format(model.state.outerValues[fromIndex])}   ·   ${gem} ${toIndex + 1}: ${format(model.state.outerValues[toIndex])}`, 14, 0xffffff).setDepth(depth + 1);
    const [nature, behavior, solution] = this.effectDetails(effect, model);
    this.wrappedLabel(cx - 145, cy - 18, `${nature}\n${behavior}\n${solution}`, 290, 14, 0xe6dfc3, depth + 1);
    this.label(cx, cy + 124, "Tocca una gemma per vederne tutti gli effetti.", 10, 0xe6dfc3).setDepth(depth + 1);
    this.button(cx + 154, cy - 163, "x", () => this.actions.closeInfo(), depth + 2);
  }
  private effectsForGem(model: RdnSceneModel, index: number): readonly ResolvedEffect[] {
    return this.effectResolver.resolve(model.level.effectConfiguration, model.level.positions).effects.filter((effect) => this.isEffectActive(effect, model.state.outerValues, model.state.effectRuntime) && (effect.target.type === EffectScope.GEM ? effect.target.gem.index === index : effect.target.type === EffectScope.LINK ? effect.target.fromGem.index === index || effect.target.toGem.index === index : effect.target.sourceGem.index === index));
  }
  private isEffectActive(effect: ResolvedEffect, values: readonly number[], runtime?: PuzzleState["effectRuntime"]): boolean { return isEffectVisuallyActive(effect, values, runtime); }
  private effectIconFrame(effect: ResolvedEffect): string { return effectAssetFrame(effect); }
  private effectIconTexture(effect: ResolvedEffect): string { return effectAssetTexture(effect); }
  private effectColor(effect: ResolvedEffect): number { if (effect.config.scope === EffectScope.GEM) return effect.config.type === GemEffectType.SHIELD ? 0x72dfff : effect.config.type === GemEffectType.WALL ? 0xbca477 : effect.config.type === GemEffectType.ICE ? 0x8cecff : effect.config.type === GemEffectType.FIRE ? 0xff6558 : effect.config.type === GemEffectType.AMPLIFIER ? 0xffcd62 : effect.config.type === GemEffectType.TIMER ? 0xffcf75 : effect.config.type === GemEffectType.CORRUPTION ? 0xb35cff : effect.config.type === GemEffectType.INVERTER ? 0xc890ff : 0xdba0ff; if (effect.config.scope === EffectScope.LINK) return effect.config.type === LinkEffectType.ECHO || effect.config.type === LinkEffectType.CHAIN ? 0x7edbff : effect.config.type === LinkEffectType.AMPLIFY ? 0xffcd62 : 0xc890ff; return 0xff9378; }
  private areaRangeLabel(effect: ResolvedEffect): string {
    if (effect.config.scope !== EffectScope.AREA) return "";
    const range = effect.config.range ?? (effect.config.radius === 2 ? AreaEffectRange.TWO_ADJACENT : AreaEffectRange.ADJACENT);
    const caption = range === AreaEffectRange.ALL ? "tutte le altre gemme" : range === AreaEffectRange.TWO_ADJACENT ? "2 gemme per lato" : "1 gemma per lato";
    return this.t(`scene.${caption}`, caption);
  }
  private areaValue(effect: ResolvedEffect): number { return effect.config.scope === EffectScope.AREA ? effect.config.value ?? -(effect.config.strength ?? 1) : 0; }
  private effectLabel(effect: ResolvedEffect, model: RdnSceneModel): string {
    const config = effect.config;
    const title = this.t(`tutorial.${config.scope}:${config.type}.title`, config.type);
    if (config.scope === EffectScope.GEM) {
      const detail = config.type === GemEffectType.WALL ? model.state.effectRuntime?.wallRemainingStrength[effect.id] ?? config.strength
        : config.type === GemEffectType.ICE ? model.state.effectRuntime?.iceRemainingStrength[effect.id] ?? config.strength
        : config.type === GemEffectType.FIRE ? model.state.effectRuntime?.fireRemainingStrength[effect.id] ?? config.strength
        : config.type === GemEffectType.TIMER ? model.state.effectRuntime?.timerRemainingTurns[effect.id] ?? config.turns
        : config.type === GemEffectType.AMPLIFIER ? `x${config.multiplier}`
        : config.type === GemEffectType.SHIELD ? config.strength : undefined;
      return `${title}${detail === undefined ? "" : ` ${detail}`}`;
    }
    if (config.scope === EffectScope.LINK && effect.target.type === EffectScope.LINK) {
      return `${title}${config.multiplier ? ` x${config.multiplier}` : ""} ${effect.target.fromGem.index + 1} → ${effect.target.toGem.index + 1}`;
    }
    if (config.scope === EffectScope.AREA) {
      const detail = config.type === AreaEffectType.BOMB ? ` ${format(this.areaValue(effect))}`
        : config.type === AreaEffectType.ICE ? ` ${config.strength ?? 1}` : "";
      return `${title}${detail} · ${this.areaRangeLabel(effect)}`;
    }
    return title;
  }
  private effectDetails(effect: ResolvedEffect, model: RdnSceneModel): readonly [string, string, string] {
    if (model.locale !== "it") {
      const id = `${effect.config.scope}:${effect.config.type}`;
      return [
        this.t(`tutorial.${id}.summary`, ""),
        this.t(`tutorial.${id}.behavior`, ""),
        this.t(`tutorial.${id}.strategy`, ""),
      ];
    }
    if (effect.config.scope === EffectScope.GEM) {
      if (effect.config.type === GemEffectType.SHIELD) { const strength = effect.config.strength ?? 1; return ["Natura: barriera difensiva.", `Fa: assorbe fino a ${strength} punti da ogni flusso in arrivo.`, "Soluzione: supera l'assorbimento con un impulso più forte."]; }
      if (effect.config.type === GemEffectType.WALL) { const remaining = model.state.effectRuntime?.wallRemainingStrength[effect.id] ?? effect.config.strength ?? 1; return ["Natura: ostacolo consumabile.", `Fa: annulla un flusso; resistenza rimasta: ${remaining} colpi.`, "Soluzione: colpiscila fino a romperla, poi applica il valore."]; }
      if (effect.config.type === GemEffectType.ICE) { const remaining = model.state.effectRuntime?.iceRemainingStrength[effect.id] ?? effect.config.strength; return ["Natura: barriera elementale di ghiaccio.", `Fuoco attraversa il muro senza consumarlo; ghiaccio viene bloccato. Restano ${remaining} colpi contro gli altri operatori.`, "Soluzione: usa fuoco per passare subito oppure operatori non elementali per consumarlo."]; }
      if (effect.config.type === GemEffectType.FIRE) { const remaining = model.state.effectRuntime?.fireRemainingStrength[effect.id] ?? effect.config.strength; return ["Natura: barriera di fuoco.", `Fa: annulla un flusso; fiamme rimaste: ${remaining} colpi.`, "Soluzione: un operatore ghiaccio la attraversa senza consumarla; uno fuoco viene fermato."]; }
      if (effect.config.type === GemEffectType.AMPLIFIER) return ["Natura: amplificatore locale.", `Fa: moltiplica ogni contributo in arrivo per ${effect.config.multiplier}.`, "Soluzione: usa impulsi piccoli e calcola il valore amplificato."];
      if (effect.config.type === GemEffectType.INVERTER) return ["Natura: invertitore locale.", "Fa: dopo l'operazione inverte il valore ottenuto dalla gemma.", "Soluzione: pianifica prima il valore intermedio e poi il suo segno."];
      if (effect.config.type === GemEffectType.TIMER) { const remaining = model.state.effectRuntime?.timerRemainingTurns[effect.id] ?? effect.config.turns; const unit = timerUnitOf(effect); const measure = unit === "SECONDS" ? "secondi" : "impulsi diretti"; const state = remaining <= TIMER_PRESENTATION.criticalAt ? "critico" : remaining <= TIMER_PRESENTATION.attentionAt ? "attenzione" : "normale"; return [`Natura: timer in ${measure}, stato ${state}.`, `Obiettivo: porta questa gemma a zero. Restano ${remaining} ${measure}; il contatore cala ${TIMER_PRESENTATION.decrementMoment}.`, `Alla scadenza ${TIMER_PRESENTATION.expiryConsequence}. Risolvila entro l'ultimo impulso.`]; }
      if (effect.config.type === GemEffectType.CORRUPTION) return ["Natura: corruzione locale.", `Fa: ogni ${effect.config.intervalTurns ?? 1} turno aumenta il valore assoluto di ${effect.config.amount}.`, "Soluzione: risolvila rapidamente: a zero la corruzione si ferma."];
      return ["Natura: specchio numerico.", "Fa: inverte il segno di ogni flusso in arrivo.", "Soluzione: invia l'operazione dal segno opposto a quello desiderato."];
    }
    if (effect.config.scope === EffectScope.LINK) {
      if (effect.config.type === LinkEffectType.ECHO) return ["Natura: collegamento di propagazione.", "Fa: trasferisce lo stesso valore all'altra gemma.", "Soluzione: pianifica l'effetto su entrambe le gemme collegate."];
      if (effect.config.type === LinkEffectType.AMPLIFY) return ["Natura: collegamento amplificatore.", `Fa: trasferisce il valore moltiplicato per ${effect.config.multiplier ?? 1}.`, "Soluzione: usa valori piccoli e controlla il risultato sulla gemma collegata."];
      if (effect.config.type === LinkEffectType.CHAIN) return ["Natura: catena di blocco.", "La gemma di destinazione non può ricevere impulsi finché la gemma di origine non è risolta.", "Soluzione: porta prima a zero la gemma all'origine della freccia, poi risolvi quella incatenata."];
      return ["Natura: collegamento invertitore.", "Fa: trasferisce il valore cambiandone il segno.", "Soluzione: scegli un impulso opposto al risultato che vuoi ottenere in arrivo."];
    }
    const range = this.areaRangeLabel(effect);
    if (effect.config.type === AreaEffectType.BOMB) return ["Natura: esplosione ad area.", `Fa: quando questa gemma arriva a zero, applica ${format(this.areaValue(effect))} a ${range}.`, "Soluzione: portala a zero quando la variazione sulle gemme coinvolte è utile."];
    if (effect.config.type === AreaEffectType.ICE) return ["Natura: gelo ad area.", `Fa: quando questa gemma arriva a zero, applica gelo di forza ${effect.config.strength ?? 1} a ${range}.`, "Soluzione: attivala quando puoi rimandare gli impulsi sulle gemme coinvolte."];
    return ["Natura: inversione ad area.", `Fa: quando questa gemma arriva a zero, inverte il segno di ${range}.`, "Soluzione: attivala quando il cambio di segno favorisce tutte le gemme coinvolte."];
  }
  /** Keeps the coloured badge separate from the atlas art; a solid colour is only a missing-asset fallback. */
  private effectIconOrFallback(x: number, y: number, texture: string, frame: string, color: number, size: number, depth = 0): Phaser.GameObjects.Image | Phaser.GameObjects.Arc {
    const atlasFrame = this.textures.getFrame(texture, frame);
    return atlasFrame
      ? this.add.image(x, y, texture, frame).setDisplaySize(size, size).setDepth(depth)
      : this.add.circle(x, y, size * .38, color, .72).setDepth(depth);
  }
  private effectLegendIcon(x: number, y: number, frame: string, color: number, depth: number, texture = "rdn-effects"): void { const background = this.add.circle(x, y, 14, 0x101c18, .95).setStrokeStyle(1, color, .95).setDepth(depth); this.effectIconOrFallback(x, y, texture, frame, color, 23, depth + 1); background.setDepth(depth); }
  private tutorialDialog(cx: number, cy: number, tutorial: EffectTutorialDefinition): void {
    const depth = 40;
    const color = Number.parseInt(tutorial.color.slice(1), 16);
    this.add.image(cx, cy, this.infoPanelTexture()).setDisplaySize(360, 410).setDepth(depth).setInteractive();
    this.add.rectangle(cx, cy, 360, 410, 0x101c18, 0).setStrokeStyle(3, color).setDepth(depth + 1);
    const isBasicRule = tutorial.id.startsWith("BASIC:");
    this.label(cx, cy - 166, isBasicRule ? "REGOLE BASE" : "NUOVO EFFETTO", 15, 0xf8dc8b).setDepth(depth + 1);
    if (tutorial.iconFrame) this.effectLegendIcon(cx - 112, cy - 120, tutorial.iconFrame, color, depth + 1, tutorial.iconTexture);
    this.label(isBasicRule ? cx : cx - 88, cy - 120, this.t(`tutorial.${tutorial.id}.title`, tutorial.title).toUpperCase(), 20, color).setOrigin(isBasicRule ? .5 : 0, .5).setDepth(depth + 1);
    this.wrappedLabel(cx - 144, cy - 80, this.t(`tutorial.${tutorial.id}.summary`, tutorial.summary), 288, 15, 0xffffff, depth + 1);
    this.label(cx - 144, cy - 28, "COSA FA", 12, 0xf8dc8b).setOrigin(0, 0).setDepth(depth + 1);
    this.wrappedLabel(cx - 144, cy - 10, this.t(`tutorial.${tutorial.id}.behavior`, tutorial.behavior), 288, 14, 0xe6dfc3, depth + 1);
    this.label(cx - 144, cy + 58, "COME GESTIRLO", 12, 0xf8dc8b).setOrigin(0, 0).setDepth(depth + 1);
    this.wrappedLabel(cx - 144, cy + 76, this.t(`tutorial.${tutorial.id}.strategy`, tutorial.strategy), 288, 14, 0xe6dfc3, depth + 1);
    this.button(cx, cy + 157, "OK", () => this.actions.dismissTutorial(tutorial.id), depth + 2);
  }
  private wrappedLabel(x: number, y: number, value: string, width: number, size: number, color: number, depth: number): Phaser.GameObjects.Text { return this.add.text(x, y, this.t(`scene.${value}`, value), { fontFamily: "Arial", fontSize: `${size}px`, color: `#${color.toString(16).padStart(6, "0")}`, fontStyle: "bold", stroke: "#111814", strokeThickness: 1, lineSpacing: 3, wordWrap: { width } }).setOrigin(0, 0).setDepth(depth); }
  private operationFeedback(reason: AlignmentPreview["rejectedReason"]): string { return reason === "DIVIDE_BY_TWO_REQUIRES_NON_ZERO_EVEN_INTEGER" ? "DIV2 richiede un valore pari diverso da zero" : reason === "DIVIDE_BY_TWO_CONSUMED" ? "DIV2 gia usato" : reason === "DIVIDE_BY_THREE_REQUIRES_NON_ZERO_MULTIPLE_OF_THREE" ? "DIV3 richiede un multiplo di 3 diverso da zero" : reason === "DIVIDE_BY_THREE_CONSUMED" ? "DIV3 gia usato" : reason === "SPECIAL_OPERATOR_CONSUMED" ? "Operatore speciale gia usato" : reason === "RESULT_OUT_OF_RANGE" ? "Mossa fuori intervallo" : reason === "CHAIN_LOCKED" ? "Gemma incatenata: risolvi prima l'origine" : "Mossa non disponibile"; }
  private freeInfoDialog(cx: number, cy: number, model: RdnSceneModel): void { const settings = model.freeSettings!; const depth = 20; this.add.image(cx, cy, this.infoPanelTexture(model)).setDisplaySize(330, 262).setDepth(depth).setInteractive(); this.label(cx, cy - 96, "INFO FREE", 18, 0xf8dc8b).setDepth(depth + 1); this.label(cx, cy - 55, `${this.t("scene.Difficolta", "Difficolta")}: ${this.t(settings.difficulty)}`, 15, 0xffdf70).setDepth(depth + 1); this.label(cx, cy - 26, `${this.t("scene.Gemme operative", "Gemme operative")}: ${settings.slotCount}`, 15, 0xffdf70).setDepth(depth + 1); this.label(cx, cy + 3, `${this.t("scene.Effetti", "Effetti")}: ${this.t(`scene.${settings.effectsEnabled ? "ATTIVI" : "DISATTIVATI"}`)}`, 14, settings.effectsEnabled ? 0x9df3a8 : 0xe6dfc3).setDepth(depth + 1); this.label(cx, cy + 33, "Partite illimitate", 13, 0xe6dfc3).setDepth(depth + 1); this.label(cx, cy + 58, "Nessuna vita o penalita", 13, 0xe6dfc3).setDepth(depth + 1); this.button(cx + 140, cy - 103, "x", () => this.actions.closeInfo(), depth + 3); }
  private label(x: number, y: number, value: string, size: number, color: number, digital = false): Phaser.GameObjects.Text { return this.add.text(x, y, this.t(`scene.${value}`, value), { fontFamily: digital ? "Arial, Helvetica, sans-serif" : "Arial", fontSize: `${size}px`, color: `#${color.toString(16).padStart(6, "0")}`, fontStyle: "bold", stroke: "#111814", strokeThickness: Math.max(2, Math.round(size * .14)) }).setOrigin(.5); }
  private button(x: number, y: number, value: string, action: () => void, depth = 0): void { const button = this.add.circle(x, y, 24, 0x3b2b19).setDepth(depth).setInteractive(); button.on("pointerdown", () => { if (value === "x") { this.closeInfoFromPointer(); return; } action(); }); const frame = UI_ICON_BY_BUTTON_LABEL[value]; if (frame) this.add.image(x, y, "rdn-ui-icons", frame).setDisplaySize(48, 48).setDepth(depth + 1); else this.label(x, y, value, 24, 0xffe3a0).setDepth(depth + 1); }
  private actionIcon(x: number, y: number, size: number, frame: string, depth = 0): Phaser.GameObjects.Image { return this.add.image(x, y, "rdn-actions", frame).setDisplaySize(size, size).setDepth(depth); }
  private effectActionIcon(x: number, y: number, size: number, frame: string, depth = 0): Phaser.GameObjects.Image { return this.add.image(x, y, "rdn-effect-actions", frame).setDisplaySize(size, size).setDepth(depth); }
  /** Some player actions reuse an effect icon from the primary effect atlas. */
  private userActionIcon(x: number, y: number, size: number, frame: string, depth = 0): Phaser.GameObjects.Image { return frame === "effect-mirror-sign" ? this.add.image(x, y, "rdn-effects", frame).setDisplaySize(size, size).setDepth(depth) : this.effectActionIcon(x, y, size, frame, depth); }
  /** A single expandable tray keeps all player actions together without covering the board when collapsed. */
  private actionPanel(cx: number, height: number, actions: readonly RdnHudAction[]): void {
    const depth = 15; const primaryY = height - 67; const extraY = height + 50;
    const contentStartOffset = this.actionPanelTransitionFrom ?? (this.actionPanelOpen ? -117 : 0);
    const contentTargetOffset = this.actionPanelOpen ? -117 : 0;
    this.actionPanelTransitionFrom = undefined;
    // The artwork is part of the tray transition: it moves with the panel while
    // the mask controls how much of the tray is visible.
    const closedPanelY = height - 16;
    const openPanelY = height - 130;
    const startPanelY = contentStartOffset === 0 ? closedPanelY : openPanelY;
    const startPanelHeight = contentStartOffset === 0 ? 132 : 260;
    const targetPanelY = this.actionPanelOpen ? openPanelY : closedPanelY;
    const targetPanelHeight = this.actionPanelOpen ? 260 : 132;
    const startHandleY = height - startPanelHeight + 3;
    const targetHandleY = height - targetPanelHeight + 13;
    const panelWidth = 430;
    // Keep the artwork at a fixed height: only its width is scaled. The visible
    // viewport changes while opening/closing, so the background is never
    // vertically stretched by the tray animation.
    const panel = this.add.image(cx, startPanelY, this.infoPanelTexture()).setDisplaySize(panelWidth, 260).setAlpha(.98).setDepth(depth);
    const content = this.add.container(0, contentStartOffset).setDepth(depth + 2);
    const maskShape = this.make.graphics({ x: 0, y: 0 });
    maskShape.fillStyle(0xffffff);
    const drawPanelMask = (panelY: number, viewportHeight: number): void => {
      maskShape.clear();
      maskShape.fillStyle(0xffffff);
      maskShape.fillRect(cx - panelWidth / 2, panelY - viewportHeight / 2, panelWidth, viewportHeight);
    };
    drawPanelMask(startPanelY, startPanelHeight);
    const panelMask = maskShape.createGeometryMask();
    panel.setMask(panelMask);
    content.setMask(panelMask);
    actions.slice(0, 8).forEach((action, index) => {
      const actionIndex = index; const column = actionIndex % 4; const x = cx + (column - 1.5) * 96; const y = actionIndex < 4 ? primaryY : extraY; const alpha = action.disabled ? .34 : 1;
      const button = this.add.circle(x, y, 31, action.disabled ? 0x4c4c4c : 0x245438, .98).setStrokeStyle(1, action.disabled ? 0x777777 : 0xd6af58, .9).setAlpha(alpha).setInteractive({ useHandCursor: !action.disabled });
      button.on("pointerdown", () => { if (action.disabled) return; this.actionHoldTriggered = false; this.actionHoldTimer = this.time.delayedCall(420, () => { if (!this.input.activePointer.isDown) return; this.actionHoldTriggered = true; this.showActionInfo(cx, height, action); }); });
      button.on("pointerup", () => { this.actionHoldTimer?.remove(false); this.actionHoldTimer = undefined; if (this.actionHoldTriggered) { this.render(); return; } if (!action.disabled) this.triggerUserAction(action, actionIndex, icon); });
      button.on("pointerout", () => { this.actionHoldTimer?.remove(false); this.actionHoldTimer = undefined; });
      const icon = this.userActionIcon(x, y, 82, action.icon).setAlpha(alpha);
      const chargeBackground = this.add.circle(x + 23, y + 23, 12, 0x241b12, .96).setStrokeStyle(1, 0xb18b48, .9).setAlpha(alpha);
      const charge = this.label(x + 23, y + 23, String(action.charges), 12, 0xffffff).setAlpha(alpha);
      content.add([button, icon, chargeBackground, charge]);
    });
    const handle = this.add.rectangle(cx, startHandleY, 108, 20, 0x15231d, .98).setStrokeStyle(1, 0xd6af58, .9).setDepth(depth + 4).setInteractive({ useHandCursor: true });
    const handleLabel = this.label(cx, startHandleY - 1, `${this.actionPanelOpen ? "▼" : "▲"}  ${this.t("gameActions", "AZIONI").toUpperCase()}  ${this.actionPanelOpen ? "▼" : "▲"}`, 10, 0xf8dc8b).setDepth(depth + 5);
    handle.on("pointerdown", (pointer: Phaser.Input.Pointer) => { this.actionPanelHandleStartY = pointer.y; });
    handle.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      const startY = this.actionPanelHandleStartY ?? pointer.y; const delta = pointer.y - startY;
      const nextOpen = Math.abs(delta) < 10 ? !this.actionPanelOpen : delta < 0;
      if (nextOpen !== this.actionPanelOpen) this.actionPanelTransitionFrom = this.actionPanelOpen ? -117 : 0;
      this.actionPanelOpen = nextOpen; this.actionPanelHandleStartY = null; this.render();
    });
    if (contentStartOffset !== contentTargetOffset) {
      this.tweens.add({ targets: content, y: contentTargetOffset, duration: 260, ease: "Cubic.Out" });
      const viewport = { height: startPanelHeight };
      this.tweens.add({ targets: panel, y: targetPanelY, duration: 260, ease: "Cubic.Out", onUpdate: () => drawPanelMask(panel.y, viewport.height) });
      this.tweens.add({ targets: viewport, height: targetPanelHeight, duration: 260, ease: "Cubic.Out", onUpdate: () => drawPanelMask(panel.y, viewport.height) });
      this.tweens.add({ targets: [handle, handleLabel], y: targetHandleY, duration: 260, ease: "Cubic.Out" });
    }
  }
  /** Player actions resolve atomically, then reveal their reach before the board redraws. */
  private triggerUserAction(action: RdnHudAction, slot: number, icon: Phaser.GameObjects.Image): void {
    if (this.busy || !this.model) return;
    // Snapshot both identity and screen position before the action can update model/render state.
    const targets = this.userActionTargetPoints(action.id);
    this.busy = true;
    if (!this.actions.action(slot)) { this.busy = false; this.flushPendingRender(); return; }
    this.actions.audioCue("action.start");
    const bounds = icon.getBounds(); const sourceX = bounds.centerX; const sourceY = bounds.centerY;
    this.chargeUserActionIcon(icon, sourceX, sourceY, () => this.emitUserActionParticles(sourceX, sourceY, targets, action.id));
    const visual = EFFECT_PHASER_VISUAL.userActions;
    const groupDelay = Math.max(0, Math.ceil(visual.travel.particleCount / visual.travel.launchGroupSize) - 1) * visual.travel.groupStartDelayMs;
    const attractionGroupDelay = Math.max(0, Math.ceil(visual.travel.particleCount / visual.travel.attractionGroupSize) - 1) * visual.travel.attractionGroupDelayMs;
    const duration = visual.charge.durationMs + groupDelay + attractionGroupDelay + visual.travel.maxStartDelayMs + visual.travel.durationMs + visual.travel.maxArrivalDelayMs + visual.travel.arrivalBurstDurationMs + this.userActionResolutionDurationMs(action.id);
    this.userActionPresentationTimer?.remove(false);
    this.userActionPresentationTimer = this.time.delayedCall(duration, () => { this.userActionPresentationTimer = undefined; this.busy = false; this.flushPendingRender(); });
  }
  private userActionTargetIds(id: RdnActionId): readonly number[] {
    const model = this.model; if (!model) return [];
    if (id === "zero" || id === "invert" || id === "skip") {
      const target = model.flows.find((flow) => flow.interactable)?.targetId;
      return target === undefined ? [] : [target];
    }
    const type = id === "cleanse-corruption" ? GemEffectType.CORRUPTION
      : id === "destroy-fire-walls" ? GemEffectType.FIRE
        : id === "destroy-ice-walls" ? GemEffectType.ICE
          : id === "destroy-stone-walls" ? GemEffectType.WALL : undefined;
    const effects = this.effectResolver.resolve(model.level.effectConfiguration, model.level.positions).effects;
    if (type) return effects.filter((effect): effect is ResolvedEffect & { target: Extract<ResolvedEffect["target"], { type: EffectScope.GEM }> } => effect.config.scope === EffectScope.GEM && effect.config.type === type && effect.target.type === EffectScope.GEM).map((effect) => effect.target.gem.index);
    if (id === "break-chains") return [...new Set(effects.filter((effect): effect is ResolvedEffect & { target: Extract<ResolvedEffect["target"], { type: EffectScope.LINK }> } => effect.config.scope === EffectScope.LINK && effect.config.type === LinkEffectType.CHAIN && effect.target.type === EffectScope.LINK).flatMap((effect) => [effect.target.fromGem.index, effect.target.toGem.index]))];
    return [];
  }
  /** A tray action owns the visual target selected at click time, never a later rebuilt slot. */
  private userActionTargetPoints(id: RdnActionId): readonly UserActionTarget[] {
    return this.userActionTargetIds(id)
      .map((targetId) => {
        const slot = this.outerSlots.get(targetId); const previousValue = this.model?.state.outerValues[targetId];
        return slot && previousValue !== undefined ? { id: targetId, position: new Phaser.Math.Vector2(slot.gem.x, slot.gem.y), previousValue } : undefined;
      })
      .filter((target): target is UserActionTarget => !!target);
  }
  private chargeUserActionIcon(icon: Phaser.GameObjects.Image, x: number, y: number, onCharged: () => void): void {
    const config = EFFECT_PHASER_VISUAL.userActions.charge;
    if (!config.enabled) { onCharged(); return; }
    const iconX = icon.x; const iconY = icon.y; const shake = { value: 0 };
    this.tweens.add({ targets: shake, value: 1, duration: config.shakeDurationMs, ease: "Sine.Out", onUpdate: () => {
      const decay = 1 - shake.value;
      icon.setPosition(iconX + Math.sin(shake.value * Math.PI * 2 * config.shakeOscillations) * config.shakeDistance * decay, iconY);
    }, onComplete: () => icon.setPosition(iconX, iconY) });
    const scaleX = icon.scaleX; const scaleY = icon.scaleY;
    this.tweens.add({ targets: icon, scaleX: scaleX * config.scale, scaleY: scaleY * config.scale, duration: config.durationMs / 2, yoyo: true, ease: "Back.Out", onComplete: () => {
      this.actions.audioCue("action.particle.explosion");
      for (let index = 0; index < config.burstCount; index += 1) {
        const angle = index * Math.PI * 2 / config.burstCount + .16;
        const spark = this.add.circle(x, y, config.burstRadius, config.burstColor, config.burstAlpha).setDepth(EFFECT_PHASER_VISUAL.userActions.travel.depth + 1);
        this.tweens.add({ targets: spark, x: x + Math.cos(angle) * config.burstDistance, y: y + Math.sin(angle) * config.burstDistance, alpha: 0, scale: .25, duration: config.burstDurationMs, ease: "Cubic.Out", onComplete: () => spark.destroy() });
      }
      onCharged();
    } });
  }
  private emitUserActionParticles(startX: number, startY: number, targets: readonly UserActionTarget[], actionId: RdnActionId): void {
    const visual = EFFECT_PHASER_VISUAL.userActions.travel;
    this.userActionParticleEffect ??= new ParticleAttractionEffect(this);
    if (targets.length) this.actions.audioCue("action.particle.travel");
    for (const target of targets) {
      this.userActionParticleEffect.play(visual, {
        origin: { x: startX, y: startY },
        target: { x: target.position.x, y: target.position.y },
        accentColor: this.userActionParticleColor(actionId),
        onComplete: () => this.presentUserActionArrival(target, actionId),
      });
    }
  }
  /** Semantic accent used only by the presentation effect; action mechanics remain unchanged. */
  private userActionParticleColor(id: RdnActionId): number {
    if (id === "zero") return 0x8defff;
    if (id === "invert") return 0xdca8ff;
    if (id === "cleanse-corruption") return 0x8fffb0;
    if (id === "break-chains") return 0xb7d8ff;
    if (id === "destroy-fire-walls") return 0xff9b4a;
    if (id === "destroy-ice-walls") return 0x9defff;
    if (id === "destroy-stone-walls") return 0xd1b07c;
    return 0xc9d1d5;
  }
  /** Each arrival uses the same icon timeline and semantic cue as a normal effect impact. */
  private userActionEffectPresentation(id: RdnActionId): UserActionEffectPresentation {
    if (id === "zero") return { frame: "reset-zero", texture: "rdn-effect-actions", cue: "gem.zero" };
    if (id === "invert") return { frame: "effect-mirror-sign", texture: "rdn-effects", cue: "effect.inverter" };
    if (id === "skip") return { frame: "skip-flow", texture: "rdn-effect-actions", cue: "effect.skip" };
    if (id === "cleanse-corruption") return { frame: "effect-corruption", texture: "rdn-effects", cue: "effect.corruption" };
    if (id === "break-chains") return { frame: "effect-chain-link", texture: "rdn-effects", cue: "effect.link.chainBreak" };
    if (id === "destroy-fire-walls") return { frame: "fire", texture: "rdn-effect-actions", cue: "effect.fire" };
    if (id === "destroy-ice-walls") return { frame: "effect-ice", texture: "rdn-effects", cue: "effect.freeze" };
    return { frame: "effect-wall", texture: "rdn-effects", cue: "effect.wall" };
  }
  private userActionResolutionDurationMs(id: RdnActionId): number {
    const zeroDuration = id === "zero" ? Math.max(EFFECT_PHASER_VISUAL.impactFeedback.zero.durationMs, this.zeroGemShatterTimelineDurationMs()) : 0;
    return this.effectIconTimelineDurationMs(false) + zeroDuration;
  }
  private presentUserActionArrival(target: UserActionTarget, actionId: RdnActionId): void {
    this.userActionArrival(target.position.x, target.position.y);
    const slot = this.outerSlots.get(target.id); if (!slot) return;
    const effect = this.userActionEffectPresentation(actionId);
    const reduced = EFFECT_PHASER_VISUAL.impactFeedback.reducedMotion || globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const radius = Math.max(slot.gem.displayWidth, slot.gem.displayHeight) / 2;
    this.actions.audioCue(effect.cue);
    this.showAbsorbedEffectIcon(slot.gem.x, slot.gem.y, radius, effect.frame, false, reduced, () => {
      if (actionId !== "zero" || target.previousValue === 0) return;
      const tint = slot.gem.tintTopLeft;
      slot.text.setText("0").setColor("#e6e6e6");
      slot.gem.setTint(0x909090);
      this.pulseImpactGem(slot.gem, "zero");
      this.startChainRelease(`target-${target.id}`);
      this.playImpactFeedback(slot.gem, slot.text, target.id, radius, "zero", tint);
    }, effect.texture);
  }
  private userActionArrival(x: number, y: number): void {
    const visual = EFFECT_PHASER_VISUAL.userActions.travel;
    for (let index = 0; index < visual.arrivalBurstCount; index += 1) {
      const angle = index * Math.PI * 2 / visual.arrivalBurstCount;
      const spark = this.add.circle(x, y, Math.max(1.5, visual.particleRadius * .7), visual.particleColor, visual.particleAlpha).setDepth(visual.depth + 1);
      this.tweens.add({ targets: spark, x: x + Math.cos(angle) * visual.arrivalBurstDistance, y: y + Math.sin(angle) * visual.arrivalBurstDistance, alpha: 0, scale: .25, duration: visual.arrivalBurstDurationMs, ease: "Cubic.Out", onComplete: () => spark.destroy() });
    }
  }
  /** Long press action help: same panel asset and visual language used by game information dialogs. */
  private showActionInfo(cx: number, cy: number, action: RdnHudAction): void {
    const depth = 30;
    this.add.rectangle(cx, cy / 2, this.scale.width, this.scale.height, 0x020907, .46).setDepth(depth).setInteractive();
    this.add.image(cx, cy / 2, this.infoPanelTexture()).setDisplaySize(330, 220).setDepth(depth + 1).setInteractive();
    this.userActionIcon(cx, cy / 2 - 55, 48, action.icon, depth + 2);
    this.label(cx, cy / 2 - 17, action.label.toUpperCase(), 16, 0xf8dc8b).setDepth(depth + 2);
    this.label(cx, cy / 2 + 22, action.description, 12, 0xe6dfc3).setWordWrapWidth(270).setDepth(depth + 2);
    this.label(cx, cy / 2 + 72, `${this.t("scene.CARICHE", "CARICHE")}: ${action.charges}`, 12, action.disabled ? 0x9b9b9b : 0xffdf70).setDepth(depth + 2);
  }
  private infoDialog(cx: number, cy: number, model: RdnSceneModel): void {
    const depth = 20;
    const panelHeight = model.level.variant === "persistent" ? 340 : 238;
    this.add.image(cx, cy, this.infoPanelTexture(model)).setDisplaySize(330, panelHeight).setDepth(depth).setInteractive();
    if (model.level.variant === "persistent") {
      const config = model.level.adventure;
      const div2 = config?.specialInventory.divide2 ?? 0;
      const div3 = config?.specialInventory.divide3 ?? 0;
      const consumed = (operator: "divide2" | "divide3") => model.state.consumedSpecialOperatorIndexes.filter((index) => model.level.variant === "persistent" && model.level.innerValues[index] === operator).length;
      const policy = getPuzzleScorePolicy(model.level);
      this.label(cx, cy - 145, "RISORSE ADVENTURE", 18, 0xf8dc8b).setDepth(depth + 1);
      if (model.level.circularQueues) {
        this.label(cx, cy - 115, "Ogni posizione ha una coda circolare", 13, 0xe6dfc3).setDepth(depth + 1);
        this.label(cx, cy - 90, "Dopo l'uso, ogni operatore torna in fondo", 12, 0xffdf70).setDepth(depth + 1);
        this.label(cx, cy - 62, "Tocca una gemma interna per i prossimi valori", 11, 0xffdf70).setDepth(depth + 1);
      } else {
        this.label(cx, cy - 115, "Operatori numerici: fissi e infiniti", 13, 0xe6dfc3).setDepth(depth + 1);
        this.label(cx, cy - 90, `DIV2: ${Math.max(0, div2 - consumed("divide2"))}/${div2} ${this.t("scene.monouso", "monouso")}`, 14, 0xffdf70).setDepth(depth + 1);
        if (div3 > 0) this.label(cx, cy - 62, `DIV3: ${Math.max(0, div3 - consumed("divide3"))}/${div3} ${this.t("scene.monouso", "monouso")}`, 14, 0xffdf70).setDepth(depth + 1);
      }
      /* Legacy compact star summary; replaced by the three threshold lines below.
      this.label(cx, cy + 15, `${this.t("scene.STELLE", "STELLE")}: ★★★ ${policy.perfectImpulses} · ★★ ${policy.twoStarImpulseLimit} ${this.t("scene.impulsi", "impulsi")}`, 11, 0xffdf70).setDepth(depth + 1);
      this.label(cx, cy + 42, "Obiettivo: tutte le gemme a zero", 12, 0xe6dfc3).setDepth(depth + 1);
      */
      /* Position superseded by the complete star breakdown below.
      this.label(cx, cy + 76, "Obiettivo: tutte le gemme a zero", 12, 0xe6dfc3).setDepth(depth + 1);
      */
      this.label(cx, cy - 32, "RISULTATO STELLE", 13, 0xf8dc8b).setDepth(depth + 1);
      this.label(cx, cy - 4, `★★★  ${policy.perfectImpulses} ${this.t("scene.impulsi", "impulsi")}`, 13, 0xffdf70).setDepth(depth + 1);
      this.label(cx, cy + 22, `★★   ${this.t("scene.fino a", "fino a")} ${policy.twoStarImpulseLimit} ${this.t("scene.impulsi", "impulsi")}`, 13, 0xffdf70).setDepth(depth + 1);
      this.label(cx, cy + 48, `★    ${this.t("scene.fino a", "fino a")} ${policy.oneStarImpulseLimit} ${this.t("scene.impulsi", "impulsi")}`, 13, 0xffdf70).setDepth(depth + 1);
      this.label(cx, cy + 76, "Obiettivo: tutte le gemme a zero", 12, 0xe6dfc3).setDepth(depth + 1);
      /* Additional Adventure notes are intentionally omitted here: the three star thresholds above are the score rule. 
      this.label(cx, cy + 98, "Obiettivo: tutte le gemme a zero", 12, 0xe6dfc3).setDepth(depth + 1);
      this.label(cx, cy + 120, limits?.maxImpulses !== undefined ? `${this.t("scene.Limite", "Limite")}: ${limits.maxImpulses} ${this.t("scene.impulsi", "impulsi")}` : "Nessun limite di sconfitta", 11, limits?.maxImpulses !== undefined ? 0xfb8c8c : 0x9df3a8).setDepth(depth + 1);
      */
    } else {
      const policy = getPuzzleScorePolicy(model.level);
      this.label(cx, cy - 88, "PUNTEGGIO LIVELLO", 18, 0xf8dc8b).setDepth(depth + 1);
      this.label(cx, cy - 48, `★★★  ${policy.perfectImpulses} ${this.t("scene.impulsi", "impulsi")} · ${policy.perfectRotationSteps} ${this.t("scene.rotazioni", "rotazioni")}`, 13, 0xffdf70).setDepth(depth + 1);
      this.label(cx, cy - 16, `★★   ${this.t("scene.fino a", "fino a")} ${policy.twoStarImpulseLimit} ${this.t("scene.impulsi", "impulsi")}`, 13, 0xffdf70).setDepth(depth + 1);
      this.label(cx, cy + 16, `★    ${this.t("scene.fino a", "fino a")} ${policy.oneStarImpulseLimit} ${this.t("scene.impulsi", "impulsi")}`, 13, 0xffdf70).setDepth(depth + 1);
      this.label(cx, cy + 49, `${this.t("scene.SCONFITTA oltre", "SCONFITTA oltre")} ${policy.oneStarImpulseLimit} ${this.t("scene.impulsi", "impulsi")}`, 12, 0xfb8c8c).setDepth(depth + 1);
    }
    this.button(cx + 140, cy - panelHeight / 2 + 28, "x", () => this.actions.closeInfo(), depth + 3);
  }
  /** In-game settings use the same panel asset and input shielding as every board popup. */
  private settingsDialog(cx: number, cy: number, model: RdnSceneModel): void {
    const depth = 20;
    const height = 470;
    const audio = model.audio;
    this.add.image(cx, cy, this.infoPanelTexture(model)).setDisplaySize(390, height).setDepth(depth).setInteractive();
    this.label(cx, cy - height / 2 + 39, "CONFIGURAZIONI", 18, 0xf8dc8b).setDepth(depth + 1);
    this.button(cx + 166, cy - height / 2 + 31, "X", () => this.actions.closeSettings(), depth + 3);
    this.label(cx, cy - 164, "AUDIO", 13, 0xffdf70).setDepth(depth + 1);

    this.settingsVolumeRow(cx, cy - 124, "MUSICA", audio.musicVolume, audio.musicMuted, () => this.actions.adjustMusicVolume(-.1), () => this.actions.adjustMusicVolume(.1), () => this.actions.toggleMusicMute(), depth);
    this.settingsVolumeRow(cx, cy - 72, "EFFETTI", audio.sfxVolume, audio.sfxMuted, () => this.actions.adjustSfxVolume(-.1), () => this.actions.adjustSfxVolume(.1), () => this.actions.toggleSfxMute(), depth);

    this.label(cx, cy - 29, "SET AUDIO", 11, 0xf8dc8b).setDepth(depth + 1);
    audio.packs.forEach((pack, index) => {
      const selected = pack.id === audio.activePackId;
      const y = cy + index * 27;
      const fill = selected ? 0x476637 : pack.owned ? 0x245438 : 0x303535;
      const border = selected ? 0xffe493 : pack.owned ? 0xd6af58 : 0x777777;
      const button = this.add.rectangle(cx, y, 282, 24, fill, .98).setStrokeStyle(1, border, .95).setDepth(depth + 2);
      if (pack.owned) button.setInteractive({ useHandCursor: true }).on("pointerdown", () => this.actions.selectAudioPack(pack.id));
      const status = selected ? "SELEZIONATO" : pack.owned ? "DISPONIBILE" : "BLOCCATO";
      this.label(cx, y, `${pack.label.toUpperCase()} · ${status}`, 11, selected ? 0xffe493 : pack.owned ? 0xe6dfc3 : 0x9b9b9b).setDepth(depth + 3);
    });

    this.add.rectangle(cx, cy + 78, 292, 1, 0xd6af58, .55).setDepth(depth + 1);
    this.label(cx, cy + 106, "LIVELLO", 13, 0xffdf70).setDepth(depth + 1);
    this.settingsWideButton(cx, cy + 150, "RIPRISTINA LIVELLO", () => { this.actions.restart(); this.actions.closeSettings(); }, depth);
  }
  private settingsVolumeRow(cx: number, y: number, title: string, volume: number, muted: boolean, decrease: () => void, increase: () => void, toggleMute: () => void, depth: number): void {
    this.label(cx - 118, y, title, 12, 0xe6dfc3).setOrigin(0, .5).setDepth(depth + 1);
    this.button(cx - 48, y, "‹", decrease, depth + 2);
    this.label(cx, y, `${Math.round(volume * 100)}%`, 14, muted ? 0x9b9b9b : 0xffffff).setDepth(depth + 2);
    this.button(cx + 48, y, "›", increase, depth + 2);
    this.settingsWideButton(cx + 121, y, muted ? this.t("scene.enableAudio", "ATTIVA") : "MUTE", toggleMute, depth, 70, 31);
  }
  private settingsWideButton(x: number, y: number, text: string, action: () => void, depth: number, width = 250, height = 38): void {
    const button = this.add.rectangle(x, y, width, height, 0x245438, .98).setStrokeStyle(1, 0xd6af58, .95).setDepth(depth + 2).setInteractive({ useHandCursor: true });
    button.on("pointerdown", action);
    this.label(x, y, text, 11, 0xffe3a0).setDepth(depth + 3);
  }
  private dialog(cx: number, cy: number, outcome: "win" | "lose", model: RdnSceneModel): void {
    const depth = 20;
    const reward = outcome === "win" ? model.levelReward : undefined;
    const height = reward ? 310 : 240;

    // Results use the same themed panel image as the information and tutorial popups.
    this.add.image(cx, cy, this.infoPanelTexture(model)).setDisplaySize(360, height).setDepth(depth).setInteractive();
    this.label(cx, cy - height / 2 + 47, outcome === "win" ? "LIVELLO COMPLETATO" : "TENTATIVO FALLITO", 19, 0xf8dc8b).setDepth(depth + 1);

    if (outcome === "win") {
      const stars = getPuzzleStars(model.level, model.state);
      this.label(cx, cy - height / 2 + 91, "★".repeat(stars) + "☆".repeat(3 - stars), 27, 0xffdf70).setDepth(depth + 1);
      if (reward) {
        this.label(cx, cy - 27, `+${reward.coins}${reward.bonusClaimed ? " x2" : ""} ${this.t("scene.MONETE", "MONETE")}`, 17, 0xffdf70).setDepth(depth + 1);
        if (!reward.bonusClaimed) {
          this.button(cx, cy + 22, "x2", () => this.actions.claimDoubleReward(), depth + 2);
          this.label(cx, cy + 60, reward.adUnavailable ? "PUBBLICITÀ NON DISPONIBILE" : "BONUS x2 · GUARDA PUBBLICITÀ", 9, reward.adUnavailable ? 0xff9378 : 0xf8dc8b).setDepth(depth + 4);
        }
      }
      this.button(cx - 96, cy + height / 2 - 51, "▶", () => this.actions.continue(), depth + 2);
      this.label(cx - 96, cy + height / 2 - 17, "PROSEGUI", 10, 0xf8dc8b).setDepth(depth + 4);
    } else {
      this.button(cx - 68, cy + 58, "↻", () => this.actions.retry(), depth + 2);
      this.label(cx - 68, cy + 94, "RITENTA", 10, 0xf8dc8b).setDepth(depth + 4);
    }

    this.button(cx + 96, cy + height / 2 - 51, "×", () => this.actions.exit(), depth + 2);
    this.label(cx + 96, cy + height / 2 - 17, "ESCI", 10, 0xf8dc8b).setDepth(depth + 4);
  }
}
