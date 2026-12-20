import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// The docs site's Markdown engine ignores a fence such as ```ts ignore, which
// turns the code and everything after it into loose text.
test.each(readdirSync('docs/wiki'))('%s has only well-formed code fences', (file) => {
  const fences = readFileSync(`docs/wiki/${file}`, 'utf8').match(/^```.*$/gm) ?? [];
  expect(fences.filter((f) => !/^```[\w-]*$/.test(f))).toEqual([]);
  expect(fences.length % 2).toBe(0);
});
