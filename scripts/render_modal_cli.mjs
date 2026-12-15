import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseModalCliArgs } from '../src/utils/modalPayloadPlanner.ts';

function runChecked(command, args, envOverride = {}) {
  const res = spawnSync(command, args, {
    stdio: 'inherit',
    shell: false,
    env: { ...process.env, ...envOverride },
  });
  if (res.error) {
    throw res.error;
  }
  if (typeof res.status === 'number' && res.status !== 0) {
    process.exit(res.status);
  }
}

function main() {
  const { sourceDir, dryRun, modalArgs } = parseModalCliArgs(process.argv.slice(2));

  if (sourceDir) {
    const resolvedSource = path.resolve(sourceDir);
    if (!fs.existsSync(resolvedSource) || !fs.statSync(resolvedSource).isDirectory()) {
      console.error(`❌ Folder episode tidak ditemukan: ${resolvedSource}`);
      process.exit(1);
    }
    console.log(`🔄 Menyiapkan manifest & junction episode: ${resolvedSource}`);
    runChecked(process.execPath, [
      '--experimental-strip-types',
      path.resolve('scripts', 'prepare_storyboard.mjs'),
      '--source',
      resolvedSource,
    ]);
  }

  const modalScript = path.resolve('scripts', 'modal_render.py');
  if (dryRun) {
    const pyBin = process.platform === 'win32' ? 'python' : 'python3';
    runChecked(pyBin, ['-B', modalScript, ...modalArgs]);
    return;
  }

  if (process.platform === 'win32') {
    runChecked('powershell', [
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      path.resolve('scripts', 'modal.ps1'),
      'run',
      modalScript,
      ...modalArgs,
    ]);
  } else {
    runChecked('modal', ['run', modalScript, ...modalArgs], { PYTHONUTF8: '1' });
  }
}

main();
