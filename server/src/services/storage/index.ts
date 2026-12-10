import { localDiskStorage } from './localDisk.js';

/**
 * Storage abstraction so Cloudinary/S3 can replace local disk via env.STORAGE_DRIVER.
 */
export function getStorageAdapter() {
  return localDiskStorage;
}
