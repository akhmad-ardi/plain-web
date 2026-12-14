export const POSITION_STEP = 1024;
export const REBALANCE_EPSILON = 0.000001;

export interface MovePositionResult {
  position: number;
  needsRebalance: boolean;
}

/**
 * Menghitung posisi baru di bagian paling bawah kolom: max + 1024.
 */
export function getNextAppendPosition(positions: readonly number[]): number {
  if (positions.length === 0) {
    return POSITION_STEP;
  }
  const maxPos = Math.max(...positions);
  return maxPos + POSITION_STEP;
}

/**
 * Menghitung posisi pecahan baru berdasarkan kartu tetangga (after_id di atas, before_id di bawah)
 * serta mendeteksi apakah selisih posisi menyentuh ambang batas rebalance (< 0.000001).
 */
export function calculateMovePosition(
  afterPosition: number | null,
  beforePosition: number | null,
): MovePositionResult {
  if (afterPosition === null && beforePosition === null) {
    return { position: POSITION_STEP, needsRebalance: false };
  }

  if (afterPosition === null && beforePosition !== null) {
    const position = beforePosition / 2;
    const needsRebalance =
      position < REBALANCE_EPSILON ||
      Math.abs(beforePosition - position) < REBALANCE_EPSILON;
    return { position, needsRebalance };
  }

  if (afterPosition !== null && beforePosition === null) {
    return {
      position: afterPosition + POSITION_STEP,
      needsRebalance: false,
    };
  }

  if (afterPosition !== null && beforePosition !== null) {
    const gap = Math.abs(beforePosition - afterPosition);
    const position = (afterPosition + beforePosition) / 2;
    const needsRebalance =
      gap < REBALANCE_EPSILON ||
      position === afterPosition ||
      position === beforePosition;
    return { position, needsRebalance };
  }

  return { position: POSITION_STEP, needsRebalance: false };
}

/**
 * Menyusun ulang posisi seluruh kartu dalam satu kolom menjadi kelipatan 1024 (1024, 2048, ...).
 */
export function rebalanceColumnTasks<T extends { position: number }>(
  orderedTasks: readonly T[],
): T[] {
  return orderedTasks.map((task, index) => ({
    ...task,
    position: (index + 1) * POSITION_STEP,
  }));
}
