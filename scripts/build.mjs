import { copyFile, mkdir, realpath, rm, stat } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLIC_FILES } from './public-files.mjs';

const root = await realpath(fileURLToPath(new URL('../', import.meta.url)));
const output = join(root, 'dist');

// Validate every source before replacing the previous build.
for (const name of PUBLIC_FILES) {
  const source = resolve(root, name);
  const rel = relative(root, source);
  if (isAbsolute(name) || !rel || rel.startsWith('..' + sep) || rel === '..' ||
      name.includes('\\') || name.split('/').some(part => !part || part === '.' || part === '..') ||
      await realpath(source) !== source || !(await stat(source)).isFile()) {
    throw new Error('Invalid public file: ' + name);
  }
}

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const name of PUBLIC_FILES) {
  const destination = join(output, name);
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(join(root, name), destination);
}
console.log('Built dist with ' + PUBLIC_FILES.size + ' public files.');
