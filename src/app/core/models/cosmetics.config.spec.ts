import { audioCosmeticId, COSMETIC_ITEMS, ownsCosmetic, purchaseCosmetic, selectedAudioPack, selectedVisualSet, visualCosmeticId } from "./cosmetics.config";
import { normalizeGameProgress, serializeGameProgress } from "./remote/progress.mapper";
import { DEFAULT_GAME_PROGRESS } from "./remote/progress.models";

describe("permanent cosmetic ownership", () => {
  it("keeps base themes available and locks legacy selections without purchases", () => {
    const progress = normalizeGameProgress({ ...DEFAULT_GAME_PROGRESS, selectedVisualSet: 3, selectedAudioPack: "tribal-deluxe" });
    expect(ownsCosmetic(progress, visualCosmeticId(1))).toBeTrue();
    expect(ownsCosmetic(progress, audioCosmeticId("dark-classic"))).toBeTrue();
    expect(selectedVisualSet(progress)).toBe(1);
    expect(selectedAudioPack(progress)).toBe("dark-classic");
    expect(selectedAudioPack({ ...progress, selectedAudioPack: "classic" })).toBe("dark-classic");
  });

  it("round-trips purchased themes and their chosen sets through progress serialization", () => {
    const purchasedShopItems = {
      "visual-set-2": { purchaseCount: 1, lastPurchasedAt: "2026-12-17T10:00:00.000Z" },
      "audio-arcane-crystal": { purchaseCount: 1, lastPurchasedAt: "2026-12-17T10:00:00.000Z" },
    };
    const progress = normalizeGameProgress({ ...DEFAULT_GAME_PROGRESS, purchasedShopItems, selectedVisualSet: 2, selectedAudioPack: "arcane-crystal" });
    const restored = normalizeGameProgress(JSON.parse(JSON.stringify(serializeGameProgress(progress))));
    expect(selectedVisualSet(restored)).toBe(2);
    expect(selectedAudioPack(restored)).toBe("arcane-crystal");
    expect(ownsCosmetic(restored, "visual-set-3")).toBeFalse();
    expect(ownsCosmetic(restored, "audio-tribal-deluxe")).toBeFalse();
  });

  it("unlocks the new packs only after purchase", () => {
    const progress = normalizeGameProgress({ ...DEFAULT_GAME_PROGRESS, coins: 35000, selectedAudioPack: "celtic-rithm" });
    expect(selectedAudioPack(progress)).toBe("dark-classic");
    const purchased = purchaseCosmetic(progress, "audio-celtic-rithm", "2026-12-21T10:00:00.000Z");
    expect(selectedAudioPack(purchased)).toBe("celtic-rithm");
    expect(purchased.coins).toBe(0);
    expect(audioCosmeticId("allegra-mix")).toBe("audio-allegra-mix");
  });

  it("offers six one-time purchases at the agreed prices", () => {
    expect(COSMETIC_ITEMS.map(({ id, price }) => [id, price])).toEqual([
      ["visual-set-2", 25000], ["visual-set-3", 35000],
      ["audio-arcane-crystal", 25000], ["audio-tribal-deluxe", 35000],
      ["audio-celtic-rithm", 35000], ["audio-allegra-mix", 35000],
    ]);
  });

  it("deducts the price once and rejects insufficient funds", () => {
    const date = "2026-12-17T10:00:00.000Z";
    const funded = normalizeGameProgress({ ...DEFAULT_GAME_PROGRESS, coins: 25000 });
    const purchased = purchaseCosmetic(funded, "visual-set-2", date);
    expect(purchased.coins).toBe(0);
    expect(ownsCosmetic(purchased, "visual-set-2")).toBeTrue();
    expect(purchaseCosmetic(purchased, "visual-set-2", date)).toBe(purchased);
    expect(purchaseCosmetic(purchased, "audio-tribal-deluxe", date)).toBe(purchased);
  });
});
