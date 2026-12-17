import { Injectable, computed, inject, signal } from "@angular/core";
import { PuzzleEngine } from "../../game/phaser/puzzle.engine";
import { activeRdnCatalogueRuntime, getRdnCatalogueRuntime } from "../../game/phaser/catalogues/catalogue.registry";
import { FreeEffectSelections } from "../../game/phaser/effects/effect-progression.config";
import { DEFAULT_PUZZLE_NUMBER_RANGE, ImpulseResolutionPlan, LevelDefinition, PersistentLevelDefinition, PuzzleAction, PuzzleDifficulty, PuzzleOperator, PuzzleState } from "../../game/phaser/puzzle.types";
import { RdnCatalogueService } from "./rdn-catalogue.service";
import { EFFECT_PRESETS } from "../../game/phaser/effects/effect-presets.config";
import { EffectScope, GemEffectType, LinkEffectType } from "../../game/phaser/effects/effects.models";
import { ACTIVE_RDN_CATALOGUE_VERSION } from "../../game/phaser/catalogues/active-catalogue.config";

const ADVENTURE_RUN_STORAGE_KEY = "rdnAdventureRun";
interface AdventureRunSave {
  version: 1;
  levelId: string;
  configVersion: number;
  levelVersion: string;
  seed: number;
  state: string;
}
interface SavedLevelRun { schemaVersion: 1 | 2 | 3; catalogueVersion: string; variant: "adventure" | "time-attack" | "free"; levelNumber: number; levelId: string; seed?: number; freeSlotCount?: number; freeDifficulty?: PuzzleDifficulty; freeEffectSelections?: FreeEffectSelections; freeInnerValues?: PuzzleOperator[]; freeRerollState?: number; levelSnapshot?: LevelDefinition; levelChanged?: boolean; state: string; savedAt: number; }

@Injectable({ providedIn: "root" })
export class RdnPuzzleService {
  private readonly engine = new PuzzleEngine();
  private readonly catalogue = inject(RdnCatalogueService);
  private freeMode = false;
  private runCatalogueVersion: string = ACTIVE_RDN_CATALOGUE_VERSION;
  private freeRerollState = 1;
  private freeDifficulty: PuzzleDifficulty = "EASY";
  private freeEffectSelections: FreeEffectSelections = { gem: false, link: false, area: false };
  private loadEpoch = 0;
  readonly level = signal(activeRdnCatalogueRuntime.generateRdnPuzzle("adventure", "EASY", 0));
  private initialLevel: LevelDefinition = this.level();
  readonly state = signal<PuzzleState>(this.engine.createInitialState(this.level()));
  readonly previews = computed(() => this.engine.previews(this.level(), this.state()));
  readonly nextPreviews = computed(() => this.engine.previews(this.level(), this.state(), 1));
  readonly flows = computed(() => this.engine.flows(this.level(), this.state()));
  readonly effectPreviewEvents = computed(() => this.engine.effectPreviewEvents(this.level(), this.state()));
  readonly queueStates = computed(() => this.engine.queueStates(this.level(), this.state()));
  async load(variant: "adventure" | "time-attack" | "free", number = 1, difficulty: PuzzleDifficulty = "EASY", seed = 0, slotCount?: number, freeEffectsEnabled: boolean | FreeEffectSelections = false): Promise<void> {
    const epoch = ++this.loadEpoch;
    const level = variant === "free" ? activeRdnCatalogueRuntime.generateRdnPuzzle("adventure", difficulty, seed, slotCount, freeEffectsEnabled) : await this.catalogue.getLevel(variant, number);
    if (epoch !== this.loadEpoch) return;
    this.freeMode = variant === "free";
    this.runCatalogueVersion = ACTIVE_RDN_CATALOGUE_VERSION;
    this.freeDifficulty = difficulty;
    this.freeEffectSelections = this.normalizeFreeEffectSelections(freeEffectsEnabled);
    this.freeRerollState = (Math.trunc(seed) ^ 0x6d2b79f5) >>> 0 || 1;
    this.initialLevel = level;
    this.level.set(level);
    this.state.set(this.engine.createInitialState(level));
    if (variant === "adventure") this.clearAdventureRun();
  }
  /** Development-only caller supplies an isolated declarative level; it is never persisted as Adventure progress. */
  loadDebugLevel(level: PersistentLevelDefinition): void {
    this.loadEpoch += 1;
    this.freeMode = false; this.runCatalogueVersion = ACTIVE_RDN_CATALOGUE_VERSION; this.initialLevel = level; this.level.set(level); this.state.set(this.engine.createInitialState(level));
  }
  dispatch(action: PuzzleAction): void {
    const level = this.level();
    const previous = this.state();
    const next = this.engine.apply(level, previous, action);
    if (this.freeMode && action.type === "IMPULSE" && level.variant === "persistent" && !level.circularQueues) {
      this.replaceUsedFreeOperators(level, previous, next);
      return;
    }
    this.state.set(next);
  }
  planImpulse(): ImpulseResolutionPlan { return this.engine.planImpulse(this.level(), this.state()); }

