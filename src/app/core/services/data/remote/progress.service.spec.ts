import { TestBed } from '@angular/core/testing';
import { Firestore } from '@angular/fire/firestore';

import { DEFAULT_GAME_PROGRESS, GameProgress } from '../../../models/remote/progress.models';
import { LoggerService } from '../../infrastructure/logging/logger.service';
import { ProgressService } from './progress.service';

describe('ProgressService signatures', () => {
  let service: ProgressService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ProgressService,
        { provide: Firestore, useValue: {} },
        { provide: LoggerService, useValue: {} },
      ],
    });
    service = TestBed.inject(ProgressService);
  });

  it('recognizes the same progress when Firestore returns nested map keys in a different order', () => {
    const first: GameProgress = {
      ...DEFAULT_GAME_PROGRESS,
      activatedEvents: {
        eventB: { activatedAt: '2026-12-15T10:00:00.000Z' },
        eventA: { activatedAt: '2026-12-15T09:00:00.000Z' },
      },
      gameModeLevels: { free: 2, adventure: 5 },
    };
    const second: GameProgress = {
      ...first,
      activatedEvents: {
        eventA: { activatedAt: '2026-12-15T09:00:00.000Z' },
        eventB: { activatedAt: '2026-12-15T10:00:00.000Z' },
      },
      gameModeLevels: { adventure: 5, free: 2 },
      lastUpdatedAt: '2026-12-15T11:00:00.000Z',
    };

    expect(service.progressSignature(first)).toBe(service.progressSignature(second));
    expect(service.progressSignature({ ...second, coins: 1 })).not.toBe(service.progressSignature(first));
  });

  it('canonicalizes a baseline saved by the previous version', () => {
    const progress: GameProgress = {
      ...DEFAULT_GAME_PROGRESS,
      gameModeLevels: { free: 2, adventure: 5 },
    };
    const content = Object.fromEntries(
      Object.entries(progress).filter(([key]) => key !== 'lastUpdatedAt'),
    );
    const previousSignature = JSON.stringify(content);

    expect(service.normalizePersistedSignature(previousSignature)).toBe(service.progressSignature(progress));
  });
});
