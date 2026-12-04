import { describe, expect, it } from 'vitest';
import { formatDurationMilliseconds, formatDurationSeconds } from './Format';

describe('duration formatting utilities', () => {
  it('formats seconds and milliseconds consistently', () => {
    expect(formatDurationSeconds(61.9)).toBe('1:01');
    expect(formatDurationMilliseconds(61_900)).toBe('1:01');
  });

  it.each([null, undefined, Number.NaN, Number.POSITIVE_INFINITY, -1])(
    'returns a placeholder for invalid seconds: %s',
    (duration) => {
      expect(formatDurationSeconds(duration)).toBe('--:--');
    },
  );
});
