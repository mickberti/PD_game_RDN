import { TestBed } from '@angular/core/testing';

import { DEFAULT_GAME_PROGRESS, GameProgress } from '../../models/remote/progress.models';
import { ProgressService } from '../data/remote/progress.service';
import { LoggerService } from '../infrastructure/logging/logger.service';
import { ProgressStoreService } from './progress-store.service';

describe('ProgressStoreService conflict recovery', () => {
  const uid = 'conflict-recovery-test';
  let store: ProgressStoreService;
  let remote: jasmine.SpyObj<ProgressService>;

  beforeEach(() => {
    localStorage.removeItem(`progressSnapshot:${uid}`);
    localStorage.removeItem(`progressSync:${uid}`);
    remote = jasmine.createSpyObj<ProgressService>('ProgressService', [
      'progressSignature',
      'saveUserProgressIfUnchanged',
      'overwriteUserProgressIfUnchanged',
    ]);
    remote.progressSignature.and.callFake((progress: GameProgress) => String(progress.coins));
    TestBed.configureTestingModule({
      providers: [
        ProgressStoreService,
        { provide: ProgressService, useValue: remote },
        { provide: LoggerService, useValue: { logWarning: () => undefined, logError: () => undefined } },
      ],
    });
    store = TestBed.inject(ProgressStoreService);
    store.setRemotePersistenceContext({ enabled: true, uid });
  });

  afterEach(() => {
    store.setRemotePersistenceContext({ enabled: false, uid: null });
    localStorage.removeItem(`progressSnapshot:${uid}`);
    localStorage.removeItem(`progressSync:${uid}`);
  });

  it('uses the verified cloud snapshot after confirmation without writing local rewards to Firestore', () => {
    const initial = { ...DEFAULT_GAME_PROGRESS, coins: 10 };
    const local = { ...initial, coins: 12 };
    const cloud = { ...initial, coins: 20 };

    store.reconcileLoadedProgress(initial, true);
    store.updateProgress(local);
    store.reconcileLoadedProgress(cloud, true);
    expect(store.hasSyncConflict()).toBeTrue();

    store.useRemoteProgressAfterConflict(uid, cloud);

    expect(store.progress().coins).toBe(20);
    expect(store.hasSyncConflict()).toBeFalse();
    expect(store.hasPendingRemoteChanges()).toBeFalse();
    expect(JSON.parse(localStorage.getItem(`progressSnapshot:${uid}`) ?? '{}').coins).toBe(20);
    expect(remote.saveUserProgressIfUnchanged).not.toHaveBeenCalled();
  });

  it('keeps the local snapshot and clears the conflict only after a conditional cloud overwrite succeeds', async () => {
    const initial = { ...DEFAULT_GAME_PROGRESS, coins: 10 };
    const local = { ...initial, coins: 12 };
    const cloud = { ...initial, coins: 20 };
    remote.overwriteUserProgressIfUnchanged.and.resolveTo();
    store.reconcileLoadedProgress(initial, true);
    store.updateProgress(local);
    store.reconcileLoadedProgress(cloud, true);

    await store.useLocalProgressAfterConflict(uid, cloud, true);

    expect(remote.overwriteUserProgressIfUnchanged).toHaveBeenCalledWith(uid, jasmine.objectContaining({ coins: 12 }), cloud, true);
    expect(store.progress().coins).toBe(12);
    expect(store.hasSyncConflict()).toBeFalse();
    expect(store.hasPendingRemoteChanges()).toBeFalse();
    expect(JSON.parse(localStorage.getItem(`progressSnapshot:${uid}`) ?? '{}').coins).toBe(12);
  });

  it('preserves local progress and the conflict when cloud changed before the overwrite', async () => {
    const initial = { ...DEFAULT_GAME_PROGRESS, coins: 10 };
    const local = { ...initial, coins: 12 };
    const cloud = { ...initial, coins: 20 };
    remote.overwriteUserProgressIfUnchanged.and.rejectWith(new Error('PROGRESS_SYNC_CONFLICT'));
    store.reconcileLoadedProgress(initial, true);
    store.updateProgress(local);
    store.reconcileLoadedProgress(cloud, true);

    await expectAsync(store.useLocalProgressAfterConflict(uid, cloud, true)).toBeRejectedWithError('PROGRESS_SYNC_CONFLICT');

    expect(store.progress().coins).toBe(12);
    expect(store.hasSyncConflict()).toBeTrue();
    expect(store.hasPendingRemoteChanges()).toBeTrue();
  });
});