  /** Persists only the active Adventure board; player progress remains separate. */
  saveAdventureRun(): void {
    const level = this.level();
    if (this.freeMode || level.variant !== "persistent" || !level.adventure) return;
    const save: AdventureRunSave = {
      version: 1,
      levelId: level.id,
      configVersion: level.adventure.version,
      levelVersion: level.adventure.levelVersion,
      seed: level.adventure.seed,
      state: this.engine.serialize(this.state()),
    };
    localStorage.setItem(ADVENTURE_RUN_STORAGE_KEY, JSON.stringify(save));
  }

  /** Restores a compatible run atomically. Changed level/configuration data is discarded safely. */
  async resumeAdventure(number: number): Promise<boolean> {
    const raw = localStorage.getItem(ADVENTURE_RUN_STORAGE_KEY);
    if (!raw) return false;
    try {
      const save = JSON.parse(raw) as AdventureRunSave;
      const version = save.levelVersion === "rdn-adventure-v1" ? "v011" : ACTIVE_RDN_CATALOGUE_VERSION;
      const level = (await this.catalogue.levels(version)).find((candidate) => candidate.variant === "persistent" && candidate.number === number);
      if (!level || level.variant !== "persistent" || !level.adventure) return false;
      if (save.version !== 1 || save.levelId !== level.id || save.configVersion !== level.adventure.version || save.levelVersion !== level.adventure.levelVersion || save.seed !== level.adventure.seed) {
        this.clearAdventureRun();
        return false;
      }
      const state = this.engine.deserialize(level, save.state);
      this.freeMode = false;
      this.runCatalogueVersion = version;
      this.initialLevel = level;
      this.level.set(level);
      this.state.set(state);
      return true;
    } catch {
      this.clearAdventureRun();
      return false;
    }
  }

  clearAdventureRun(): void { localStorage.removeItem(ADVENTURE_RUN_STORAGE_KEY); }

