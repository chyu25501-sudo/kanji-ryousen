export type GradeResult = 'correct' | 'incorrect';

export function isGradeResult(value: unknown): value is GradeResult {
  return value === 'correct' || value === 'incorrect';
}
