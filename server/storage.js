// Private JSON storage for registrations, always under STORAGE_PREFIX.
// On Vercel: a private Vercel Blob store (BLOB_READ_WRITE_TOKEN).
// On a developer machine without that token: files in .data/ (ignored by Git).
import { put, get, list } from '@vercel/blob';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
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

// Every registration record (one .json per email), skipping the _guard/ counters.
export async function listRegistrations() {
  const out = [];
  const keep = (key) => key.endsWith('.json') && !key.slice(STORAGE_PREFIX.length).startsWith('_guard/');
  const parse = (text) => {
    try { return JSON.parse(text); } catch { return null; }
  };

  if (mode() === 'blob') {
    const token = env('BLOB_READ_WRITE_TOKEN');
    const keys = [];
    let cursor;
    do {
      const page = await list({ prefix: STORAGE_PREFIX, cursor, limit: 1000, token });
      for (const b of page.blobs) if (keep(b.pathname)) keys.push(b.pathname);
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    for (let i = 0; i < keys.length; i += 10) {
      const batch = await Promise.all(
        keys.slice(i, i + 10).map(async (key) => {
          const result = await get(key, { access: 'private', useCache: false, token });
          return result ? parse(await new Response(result.stream).text()) : null;
        }),
      );
      out.push(...batch.filter(Boolean));
    }
    return out;
  }

  const root = path.join(LOCAL_ROOT, STORAGE_PREFIX);
  const walk = async (dir) => {
    let entries;
    try { entries = await readdir(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) await walk(full);
      else if (keep(STORAGE_PREFIX + path.relative(root, full).split(path.sep).join('/'))) {
        const rec = parse(await readFile(full, 'utf8'));
        if (rec) out.push(rec);
      }
    }
  };
  await walk(root);
  return out;
}

export const storageMode = () => mode();