  saveCurrentRun(variant: "adventure" | "time-attack" | "free", seed?: number, slotCount?: number): void {
    const level = this.level();
    if (typeof localStorage === "undefined") return;
    const actualSeed = variant === "free" ? level.generation?.seed ?? seed : seed;
    if (variant === "free" ? level.variant !== "persistent" || level.id !== `seeded-persistent-${Math.trunc(actualSeed ?? 0)}` : level.variant !== (variant === "adventure" ? "persistent" : "loader") || level.id !== `${variant === "adventure" ? "persistent" : "loader"}-${level.number}`) return;
    const state = this.state();
    const levelChanged = level !== this.initialLevel;
    if (!levelChanged && state.impulses === 0 && state.rotationSteps === 0 && state.phaseCursor === 0 && state.queueCursors.every((cursor) => cursor === 0) && state.outerValues.every((value, index) => value === level.outerValues[index])) {
      this.clearSavedRun(variant, level.id);
      return;
    }
    const save: SavedLevelRun = { schemaVersion: 3, catalogueVersion: this.runCatalogueVersion, variant, levelNumber: level.number, levelId: level.id, seed: actualSeed, freeSlotCount: variant === "free" ? level.positions : slotCount, freeDifficulty: this.freeDifficulty, ...(variant === "free" ? { freeEffectSelections: this.freeEffectSelections, freeInnerValues: level.variant === "persistent" && !level.circularQueues ? [...level.innerValues] : undefined, freeRerollState: this.freeRerollState } : {}), levelSnapshot: level, levelChanged, state: this.engine.serialize(state), savedAt: Date.now() };
    localStorage.setItem(`rdn-saved-run:${this.runCatalogueVersion}:${variant}:${level.id}`, JSON.stringify(save));
  }
  hasSavedRun(variant: "adventure" | "time-attack" | "free", levelId: string): boolean {
    if (typeof localStorage === "undefined") return false;
    return [ACTIVE_RDN_CATALOGUE_VERSION, "v011"].some((version) => {
      const raw = localStorage.getItem(`rdn-saved-run:${version}:${variant}:${levelId}`);
      if (!raw) return false;
      try {
        const save = JSON.parse(raw) as SavedLevelRun;
        return save.catalogueVersion === version && save.variant === variant && save.levelId === levelId && this.savedRunHasProgress(save);
      } catch { return false; }
    });
  }
  clearSavedRun(variant: "adventure" | "time-attack" | "free", levelId = this.level().id): void { if (typeof localStorage !== "undefined") { localStorage.removeItem(`rdn-saved-run:${this.runCatalogueVersion}:${variant}:${levelId}`); localStorage.removeItem(`rdn-saved-run:${ACTIVE_RDN_CATALOGUE_VERSION}:${variant}:${levelId}`); localStorage.removeItem(`rdn-saved-run:v011:${variant}:${levelId}`); } }
  async restoreSavedRun(variant: "adventure" | "time-attack" | "free", number: number, seed?: number, slotCount?: number, freeEffectsEnabled: boolean | FreeEffectSelections = false): Promise<boolean> {
    if (typeof localStorage === "undefined") return false;
    const epoch = ++this.loadEpoch;
    const levelId = variant === "free" ? `seeded-persistent-${Math.trunc(seed ?? 0)}` : `${variant === "adventure" ? "persistent" : "loader"}-${number}`;
    for (const version of [ACTIVE_RDN_CATALOGUE_VERSION, "v011"]) {
      const key = `rdn-saved-run:${version}:${variant}:${levelId}`;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      try {
        const save = JSON.parse(raw) as SavedLevelRun;
        if ((save.schemaVersion !== 1 && save.schemaVersion !== 2 && save.schemaVersion !== 3) || save.catalogueVersion !== version || save.variant !== variant || save.levelId !== levelId || (variant === "free" && save.seed !== seed) || !this.savedRunHasProgress(save)) continue;
        let level: LevelDefinition;
        if (save.schemaVersion === 3 && !save.levelSnapshot) throw new Error("Missing saved level snapshot");
        if (save.schemaVersion === 3 && save.levelSnapshot) {
          level = save.levelSnapshot;
          if (level.id !== save.levelId || level.number !== save.levelNumber || level.variant !== (variant === "time-attack" ? "loader" : "persistent") || level.outerValues.length !== level.positions) throw new Error("Invalid saved level snapshot");
          this.engine.createInitialState(level);
        } else if (variant === "free") {
          const difficulty = save.freeDifficulty ?? this.freeDifficulty;
          const selections = this.normalizeFreeEffectSelections(save.freeEffectSelections ?? freeEffectsEnabled);
          const regenerated = getRdnCatalogueRuntime(version).generateRdnPuzzle("adventure", difficulty, seed ?? 0, save.freeSlotCount ?? slotCount, selections);
          level = save.freeInnerValues && regenerated.variant === "persistent" && !regenerated.circularQueues ? { ...regenerated, innerValues: [...save.freeInnerValues] } : regenerated;
        } else {
          const levels = await this.catalogue.levels(version);
          const found = levels.find((candidate) => candidate.variant === (variant === "adventure" ? "persistent" : "loader") && candidate.number === number);
          if (!found) continue;
          level = found;
        }
        const state = this.engine.deserialize(level, save.state);
        if (state.outerValues.length !== level.positions || state.queueCursors.length !== level.positions) throw new Error("Invalid saved puzzle state");
        if (epoch !== this.loadEpoch) return false;
        if (variant === "free") {
          this.freeDifficulty = save.freeDifficulty ?? this.freeDifficulty;
          this.freeEffectSelections = this.normalizeFreeEffectSelections(save.freeEffectSelections ?? freeEffectsEnabled);
          this.freeRerollState = save.freeRerollState ?? ((Math.trunc(seed ?? 0) ^ 0x6d2b79f5) >>> 0 || 1);
        }
        this.freeMode = variant === "free";
        this.runCatalogueVersion = version;
        this.initialLevel = level;
        this.level.set(level);
        this.state.set(state);
        return true;
      } catch { /* Keep the saved run if catalogue loading failed; the player can retry or restart. */ }
    }
    return false;
  }

