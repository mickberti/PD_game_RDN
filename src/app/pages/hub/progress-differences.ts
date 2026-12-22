import { GameProgress } from '../../core/models/remote/progress.models';
import { serializeGameProgress } from '../../core/models/remote/progress.mapper';

export interface ProgressDifference {
  path: string;
  localValue: unknown;
  cloudValue: unknown;
}

/** Compares the same progress content used by cloud conflict detection. */
export function findProgressDifferences(local: GameProgress, cloud: GameProgress): ProgressDifference[] {
  const content = (progress: GameProgress): Record<string, unknown> => Object.fromEntries(
    Object.entries(serializeGameProgress(progress)).filter(([key]) => key !== 'lastUpdatedAt'),
  );
  const differences: ProgressDifference[] = [];

  const isRecord = (value: unknown): value is Record<string, unknown> =>
    value !== null && typeof value === 'object' && !Array.isArray(value);

  const compare = (path: string, localValue: unknown, cloudValue: unknown): void => {
    if (isRecord(localValue) && isRecord(cloudValue)) {
      const keys = new Set([...Object.keys(localValue), ...Object.keys(cloudValue)]);
      for (const key of [...keys].sort()) {
        compare(path ? `${path}.${key}` : key, localValue[key], cloudValue[key]);
      }
      return;
    }

    if (Array.isArray(localValue) && Array.isArray(cloudValue)) {
      for (let index = 0; index < Math.max(localValue.length, cloudValue.length); index += 1) {
        compare(`${path}[${index}]`, localValue[index], cloudValue[index]);
      }
      return;
    }

    if (localValue !== cloudValue) {
      differences.push({ path, localValue, cloudValue });
    }
  };

  compare('', content(local), content(cloud));
  return differences;
}
