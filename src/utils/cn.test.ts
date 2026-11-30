import { describe, expect, it } from 'vitest';
import { cn } from './cn';

describe('cn', () => {
  it('複数のクラス名を結合できる', () => {
    expect(cn('px-4', 'py-2')).toBe('px-4 py-2');
  });

  it('競合するTailwindクラスは後続のクラスを優先してマージする', () => {
    expect(cn('px-2 text-sm', 'px-4')).toBe('text-sm px-4');
  });

  it('falsyな値を無視する', () => {
    const isHidden = false;
    expect(cn('font-bold', isHidden && 'hidden', undefined, null, 'text-base')).toBe(
      'font-bold text-base',
    );
  });
});