  private savedRunHasProgress(save: SavedLevelRun): boolean {
    if ((save.schemaVersion !== 1 && save.schemaVersion !== 2 && save.schemaVersion !== 3) || save.schemaVersion === 3 && !save.levelSnapshot) return false;
    const state = JSON.parse(save.state) as Partial<PuzzleState>;
    if (!Array.isArray(state.outerValues) || !Array.isArray(state.queueCursors)) return false;
    if ((state.impulses ?? 0) > 0 || (state.rotationSteps ?? 0) > 0 || (state.phaseCursor ?? 0) > 0 || state.queueCursors.some((cursor) => cursor !== 0)) return true;
    if (save.schemaVersion !== 3) return false;
    return save.levelChanged === true || state.outerValues.some((value, index) => value !== save.levelSnapshot!.outerValues[index]);
  }

  /** Free mode recycles every successfully used gear gem into a different operator. */
  private replaceUsedFreeOperators(level: PersistentLevelDefinition, previous: PuzzleState, next: PuzzleState): void {
    const usedIndexes = new Set(next.lastOperationResults.filter((result) => result.valid).map((result) => ((result.outerIndex - previous.rotation) % level.positions + level.positions) % level.positions));
    if (!usedIndexes.size) { this.state.set(next); return; }
    const innerValues = [...level.innerValues];
    for (const index of usedIndexes) innerValues[index] = this.nextFreeOperator(innerValues[index]);
    this.level.set({ ...level, innerValues });
    this.state.set({ ...next, consumedSpecialOperatorIndexes: next.consumedSpecialOperatorIndexes.filter((index) => !usedIndexes.has(index)) });
  }

  private nextFreeOperator(previous: PuzzleOperator): PuzzleOperator {
    const maxMagnitude = this.freeDifficulty === "EASY" ? 2 : this.freeDifficulty === "NORMAL" ? 3 : this.freeDifficulty === "HARD" ? 5 : 7;
    const candidates: PuzzleOperator[] = Array.from({ length: maxMagnitude }, (_, index) => index + 1).flatMap((value) => [-value, value]);
    // Division specials may reappear in Free once an operator is consumed.
    if (this.freeDifficulty !== "EASY") candidates.push("divide2");
    if (this.freeDifficulty === "HARD" || this.freeDifficulty === "EXPERT") candidates.push("divide3");
    const start = Math.floor(this.nextFreeRandom() * candidates.length);
    for (let offset = 0; offset < candidates.length; offset += 1) {
      const candidate = candidates[(start + offset) % candidates.length];
      if (candidate !== previous) return candidate;
    }
    return -1;
  }

  private nextFreeRandom(): number {
    this.freeRerollState = (this.freeRerollState * 1664525 + 1013904223) >>> 0;
    return this.freeRerollState / 0x1_0000_0000;
  }

  private normalizeFreeEffectSelections(value: boolean | FreeEffectSelections): FreeEffectSelections {
    return typeof value === "boolean" ? { gem: value, link: value, area: value } : { gem: !!value.gem, link: !!value.link, area: !!value.area };
  }

