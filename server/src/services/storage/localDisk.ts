import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../config/env.js';

function resolveUploadRoot() {
  return path.resolve(process.cwd(), env.UPLOAD_DIR);
}

export const localDiskStorage = {
  provider: 'local',

  async put({ buffer, key }: { buffer: Buffer; key: string; mimeType?: string }) {
    const root = resolveUploadRoot();
    const targetPath = path.resolve(root, key);

    if (!targetPath.startsWith(root)) {
      throw new Error('Invalid storage key path');
    }

    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, buffer);

    const normalizedKey = key.replace(/\\/g, '/');
    return {
      storageKey: normalizedKey,
      url: `/uploads/${normalizedKey}`,
    };
  },

  async remove(storageKey: string) {
    const root = resolveUploadRoot();
    const targetPath = path.resolve(root, storageKey);
    if (!targetPath.startsWith(root)) return;

    await fs.unlink(targetPath).catch((err: NodeJS.ErrnoException) => {
      if (err.code !== 'ENOENT') throw err;
    });
  },
};
