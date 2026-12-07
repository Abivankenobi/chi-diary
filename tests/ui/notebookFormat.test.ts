import { describe, it, expect } from 'vitest';
import { extractUserWrittenNotes } from '../../lib/notebookFormat';

describe('extractUserWrittenNotes', () => {
  it('returns pure user-written notes intact in original order', () => {
    const pointers = [
      'Conservation of energy applies when net non-conservative work is zero.',
      'Power measures the rate of work done over time.',
    ];
    const notes = 'Remember to check friction signs carefully.\nCompare kinetic vs potential terms at top of ramp.';
    expect(extractUserWrittenNotes(notes, pointers)).toBe(notes);
  });

  it('strips legacy duplicated AI bullet pointers while preserving user notes', () => {
    const pointers = [
      'Conservation of energy applies when net non-conservative work is zero.',
      'Power measures the rate of work done over time.',
    ];
    const legacyNotes = [
      'My derivation for inclined plane example.',
      '',
      'Key Takeaways:',
      '• Conservation of energy applies when net non-conservative work is zero.',
      '• Power measures the rate of work done over time.',
    ].join('\n');

    expect(extractUserWrittenNotes(legacyNotes, pointers)).toBe(
      'My derivation for inclined plane example.'
    );
  });

  it('returns empty string when legacy sessionNotes contained only duplicated AI pointers', () => {
    const pointers = [
      'Conservation of energy applies when net non-conservative work is zero.',
    ];
    const legacyOnlyPointers =
      '• Conservation of energy applies when net non-conservative work is zero.';
    expect(extractUserWrittenNotes(legacyOnlyPointers, pointers)).toBe('');
  });
});
