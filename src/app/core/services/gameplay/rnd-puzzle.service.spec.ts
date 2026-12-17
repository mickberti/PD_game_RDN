import { TestBed } from '@angular/core/testing';
import { RdnPuzzleService } from "./rnd-puzzle.service";
import { ACTIVE_RDN_CATALOGUE_VERSION } from "../../game/phaser/catalogues/active-catalogue.config";
import { getRdnCatalogueRuntime } from "../../game/phaser/catalogues/catalogue.registry";
import { PuzzleEngine } from "../../game/phaser/puzzle.engine";
import { LevelDefinition } from "../../game/phaser/puzzle.types";
import { RdnCatalogueService } from "./rdn-catalogue.service";

describe("RdnPuzzleService Adventure run", () => {
  const storageKey = "rdnAdventureRun";
  const createService = () => TestBed.runInInjectionContext(() => new RdnPuzzleService());

  afterEach(() => {
    localStorage.removeItem(storageKey);
    localStorage.removeItem(`rdn-saved-run:${ACTIVE_RDN_CATALOGUE_VERSION}:free:seeded-persistent-12345`);
    localStorage.removeItem(`rdn-saved-run:${ACTIVE_RDN_CATALOGUE_VERSION}:time-attack:loader-1`);
    localStorage.removeItem("rdn-saved-run:v011:free:seeded-persistent-12345");
  });

  it("persists an Adventure run separately and restores it atomically", async () => {
    const first = createService();
    await first.load("adventure", 1);
    first.dispatch({ type: "ROTATE", direction: "CW", steps: 1 });
    first.saveAdventureRun();

    const resumed = createService();
    expect(await resumed.resumeAdventure(1)).toBeTrue();
    expect(resumed.state().rotation).toBe(1);
    expect(resumed.state().outerValues).toEqual(first.state().outerValues);
  });

  it("drops a saved run when its Adventure configuration version no longer matches", async () => {
    const service = createService();
    await service.load("adventure", 1);
    service.saveAdventureRun();
    const raw = JSON.parse(localStorage.getItem(storageKey) ?? "{}") as { levelVersion?: string };
    raw.levelVersion = "obsolete";
    localStorage.setItem(storageKey, JSON.stringify(raw));

    expect(await createService().resumeAdventure(1)).toBeFalse();
    expect(localStorage.getItem(storageKey)).toBeNull();
  });

  it("advances only the used Free queue and restores it with the saved run", async () => {
    const service = createService();
    await service.load("free", 1, "NORMAL", 12345, 4);
    const move = service.level().solutionMoves?.[0];
    expect(move).toBeDefined();
    const positions = service.level().positions;
    const rotation = service.state().rotation;
    const clockwise = ((move!.rotation - rotation) % positions + positions) % positions;
    if (clockwise) service.dispatch({ type: "ROTATE", direction: clockwise <= positions / 2 ? "CW" : "CCW", steps: clockwise <= positions / 2 ? clockwise : positions - clockwise });
    const sourceIndex = ((move!.outerIndex - service.state().rotation) % positions + positions) % positions;
    const before = service.queueStates()[sourceIndex];
    service.dispatch({ type: "IMPULSE" });
    expect(service.state().lastOperationResults.some((result) => result.valid)).toBeTrue();
    expect(service.queueStates()[sourceIndex].current).toBe(before.preview[0]);
    expect(service.queueStates()[sourceIndex].currentIndex).toBe(before.currentIndex + 1);
    service.saveCurrentRun("free", 12345, 4);
    const resumed = createService();
    await resumed.load("free", 1, "NORMAL", 12345, 4);
    expect(await resumed.restoreSavedRun("free", 1, 12345, 4)).toBeTrue();
    expect(resumed.queueStates()[sourceIndex]).toEqual(service.queueStates()[sourceIndex]);
  });

  it("does not offer an untouched Arcade run after visiting Free", async () => {
    const service = createService();
    await service.load("time-attack", 1);
    service.saveCurrentRun("time-attack");
    expect(service.hasSavedRun("time-attack", "loader-1")).toBeFalse();
    await service.load("free", 1, "NORMAL", 12345, 4);
    service.saveCurrentRun("time-attack");
    await service.load("time-attack", 1);
    expect(service.hasSavedRun("time-attack", "loader-1")).toBeFalse();
  });

  it("restores an Arcade run after an actual move with the same board and cursors", async () => {
    const service = createService();
    await service.load("time-attack", 1);
    const move = service.level().solutionMoves?.[0];
    expect(move).toBeDefined();
    const positions = service.level().positions;
    const clockwise = ((move!.rotation - service.state().rotation) % positions + positions) % positions;
    if (clockwise) service.dispatch({ type: "ROTATE", direction: clockwise <= positions / 2 ? "CW" : "CCW", steps: clockwise <= positions / 2 ? clockwise : positions - clockwise });
    service.dispatch({ type: "IMPULSE" });
    service.saveCurrentRun("time-attack");
    expect(service.hasSavedRun("time-attack", "loader-1")).toBeTrue();

    const resumed = createService();
    await resumed.load("time-attack", 1);
    expect(await resumed.restoreSavedRun("time-attack", 1)).toBeTrue();
    expect(resumed.state().outerValues).toEqual(service.state().outerValues);
    expect(resumed.queueStates()).toEqual(service.queueStates());
    expect(resumed.level()).toEqual(service.level());
  });

  it("restores the exact circular queues saved with a Free run", async () => {
    const service = createService();
    await service.load("free", 1, "NORMAL", 12345, 4);
    const level = service.level();
    expect(level.variant).toBe("persistent");
    if (level.variant !== "persistent" || !level.circularQueues) return;
    const circularQueues = level.circularQueues.map((queue) => [...queue.slice(1), queue[0]]);
    service.level.set({ ...level, circularQueues, innerValues: circularQueues.map((queue) => queue[0]) });
    service.saveCurrentRun("free", 12345, 4);

    const resumed = createService();
    await resumed.load("free", 1, "NORMAL", 12345, 4);
    expect(await resumed.restoreSavedRun("free", 1, 12345, 4)).toBeTrue();
    const restoredLevel = resumed.level();
    expect(restoredLevel.variant === "persistent" && restoredLevel.circularQueues).toEqual(circularQueues);
    expect(resumed.queueStates()).toEqual(service.queueStates());
  });

  it("ignores an Arcade load that finishes after Free has started", async () => {
    let resolveLevel!: (level: LevelDefinition) => void;
    const deferredLevel = new Promise<LevelDefinition>((resolve) => { resolveLevel = resolve; });
    TestBed.configureTestingModule({ providers: [{ provide: RdnCatalogueService, useValue: { getLevel: () => deferredLevel } }] });
    const service = createService();
    const arcadeLoad = service.load("time-attack", 1);
    await service.load("free", 1, "NORMAL", 12345, 4);
    resolveLevel({ id: "loader-1", number: 1, title: "Arcade", schemaVersion: 1, variant: "loader", positions: 4, initialRotation: 0, outerValues: [1, 2, 3, 4], queues: [[-1], [-1], [-1], [-1]], slotPhases: [[{ outerIndex: 0 }]] });
    await arcadeLoad;
    expect(service.level().id).toBe("seeded-persistent-12345");
  });

  it("keeps a v011 Free save playable with its original reroll rule", async () => {
    const level = getRdnCatalogueRuntime("v011").generateRdnPuzzle("adventure", "NORMAL", 12345, 4);
    const engine = new PuzzleEngine();
    const state = engine.apply(level, engine.createInitialState(level), { type: "ROTATE", direction: "CW", steps: 1 });
    localStorage.setItem("rdn-saved-run:v011:free:seeded-persistent-12345", JSON.stringify({ schemaVersion: 2, catalogueVersion: "v011", variant: "free", levelNumber: level.number, levelId: level.id, seed: 12345, freeSlotCount: 4, freeDifficulty: "NORMAL", freeEffectSelections: { gem: false, link: false, area: false }, freeInnerValues: level.variant === "persistent" ? level.innerValues : undefined, freeRerollState: 42, state: new PuzzleEngine().serialize(state), savedAt: Date.now() }));
    const service = createService();
    await service.load("free", 1, "NORMAL", 12345, 4);
    expect(service.hasSavedRun("free", level.id)).toBeTrue();
    expect(await service.restoreSavedRun("free", 1, 12345, 4)).toBeTrue();
    const restored = service.level();
    expect(restored.variant === "persistent" && restored.circularQueues).toBeFalsy();
    expect(service.state().rotation).toBe(state.rotation);
  });

  it("ignores a legacy untouched Arcade save left by an earlier build", async () => {
    const service = createService();
    await service.load("time-attack", 1);
    const level = service.level();
    localStorage.setItem(`rdn-saved-run:${ACTIVE_RDN_CATALOGUE_VERSION}:time-attack:${level.id}`, JSON.stringify({ schemaVersion: 2, catalogueVersion: ACTIVE_RDN_CATALOGUE_VERSION, variant: "time-attack", levelNumber: level.number, levelId: level.id, state: new PuzzleEngine().serialize(service.state()), savedAt: Date.now() }));
    expect(service.hasSavedRun("time-attack", level.id)).toBeFalse();
    expect(await service.restoreSavedRun("time-attack", level.number)).toBeFalse();
  });
});
