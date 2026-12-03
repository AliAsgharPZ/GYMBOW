import { copyFile, mkdir, access } from 'node:fs/promises';
import { join } from 'node:path';

const sourceDir = join(process.cwd(), 'node_modules', 'open-anatomy-3d', 'models');
const targetDir = join(process.cwd(), 'public', 'models');
const models = ['anatomy-male.glb', 'anatomy-female.glb'];

await mkdir(targetDir, { recursive: true });
for (const model of models) {
  const source = join(sourceDir, model);
  const target = join(targetDir, model);
  await access(source);
  await copyFile(source, target);
  console.log(`Bundled ${model} for offline anatomy viewing.`);
}
