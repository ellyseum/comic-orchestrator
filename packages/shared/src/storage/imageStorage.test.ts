/**
 * ImageStorageService Unit Tests
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fs from 'fs/promises';
import * as path from 'path';
import { ImageStorageService } from './imageStorage.js';
import type { ImageStorageConfig } from '../config.js';

// Mock fs/promises
vi.mock('fs/promises');

describe('ImageStorageService', () => {
  const mockConfig: ImageStorageConfig = {
    storageType: 'local',
    localPath: './test-images',
    baseUrl: 'http://localhost:3000/images',
  };

  let service: ImageStorageService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new ImageStorageService(mockConfig);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('storeImage', () => {
    it('should store a PNG image locally', async () => {
      const imageData = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
      const mimeType = 'image/png';
      const panelId = 'test-panel-123';

      vi.mocked(fs.mkdir).mockResolvedValue(undefined);
      vi.mocked(fs.writeFile).mockResolvedValue(undefined);

      const result = await service.storeImage(imageData, mimeType, { panelId });

      expect(result.filename).toBe('panel_test-panel-123_v0.png');
      expect(result.url).toBe('http://localhost:3000/images/panel_test-panel-123_v0.png');
      expect(result.storagePath).toBe(path.join('./test-images', 'panel_test-panel-123_v0.png'));
      expect(fs.mkdir).toHaveBeenCalledWith('./test-images', { recursive: true });
      expect(fs.writeFile).toHaveBeenCalled();
    });

    it('should store a JPEG image locally', async () => {
      const imageData = '/9j/4AAQSkZJRg==';
      const mimeType = 'image/jpeg';
      const panelId = 'test-panel-456';

      vi.mocked(fs.mkdir).mockResolvedValue(undefined);
      vi.mocked(fs.writeFile).mockResolvedValue(undefined);

      const result = await service.storeImage(imageData, mimeType, { panelId });

      expect(result.filename).toBe('panel_test-panel-456_v0.jpg');
      expect(result.url).toBe('http://localhost:3000/images/panel_test-panel-456_v0.jpg');
    });

    it('should handle variant numbers for regeneration', async () => {
      const imageData = 'test-base64';
      const mimeType = 'image/png';
      const panelId = 'test-panel-789';

      vi.mocked(fs.mkdir).mockResolvedValue(undefined);
      vi.mocked(fs.writeFile).mockResolvedValue(undefined);

      const result = await service.storeImage(imageData, mimeType, { panelId, variant: 3 });

      expect(result.filename).toBe('panel_test-panel-789_v3.png');
    });
  });

  describe('deleteImage', () => {
    it('should delete a local image', async () => {
      vi.mocked(fs.unlink).mockResolvedValue(undefined);

      await service.deleteImage('./test-images/panel_test.png');

      expect(fs.unlink).toHaveBeenCalledWith('./test-images/panel_test.png');
    });

    it('should not throw if file does not exist', async () => {
      vi.mocked(fs.unlink).mockRejectedValue(new Error('ENOENT'));

      await expect(service.deleteImage('./test-images/nonexistent.png')).resolves.not.toThrow();
    });
  });

  describe('imageExists', () => {
    it('should return true if image exists', async () => {
      vi.mocked(fs.access).mockResolvedValue(undefined);

      const exists = await service.imageExists('./test-images/panel_test.png');

      expect(exists).toBe(true);
    });

    it('should return false if image does not exist', async () => {
      vi.mocked(fs.access).mockRejectedValue(new Error('ENOENT'));

      const exists = await service.imageExists('./test-images/nonexistent.png');

      expect(exists).toBe(false);
    });
  });

  describe('getConfig', () => {
    it('should return a copy of the config', () => {
      const config = service.getConfig();

      expect(config).toEqual(mockConfig);
      expect(config).not.toBe(mockConfig); // Should be a copy
    });
  });
});
