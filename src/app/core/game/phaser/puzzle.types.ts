import type { LevelEffectConfiguration } from "./effects/level-effects.types";
import type { EffectEngineEvent, EffectRuntimeState, ElementalAffinity } from "./effects/effects.models";

export type PuzzleVariant = "persistent" | "loader";
export type PuzzleDifficulty = "EASY" | "NORMAL" | "HARD" | "EXPERT";
export type RotationDirection = "CW" | "CCW";
export type PuzzleAction = { type: "ROTATE"; direction: RotationDirection; steps: number } | { type: "IMPULSE" } | { type: "UNDO" } | { type: "RESTART" };

/** A signed additive operand or a single-use special operation. */
export type PuzzleOperator = number | "divide2" | "divide3" | "zero" | "invert" | "skip";
export type SpecialPuzzleOperator = Exclude<PuzzleOperator, number>;
export type ColorId = "green" | "red" | "yellow" | "blue" | "cyan" | "purple";
/** Legacy level data used x2; it migrates safely to DIV2 and is never executed. */
export type LegacyPuzzleOperator = PuzzleOperator | "x2";
export const migrateLegacyPuzzleOperator = (operator: LegacyPuzzleOperator): PuzzleOperator => operator === "x2" ? "divide2" : operator;

export type OperationRejectedReason = "NO_OPERATOR" | "TARGET_ALREADY_RESOLVED" | "DIVIDE_BY_TWO_CONSUMED" | "DIVIDE_BY_TWO_REQUIRES_NON_ZERO_EVEN_INTEGER" | "DIVIDE_BY_THREE_CONSUMED" | "DIVIDE_BY_THREE_REQUIRES_NON_ZERO_MULTIPLE_OF_THREE" | "SPECIAL_OPERATOR_CONSUMED" | "RESULT_OUT_OF_RANGE" | "COLOR_MISMATCH" | "CHAIN_LOCKED";
export interface PuzzleNumberRange { min: number; max: number; policy: "reject"; }
/** One shared bound for every mode and every generated level. */
export const DEFAULT_PUZZLE_NUMBER_RANGE: PuzzleNumberRange = { min: -256, max: 256, policy: "reject" };
export interface OperationAttemptResult { outerIndex: number; operator: PuzzleOperator | null; valid: boolean; previousValue: number; nextValue: number; rejectedReason?: OperationRejectedReason; resourceConsumed: boolean; events: readonly ("OperationApplied" | "SpecialResourceConsumed" | "TargetReachedZero" | "OperationRejected")[]; }

export interface PuzzleSlotSolution { startValue: number; operators: PuzzleOperator[]; }
export interface PuzzleSolutionMove { outerIndex: number; rotation: number; operator: PuzzleOperator; }
export interface PuzzleCost { impulses: number; rotationSteps: number; }
export interface PuzzleSlot { outerIndex: number; phase?: number; }
export interface ImpulseResult { outerIndex: number; result: number; trend: "zero" | "closer" | "same" | "farther"; }
/** Immutable mathematical result of an impulse; Phaser only schedules its presentation. */
export interface ImpulseResolutionImpact { targetId: number; sourceId?: number; linkId?: string; previousValue: number; operation: PuzzleOperator | null; appliedValue: number; resultValue: number; generation: number; relativeImpactMs: number; }
export interface ImpulseResolutionPlan { id: string; initialValues: readonly number[]; finalValues: readonly number[]; impacts: readonly ImpulseResolutionImpact[]; effectEvents: readonly EffectEngineEvent[]; }
/** Topology is independent from mathematical validity and can therefore remain visible when blocked. */
export interface FlowState { sourceId: number; targetId: number; active: boolean; interactable: boolean; blockedReason?: OperationRejectedReason; }
/** Read-only projection of a Time Attack operator queue. */
export interface QueueState { innerIndex: number; elements: readonly PuzzleOperator[]; currentIndex: number; current: PuzzleOperator | null; preview: readonly PuzzleOperator[]; remainingCount: number; exhausted: boolean; refillRule: "none" | "circular"; }
export type TargetModifier = { type: "shield"; strength: number } | { type: "poison" } | { type: "multi-life"; lives: number } | { type: "growth"; everyImpulses: number; delta: number; label?: string; };
export interface TargetModifierState { shield: number; lives: number; }
export interface PuzzleGenerationDiagnosticContext { phase: "combination-filter" | "calibration"; stage: number; configuration: number; placement: number; variation: number; presets: readonly string[]; }
export interface PuzzleGenerationDiagnostic { code: string; count: number; first: PuzzleGenerationDiagnosticContext; last: PuzzleGenerationDiagnosticContext; }
export interface PuzzleGenerationStageStats { stage: number; configurations: number; placementVariants: number; candidateVariants: number; policyRejectedCandidates: number; evaluatedStructures: number; calibrationAttempts: number; }
export interface PuzzleGenerationTrace { stageCount: number; resolvedAt?: PuzzleGenerationDiagnosticContext; stages: readonly PuzzleGenerationStageStats[]; diagnostics: readonly PuzzleGenerationDiagnostic[]; }
export interface PuzzleGenerationMetadata { seed: number; generatorVersion: string; balanceVersion?: string; difficulty: "EASY" | "NORMAL" | "HARD" | "EXPERT"; estimatedMinimumSolutionLength: number; /** Special operators physically placed in the generated gear or its queues. */ specialOperators?: readonly SpecialPuzzleOperator[]; /** Canonical replayed solution; this is the official three-star impulse target. */ officialSolutionImpulses?: number; officialSolutionRotationSteps?: number; branchingFactor: number; featureFlags: readonly string[]; generationStats?: { elapsedMs: number; /** Actual candidate boards evaluated before the accepted solution. */ structureAttempts: number; /** Actual replay/calibration attempts evaluated before the accepted solution. */ solutionAttempts?: number; /** Legacy name retained so historical catalogues remain readable. */ calibrationAttempts: number; /** Configured board-seed budget for one fallback stage. */ structureAttemptsBeforeScaling?: number; /** Configured replay budget for one candidate board. */ solutionAttemptsBeforeScaling?: number; totalComplexity: number; failureReasons: readonly string[]; /** Detailed v009-only trace used to calibrate catalogue generation. */ trace?: PuzzleGenerationTrace; }; }
/** Authored rules for an Adventure board. They are immutable and never live in global player progress. */
export interface AdventureGameConfig {
  version: 1;
  seed: number;
  levelVersion: string;
  objectives: { readonly targetValues: readonly number[]; readonly requireAllTargetsZero: true };
  limits?: { readonly maxImpulses?: number; readonly maxRotationSteps?: number };
  enabledMechanics: readonly ("fixed-operators" | "circular-queues" | "special-inventory" | "rotation" | "impulse" | "lives" | "shield")[];
  /** Counts only one-use operators; normal numeric operators are fixed and unlimited. */
  specialInventory: Readonly<Partial<Record<SpecialPuzzleOperator, number>>>;
  lives?: number;
  shields?: number;
}
export type TargetVisualState = "ACTIVE" | "OFF";
export interface GameplayEvent { type: "OperationApplied" | "TargetReachedZero" | "TargetDeactivated"; targetId: number; impulse: number; }

