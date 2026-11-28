import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

function main(): void {
  const rootDir = resolve(process.env.MAKEFUN_BOT_DIR || dirname(fileURLToPath(import.meta.url)));
  const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

  mkdirSync(outDir, { recursive: true });

  const gameSrc = join(rootDir, 'game');
  const gameDst = join(outDir, 'game');
  const shotsSrc = join(rootDir, 'screenshots');
  const shotsDst = join(outDir, 'screenshots');

  if (existsSync(gameDst)) {
    rmSync(gameDst, { recursive: true, force: true });
  }
  if (existsSync(shotsDst)) {
    rmSync(shotsDst, { recursive: true, force: true });
  }

  cpSync(gameSrc, gameDst, { recursive: true });
  cpSync(shotsSrc, shotsDst, { recursive: true });

  const dossierJson = buildDossier(outDir, {
    text_max_bytes: 163_840,
    screenshots: { max: 4, max_bytes: 262_144 },
    game_max_files: 993,
    game_max_bytes: 50_331_648,
  });

  writeFileSync(join(outDir, 'dossier.json'), dossierJson);
  console.log('[GobbleDash] Packaged game/, screenshots/, and dossier.json into', outDir);
}

main();
