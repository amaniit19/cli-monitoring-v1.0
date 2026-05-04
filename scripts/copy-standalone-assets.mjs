import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const standaloneDir = join(process.cwd(), '.next', 'standalone');

if (!existsSync(standaloneDir)) {
  process.exit(0);
}

const standaloneNextDir = join(standaloneDir, '.next');
mkdirSync(standaloneNextDir, { recursive: true });

const staticDir = join(process.cwd(), '.next', 'static');
if (existsSync(staticDir)) {
  cpSync(staticDir, join(standaloneNextDir, 'static'), { recursive: true });
}

const publicDir = join(process.cwd(), 'public');
if (existsSync(publicDir)) {
  cpSync(publicDir, join(standaloneDir, 'public'), { recursive: true });
}
