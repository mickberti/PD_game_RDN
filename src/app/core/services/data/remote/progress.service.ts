import { Injectable, inject } from '@angular/core';
import { Firestore, doc, getDocFromServer, runTransaction, setDoc } from '@angular/fire/firestore';
import { LoggerService } from '../../infrastructure/logging/logger.service';
import { DEFAULT_GAME_PROGRESS, GameProgress } from '../../../models/remote/progress.models';
import { normalizeGameProgress, serializeGameProgress } from '../../../models/remote/progress.mapper';



@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly firestore = inject(Firestore);
  private readonly logger = inject(LoggerService);

  async loadUserProgress(uid: string): Promise<GameProgress> {
	return (await this.loadUserProgressPreview(uid)).progress;
  }

  async loadUserProgressPreview(uid: string): Promise<{ progress: GameProgress; exists: boolean }> {
	this.logger.logDebug('[ProgressService] : Loading user progress');
	
    const ref = doc(this.firestore, `users/${uid}/private/progress`);
    const snapshot = await getDocFromServer(ref);

	this.logger.logDebug('[ProgressService] : User progress load completed');
	
    if (!snapshot.exists()) {
	  this.logger.logWarning('[ProgressService] : Progress document does not exist for user, using default progress');    
	  return { progress: normalizeGameProgress(DEFAULT_GAME_PROGRESS), exists: false };
    }

    return { progress: normalizeGameProgress(snapshot.data() as Partial<GameProgress>), exists: true };
  }

  async overwriteUserProgressIfUnchanged(
    uid: string,
    progress: GameProgress,
    expectedRemote: GameProgress,
    expectedExists: boolean,
  ): Promise<void> {
    const ref = doc(this.firestore, `users/${uid}/private/progress`);
    await runTransaction(this.firestore, async (transaction) => {
      const current = await transaction.get(ref);
      const remote = current.exists()
        ? normalizeGameProgress(current.data() as Partial<GameProgress>)
        : normalizeGameProgress(DEFAULT_GAME_PROGRESS);
      if (current.exists() !== expectedExists
        || this.progressSignature(remote) !== this.progressSignature(expectedRemote)
        || remote.lastUpdatedAt !== expectedRemote.lastUpdatedAt) {
        throw new Error('PROGRESS_SYNC_CONFLICT');
      }

      transaction.set(ref, {
        ...serializeGameProgress(progress),
        lastUpdatedAt: new Date().toISOString(),
      });
    });
  }

  async saveUserProgressIfUnchanged(
    uid: string,
    progress: GameProgress,
    expectedSignature: string,
  ): Promise<void> {
    const ref = doc(this.firestore, `users/${uid}/private/progress`);
    await runTransaction(this.firestore, async (transaction) => {
      const current = await transaction.get(ref);
      const remote = current.exists()
        ? normalizeGameProgress(current.data() as Partial<GameProgress>)
        : normalizeGameProgress(DEFAULT_GAME_PROGRESS);
      if (this.progressSignature(remote) !== expectedSignature) {
        throw new Error('PROGRESS_SYNC_CONFLICT');
      }

      transaction.set(ref, {
        ...serializeGameProgress(progress),
        lastUpdatedAt: new Date().toISOString(),
      }, { merge: true });
    });
  }

  progressSignature(progress: GameProgress): string {
    const content = Object.fromEntries(
      Object.entries(serializeGameProgress(progress)).filter(([key]) => key !== 'lastUpdatedAt'),
    );
    return JSON.stringify(this.sortedValue(content));
  }

  normalizePersistedSignature(signature: string): string | null {
    try {
      return JSON.stringify(this.sortedValue(JSON.parse(signature) as unknown));
    } catch {
      return null;
    }
  }

  private sortedValue(value: unknown): unknown {
    if (Array.isArray(value)) {
      return value.map((item) => this.sortedValue(item));
    }
    if (value !== null && typeof value === 'object') {
      const sortedEntries = Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
        .map(([key, item]) => [key, this.sortedValue(item)] as const);
      return Object.fromEntries(sortedEntries);
    }
    return value;
  }

  async resetUserProgress(uid: string, progress: GameProgress): Promise<void> {
	this.logger.logDebug('[ProgressService] : Resetting user progress');
    const ref = doc(this.firestore, `users/${uid}/private/progress`);

    await setDoc(ref, {
      ...serializeGameProgress(progress),
      lastUpdatedAt: new Date().toISOString()
    }, { merge: false });
  }
}
