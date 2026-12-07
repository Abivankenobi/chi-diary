/**
 * Utilities for formatting saved notebook entries so AI-generated summary points
 * stay at the top and genuine student-written notes appear cleanly at the bottom
 * without duplication or loss of user content.
 */

const normalizeBulletLine = (line: string): string =>
  line
    .replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

/**
 * Strips any legacy duplicated AI summary bullet lines (and an orphaned
 * "Key Takeaways:" header inserted directly above them) from `sessionNotes`,
 * leaving all genuine student-written text intact in its original order.
 */
export function extractUserWrittenNotes(
  sessionNotes: string | null | undefined,
  keyPointers: string[] | null | undefined
): string {
  const raw = (sessionNotes || '').trim();
  if (!raw) return '';

  const pointerSet = new Set(
    (keyPointers || [])
      .map((p) => normalizeBulletLine(String(p || '')))
      .filter(Boolean)
  );

  if (pointerSet.size === 0) {
    return raw;
  }

  const lines = raw.split(/\r?\n/);
  const filtered: string[] = [];
  let strippedPointerCount = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const normalized = normalizeBulletLine(line);
    const looksBulleted = /^\s*(?:[-*•]|\d+[.)])\s+/.test(line);

    if (looksBulleted && normalized && pointerSet.has(normalized)) {
      strippedPointerCount += 1;
      continue;
    }

    // If this is an orphaned "Key Takeaways:" heading injected right before stripped pointers, skip it
    if (/^\s*key takeaways:\s*$/i.test(line)) {
      const nextLine = lines[i + 1] ?? '';
      const nextNormalized = normalizeBulletLine(nextLine);
      if (/^\s*(?:[-*•]|\d+[.)])\s+/.test(nextLine) && pointerSet.has(nextNormalized)) {
        continue;
      }
    }

    filtered.push(line);
  }

  if (strippedPointerCount === 0) {
    return raw;
  }

  // Collapse excessive blank lines left behind by stripped pointer blocks
  return filtered
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
