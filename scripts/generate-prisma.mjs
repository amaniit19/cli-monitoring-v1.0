import { spawnSync } from 'node:child_process';

const databaseUrl = process.env.DATABASE_URL || '';
const isPostgresUrl = databaseUrl.startsWith('postgresql://') || databaseUrl.startsWith('postgres://');
const isVercel = process.env.VERCEL === '1';

const schema = isVercel || isPostgresUrl
  ? 'prisma/schema.postgresql.prisma'
  : 'prisma/schema.prisma';

const command = process.platform === 'win32' ? 'npx.cmd' : 'npx';

const result = spawnSync(
  command,
  ['prisma', 'generate', '--schema', schema],
  {
    stdio: 'inherit',
  }
);

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}
