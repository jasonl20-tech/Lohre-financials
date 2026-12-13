// Database access for the scripts in this folder. The address comes from the environment variable
// DATABASE_URL, or from a file named .dev.vars that lies next to this project folder, so it can never
// be committed by accident. (Another file can be named with LOHRE_ENV_FILE.) It is never printed.
//
// The local preview reads the same file when it is started from the folder above this one:
//   ln -s <this folder>/functions functions             (once)
//   wrangler pages dev <this folder>/dist --port 8788   (after npm run build)
// It then answers as the website (http://localhost:8788), the client portal
// (http://portal.localhost:8788) and the admin area (http://admin.localhost:8788).
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDb } from '../../functions/_app/db.js';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const secretsFile = process.env.LOHRE_ENV_FILE || join(root, '..', '.dev.vars');

export function databaseUrl() {
  let url = process.env.DATABASE_URL;
  if (!url && existsSync(secretsFile)) url = readFileSync(secretsFile, 'utf8').match(/^DATABASE_URL="?([^"\n]+)"?/m)?.[1];
  if (!url) throw new Error('DATABASE_URL is not set: put it into the environment or into a .dev.vars file next to this folder.');
  return url;
}

export const connect = () => createDb(databaseUrl());