  zeroActiveTarget(): boolean {
    const state = this.state(); const target = this.activeTargetIndex();
    if (target === undefined || state.outerValues[target] === 0) return false;
    this.state.set({ ...state, outerValues: state.outerValues.map((value, index) => index === target ? 0 : value), targetVisualStates: state.targetVisualStates.map((value, index) => index === target ? "OFF" : value), won: state.outerValues.every((value, index) => index === target || value === 0) });
    return true;
  }
  invertActiveTarget(): boolean { return this.transformActiveTarget((value) => -value); }
  doubleActiveTarget(): boolean { return this.transformActiveTarget((value) => value * 2); }
  skipCurrentFlow(): boolean {
    const state = this.state(); const level = this.level();
    if (level.slotPhases.length < 2 || !this.engine.flows(level, state).some((flow) => flow.active)) return false;
    this.state.set({ ...state, phaseCursor: state.phaseCursor + 1, lastImpulseResults: [], lastOperationResults: [], lastGameplayEvents: [] });
    return true;
  }
  canZeroActiveTarget(): boolean { return this.activeTargetIndex() !== undefined; }
  canInvertActiveTarget(): boolean { return this.activeTargetIndex() !== undefined; }
  canDoubleActiveTarget(): boolean {
    const target = this.activeTargetIndex(); if (target === undefined) return false;
    const value = this.state().outerValues[target] * 2;
    return value >= DEFAULT_PUZZLE_NUMBER_RANGE.min && value <= DEFAULT_PUZZLE_NUMBER_RANGE.max;
  }
  canSkipCurrentFlow(): boolean { const level = this.level(); return level.slotPhases.length > 1 && this.engine.flows(level, this.state()).some((flow) => flow.active); }
  destroyFireWalls(): boolean { return this.removeBoardEffects(EffectScope.GEM, GemEffectType.FIRE); }
  destroyIceWalls(): boolean { return this.removeBoardEffects(EffectScope.GEM, GemEffectType.ICE); }
  destroyStoneWalls(): boolean { return this.removeBoardEffects(EffectScope.GEM, GemEffectType.WALL); }
  cleanseCorruption(): boolean { return this.removeBoardEffects(EffectScope.GEM, GemEffectType.CORRUPTION); }
  breakChains(): boolean { return this.removeBoardEffects(EffectScope.LINK, LinkEffectType.CHAIN); }
  canDestroyFireWalls(): boolean { return this.hasBoardEffect(EffectScope.GEM, GemEffectType.FIRE); }
  canDestroyIceWalls(): boolean { return this.hasBoardEffect(EffectScope.GEM, GemEffectType.ICE); }
  canDestroyStoneWalls(): boolean { return this.hasBoardEffect(EffectScope.GEM, GemEffectType.WALL); }
  canCleanseCorruption(): boolean { return this.hasBoardEffect(EffectScope.GEM, GemEffectType.CORRUPTION); }
  canBreakChains(): boolean { return this.hasBoardEffect(EffectScope.LINK, LinkEffectType.CHAIN); }
  private activeTargetIndex(): number | undefined { return this.engine.flows(this.level(), this.state()).find((flow) => flow.interactable)?.targetId; }
  /** Board actions remove declarative assignments; the active state is otherwise preserved. */
  private removeBoardEffects(scope: EffectScope, type: GemEffectType | LinkEffectType): boolean {
    const level = this.level(); const configuration = level.effectConfiguration; const effects = configuration?.effects ?? [];
    const remaining = effects.filter((assignment) => { const preset = EFFECT_PRESETS[assignment.preset]; return !preset || preset.scope !== scope || preset.type !== type; });
    if (remaining.length === effects.length) return false;
    this.level.set({ ...level, effectConfiguration: { ...configuration!, effects: remaining } });
    return true;
  }
  private hasBoardEffect(scope: EffectScope, type: GemEffectType | LinkEffectType): boolean {
    return (this.level().effectConfiguration?.effects ?? []).some((assignment) => { const preset = EFFECT_PRESETS[assignment.preset]; return !!preset && preset.scope === scope && preset.type === type; });
  }
  private transformActiveTarget(transform: (value: number) => number): boolean {
    const state = this.state(); const target = this.activeTargetIndex(); if (target === undefined) return false;
    const value = transform(state.outerValues[target]);
    if (value < DEFAULT_PUZZLE_NUMBER_RANGE.min || value > DEFAULT_PUZZLE_NUMBER_RANGE.max || value === 0) return false;
    this.state.set({ ...state, outerValues: state.outerValues.map((item, index) => index === target ? value : item) });
    return true;
  }
}
