import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';

const cli = join(process.cwd(), 'create-finewirejs/index.js');
const create = (cwd: string, ...args: string[]) =>
  execFileSync('node', [cli, ...args], { cwd, stdio: 'pipe' }).toString();
const temp = () => mkdtempSync(join(tmpdir(), 'finewire-'));

test('scaffolds a project named after its folder', () => {
  const cwd = temp();
  expect(create(cwd, 'My App')).toContain('npm run dev');
  const dir = join(cwd, 'My App');
  for (const file of ['.gitignore', 'index.html', 'tsconfig.json', 'src/main.ts', 'src/routes/(auth)/guard.ts']) {
    expect(existsSync(join(dir, file)), file).toBe(true);
  }
  expect(JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).name).toBe('my-app');
});

test('refuses a folder that has files, and a missing name', () => {
  const cwd = temp();
  writeFileSync(join(cwd, 'keep.txt'), 'mine');
  expect(() => create(cwd, '.')).toThrow('not empty');
  expect(() => create(cwd)).toThrow('Usage');
  expect(readFileSync(join(cwd, 'keep.txt'), 'utf8')).toBe('mine');
});
