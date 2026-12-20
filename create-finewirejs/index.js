#!/usr/bin/env node
import { cpSync, existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

const target = process.argv[2];
if (!target || target.startsWith('-')) fail('Usage: npm create finewirejs <project-folder>');

const dir = resolve(target);
// never write over someone's files; a freshly cloned repo (.git only) is fine
if (existsSync(dir) && readdirSync(dir).some((f) => f !== '.git')) fail(`${dir} is not empty.`);

cpSync(fileURLToPath(new URL('./template', import.meta.url)), dir, { recursive: true });
// npm drops .gitignore files from published packages, so it ships under another name
renameSync(join(dir, '_gitignore'), join(dir, '.gitignore'));

const manifest = join(dir, 'package.json');
const name = basename(dir).toLowerCase().replace(/[^a-z0-9-~._]+/g, '-').replace(/^[-._]+/, '') || 'finewire-app';
writeFileSync(manifest, readFileSync(manifest, 'utf8').replace('"finewire-app"', JSON.stringify(name)));

console.log(`
Created ${name} in ${dir}

  cd ${target}
  npm install
  npm run dev
`);
