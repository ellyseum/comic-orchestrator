/**
 * Image Storage Service
 *
 * Handles storing and retrieving generated comic panel images.
 * Supports local filesystem and Google Cloud Storage backends.
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { loadImageStorageConfig, type ImageStorageConfig } from '../config.js';

// ============================================================================
// Types
// ============================================================================

export interface StoredImage {
  /** Unique filename */
  filename: string;
  /** Full URL to access the image */
  url: string;
  /** Storage path (local path or GCS object path) */
  storagePath: string;
}

export interface StoreImageOptions {
  /** Panel ID for naming the file */
  panelId: string;
  /** Variant number for regeneration tracking */
  variant?: number;
}

// ============================================================================
// Image Storage Service
// ============================================================================

export class ImageStorageService {
  private config: ImageStorageConfig;

  constructor(config?: ImageStorageConfig) {
    this.config = config ?? loadImageStorageConfig();
  }

  /**
   * Store a base64-encoded image
   */
  async storeImage(
    imageData: string,
    mimeType: string,
    options: StoreImageOptions
  ): Promise<StoredImage> {
    const extension = mimeType === 'image/png' ? 'png' : 'jpg';
    const variant = options.variant ?? 0;
    const filename = `panel_${options.panelId}_v${variant}.${extension}`;

    if (this.config.storageType === 'local') {
      return this.storeLocally(imageData, filename);
    } else {
      return this.storeToGCS(imageData, filename);
    }
  }

  /**
   * Store image to local filesystem
   */
  private async storeLocally(imageData: string, filename: string): Promise<StoredImage> {
    const storagePath = path.join(this.config.localPath, filename);

    // Ensure directory exists
    await fs.mkdir(this.config.localPath, { recursive: true });

    // Write file
    const buffer = Buffer.from(imageData, 'base64');
    await fs.writeFile(storagePath, buffer);

    return {
      filename,
      url: `${this.config.baseUrl}/${filename}`,
      storagePath,
    };
  }

  /**
   * Store image to Google Cloud Storage
   */
  private async storeToGCS(imageData: string, filename: string): Promise<StoredImage> {
    if (!this.config.gcsBucket) {
      throw new Error('GCS_IMAGE_BUCKET environment variable is required for GCS storage');
    }

    // Dynamic import to avoid requiring @google-cloud/storage when not needed
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore - Optional dependency, only needed for GCS storage
    const { Storage } = await import('@google-cloud/storage');
    const storage = new Storage();
    const bucket = storage.bucket(this.config.gcsBucket);
    const file = bucket.file(filename);

    const buffer = Buffer.from(imageData, 'base64');
    await file.save(buffer, {
      contentType: filename.endsWith('.png') ? 'image/png' : 'image/jpeg',
      metadata: {
        cacheControl: 'public, max-age=31536000',
      },
    });

    return {
      filename,
      url: `https://storage.googleapis.com/${this.config.gcsBucket}/${filename}`,
      storagePath: `gs://${this.config.gcsBucket}/${filename}`,
    };
  }

  /**
   * Delete an image from storage
   */
  async deleteImage(storagePath: string): Promise<void> {
    if (this.config.storageType === 'local') {
      await fs.unlink(storagePath).catch(() => {
        // Ignore errors if file doesn't exist
      });
    } else {
      if (!this.config.gcsBucket) return;

      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore - Optional dependency, only needed for GCS storage
      const { Storage } = await import('@google-cloud/storage');
      const storage = new Storage();
      const filename = storagePath.replace(`gs://${this.config.gcsBucket}/`, '');
      await storage.bucket(this.config.gcsBucket).file(filename).delete().catch(() => {
        // Ignore errors if file doesn't exist
      });
    }
  }

  /**
   * Check if an image exists in storage
   */
  async imageExists(storagePath: string): Promise<boolean> {
    if (this.config.storageType === 'local') {
      try {
        await fs.access(storagePath);
        return true;
      } catch {
        return false;
      }
    } else {
      if (!this.config.gcsBucket) return false;

      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore - Optional dependency, only needed for GCS storage
      const { Storage } = await import('@google-cloud/storage');
      const storage = new Storage();
      const filename = storagePath.replace(`gs://${this.config.gcsBucket}/`, '');
      const [exists] = await storage.bucket(this.config.gcsBucket).file(filename).exists();
      return exists;
    }
  }

  /**
   * Get the storage configuration
   */
  getConfig(): ImageStorageConfig {
    return { ...this.config };
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

let _storageService: ImageStorageService | null = null;

/**
 * Get or create singleton ImageStorageService instance
 */
export function getImageStorageService(config?: ImageStorageConfig): ImageStorageService {
  if (!_storageService || config) {
    _storageService = new ImageStorageService(config);
  }
  return _storageService;
}

/**
 * Reset the singleton service (useful for testing)
 */
export function resetImageStorageService(): void {
  _storageService = null;
}
