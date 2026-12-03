// Private JSON storage for registrations, always under STORAGE_PREFIX.
// On Vercel: a private Vercel Blob store (BLOB_READ_WRITE_TOKEN).
// On a developer machine without that token: files in .data/ (ignored by Git).
import { put, get } from '@vercel/blob';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { STORAGE_PREFIX, env, onVercel } from './config.js';

const LOCAL_ROOT = path.resolve(process.cwd(), '.data');

function mode() {
  if (env('BLOB_READ_WRITE_TOKEN')) return 'blob';
  if (onVercel()) throw new Error('BLOB_READ_WRITE_TOKEN is not set');
  return 'local';
}

function fullPath(relative) {
  const clean = String(relative).replace(/^\/+/, '');
  if (clean.includes('..')) throw new Error('Invalid storage path');
  return STORAGE_PREFIX + clean;
}

export async function readJson(relative) {
  const key = fullPath(relative);
  try {
    if (mode() === 'blob') {
      const result = await get(key, { access: 'private', useCache: false, token: env('BLOB_READ_WRITE_TOKEN') });
      if (!result) return null;
      return JSON.parse(await new Response(result.stream).text());
    }
    return JSON.parse(await readFile(path.join(LOCAL_ROOT, key), 'utf8'));
  } catch (err) {
    if (err?.code === 'ENOENT' || err?.name === 'BlobNotFoundError') return null;
    throw err;
  }
}

export async function writeJson(relative, data) {
  const key = fullPath(relative);
  const body = JSON.stringify(data, null, 2);
  if (mode() === 'blob') {
    await put(key, body, {
      access: 'private',
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: true,
      token: env('BLOB_READ_WRITE_TOKEN'),
    });
    return key;
  }
  const file = path.join(LOCAL_ROOT, key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body);
  return key;
}

export const storageMode = () => mode();
