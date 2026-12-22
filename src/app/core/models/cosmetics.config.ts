import type { GameProgress } from "./remote/progress.models";

export type VisualSet = 1 | 2 | 3;
export const VISUAL_SET_NAMES: Readonly<Record<VisualSet, string>> = { 1: "Bronze", 2: "Lunar", 3: "Forge" };
export type CosmeticId = "visual-set-2" | "visual-set-3" | "audio-arcane-crystal" | "audio-tribal-deluxe" | "audio-celtic-rithm" | "audio-allegra-mix";

export interface CosmeticItem {
  id: CosmeticId;
  category: "visual" | "audio";
  label: string;
  description: string;
  price: number;
  preview: string;
}

export const COSMETIC_ITEMS: readonly CosmeticItem[] = [
  { id: "visual-set-2", category: "visual", label: VISUAL_SET_NAMES[2], description: "Sfondo, anello e ingranaggio Lunar.", price: 25000, preview: "assets/game/bg/bg-set2.png" },
  { id: "visual-set-3", category: "visual", label: VISUAL_SET_NAMES[3], description: "Sfondo, anello e ingranaggio Forge.", price: 35000, preview: "assets/game/bg/bg-set3.png" },
  { id: "audio-arcane-crystal", category: "audio", label: "Arcane Crystal", description: "Tema musicale.", price: 25000, preview: "assets/game/bg/bg-set2.png" },
  { id: "audio-tribal-deluxe", category: "audio", label: "Tribal Deluxe", description: "Tema musicale.", price: 35000, preview: "assets/game/bg/bg-set3.png" },
  { id: "audio-celtic-rithm", category: "audio", label: "Celtic Rithm", description: "Tema musicale.", price: 35000, preview: "assets/game/bg/bg-set2.png" },
  { id: "audio-allegra-mix", category: "audio", label: "Allegra Mix", description: "Tema musicale.", price: 35000, preview: "assets/game/bg/bg-set3.png" },
];

export const visualCosmeticId = (set: VisualSet): CosmeticId | null => set === 2 ? "visual-set-2" : set === 3 ? "visual-set-3" : null;
export const audioCosmeticId = (packId: string): CosmeticId | null => {
  switch (packId) {
    case "arcane-crystal": return "audio-arcane-crystal";
    case "tribal-deluxe": return "audio-tribal-deluxe";
    case "celtic-rithm": return "audio-celtic-rithm";
    case "allegra-mix": return "audio-allegra-mix";
    default: return null;
  }
};

export function ownsCosmetic(progress: GameProgress, id: CosmeticId | null): boolean {
  return id === null || (progress.purchasedShopItems?.[id]?.purchaseCount ?? 0) > 0;
}

/** Deducts coins and records ownership in the same progress update. Repeated purchases leave progress unchanged. */
export function purchaseCosmetic(progress: GameProgress, id: CosmeticId, purchasedAt: string): GameProgress {
  const item = COSMETIC_ITEMS.find((candidate) => candidate.id === id);
  if (!item || ownsCosmetic(progress, id) || progress.coins < item.price) return progress;
  return {
    ...progress,
    coins: progress.coins - item.price,
    purchasedShopItems: { ...progress.purchasedShopItems, [id]: { purchaseCount: 1, lastPurchasedAt: purchasedAt } },
    lastUpdatedAt: purchasedAt,
  };
}

export function selectedVisualSet(progress: GameProgress): VisualSet {
  const set = progress.selectedVisualSet;
  return (set === 2 || set === 3) && ownsCosmetic(progress, visualCosmeticId(set)) ? set : 1;
}

export function selectedAudioPack(progress: GameProgress): string {
  const pack = progress.selectedAudioPack;
  if (pack === "dark-classic" || pack === "classic") return "dark-classic";
  return (pack === "arcane-crystal" || pack === "tribal-deluxe" || pack === "celtic-rithm" || pack === "allegra-mix")
    && ownsCosmetic(progress, audioCosmeticId(pack)) ? pack : "dark-classic";
}