export interface BaseLevelDefinition { id: string; number: number; title: string; schemaVersion: 1; variant: PuzzleVariant; positions: number; initialRotation: number; outerValues: number[]; targetColors?: readonly ColorId[]; operatorColors?: readonly ColorId[]; targetModifiers?: Readonly<Record<number, readonly TargetModifier[]>>; activeFlowCount?: number; generation?: PuzzleGenerationMetadata; slotPhases: PuzzleSlot[][]; optimalCost?: PuzzleCost; /** Score threshold calculated after effects are applied; leaves timing/solver cost unchanged. */ starCost?: PuzzleCost; tutorial?: string; solution?: PuzzleSlotSolution[]; solutionMoves?: PuzzleSolutionMove[]; /** Optional future effects; absent or disabled means unchanged gameplay. */ effectConfiguration?: LevelEffectConfiguration; }
export interface PersistentLevelDefinition extends BaseLevelDefinition { variant: "persistent"; innerValues: PuzzleOperator[]; /** New levels may rotate a separate operator queue at each gear position. */ circularQueues?: PuzzleOperator[][]; /** Elemental affinity aligned with each circular queue entry. */ circularQueueElements?: readonly (readonly (ElementalAffinity | null)[])[]; /** Optional elemental affinity for each legacy fixed gear slot. */ innerElements?: readonly (ElementalAffinity | null)[]; /** Present on authored Adventure levels; optional for isolated legacy fixtures. */ adventure?: AdventureGameConfig; }
export interface LoaderLevelDefinition extends BaseLevelDefinition { variant: "loader"; queues: PuzzleOperator[][]; /** Optional elemental affinity aligned with every queue entry. */ queueElements?: readonly (readonly (ElementalAffinity | null)[])[]; }
export type LevelDefinition = PersistentLevelDefinition | LoaderLevelDefinition;

export interface PuzzleState { levelId: string; rotation: number; rotationTurns: number; outerValues: number[]; targetVisualStates: TargetVisualState[]; modifierStates: TargetModifierState[]; queueCursors: number[]; consumedSpecialOperatorIndexes: number[]; impulses: number; phaseCursor: number; rotationSteps: number; lastImpulseResults: ImpulseResult[]; lastOperationResults: OperationAttemptResult[]; lastGameplayEvents: GameplayEvent[]; effectRuntime?: EffectRuntimeState; lastEffectEvents?: readonly EffectEngineEvent[]; history: PuzzleSnapshot[]; won: boolean; }
export interface PuzzleSnapshot { rotation: number; rotationTurns: number; outerValues: number[]; targetVisualStates?: TargetVisualState[]; modifierStates?: TargetModifierState[]; queueCursors: number[]; consumedSpecialOperatorIndexes?: number[]; impulses: number; phaseCursor: number; rotationSteps: number; lastImpulseResults: ImpulseResult[]; lastOperationResults?: OperationAttemptResult[]; lastGameplayEvents?: GameplayEvent[]; effectRuntime?: EffectRuntimeState; lastEffectEvents?: readonly EffectEngineEvent[]; won: boolean; }
export interface AlignmentPreview { slot: PuzzleSlot; innerIndex: number; innerValue: PuzzleOperator | null; innerElement: ElementalAffinity | null; outerValue: number; result: number; active: boolean; rejectedReason?: OperationRejectedReason; trend: "zero" | "closer" | "same" | "farther"; }
