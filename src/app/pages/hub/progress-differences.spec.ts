import { DEFAULT_GAME_PROGRESS } from '../../core/models/remote/progress.models';
import { findProgressDifferences } from './progress-differences';

describe('findProgressDifferences', () => {
  it('identifies nested unsynced values without treating save timestamps as content', () => {
    const local = {
      ...DEFAULT_GAME_PROGRESS,
      coins: 25,
      gameModeLevelStars: { adventure: { '1': 3 } },
      inventory: { actions: { invert: 2 } },
      lastUpdatedAt: '2026-12-19T10:00:00.000Z',
    };
    const cloud = {
      ...DEFAULT_GAME_PROGRESS,
      coins: 10,
      gameModeLevelStars: { adventure: { '1': 2 } },
      inventory: { actions: {} },
      lastUpdatedAt: '2026-12-19T11:00:00.000Z',
    };

    expect(findProgressDifferences(local, cloud)).toEqual([
      { path: 'coins', localValue: 25, cloudValue: 10 },
      { path: 'gameModeLevelStars.adventure.1', localValue: 3, cloudValue: 2 },
      { path: 'inventory.actions.invert', localValue: 2, cloudValue: undefined },
    ]);
  });

  it('ignores object key order', () => {
    const local = { ...DEFAULT_GAME_PROGRESS, gameModeLevels: { free: 2, adventure: 5 } };
    const cloud = { ...DEFAULT_GAME_PROGRESS, gameModeLevels: { adventure: 5, free: 2 } };
    expect(findProgressDifferences(local, cloud)).toEqual([]);
  });
});
