/**
 * 60-Second Quickstart Demo Runner (`npm run demo`).
 * Menyiapkan `examples/demo-episode/` lalu langsung meluncurkan Remotion Studio.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEMO_DIR = path.join(REPO_ROOT, 'examples', 'demo-episode');

function runOrExit(command, args, opts = {}) {
  const res = spawnSync(command, args, {
    cwd: REPO_ROOT,
    stdio: 'inherit',
    ...opts,
  });
  if (res.error) {
    console.error(`❌ Gagal menjalankan ${command}:`, res.error.message);
    process.exit(1);
  }
  if (typeof res.status === 'number' && res.status !== 0) {
    process.exit(res.status);
  }
}

function main() {
  const prepareOnly = process.argv.includes('--prepare-only');

  console.log('====================================================');
  console.log('🎬 INTISARI REMOTION STUDIO — 60-SECOND DEMO');
  console.log('====================================================');
  console.log(`📂 Menyiapkan episode demo: ${DEMO_DIR}`);

  runOrExit(process.execPath, [
    '--experimental-strip-types',
    path.join(REPO_ROOT, 'scripts', 'prepare_storyboard.mjs'),
    '--source',
    DEMO_DIR,
  ]);

  if (prepareOnly) {
    console.log('✅ Demo episode siap (--prepare-only). Jalankan `npm run start` untuk membuka Studio.');
    return;
  }

  console.log('\n🚀 Membuka Remotion Studio di http://localhost:3000 ...');
  const isWin = process.platform === 'win32';
  const npmCmd = isWin ? 'npm.cmd' : 'npm';
  runOrExit(npmCmd, ['run', 'start'], { shell: isWin });
}

main();
