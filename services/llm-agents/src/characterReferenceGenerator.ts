/**
 * Character Reference Generator Agent
 *
 * Generates canonical reference sheet images for characters based on their
 * visual tags. These reference images establish the visual identity and
 * are used for consistency in panel generation.
 */

import {
  getGeminiClient,
  getImageStorageService,
  type GenerateCharacterReferenceInput,
  type GenerateCharacterReferenceOutput,
} from '@comic-orchestrator/shared';
import {
  buildReferenceSheetPrompt,
  REFERENCE_NEGATIVE_PROMPT,
} from './characterVisualPromptBuilder.js';

// ============================================================================
// Agent Function
// ============================================================================

/**
 * Generate a character reference sheet image
 *
 * @param input - Character details and visual tags
 * @returns Generated reference image URL and storage path
 *
 * @example
 * ```typescript
 * const result = await generateCharacterReference({
 *   characterId: 'char-123',
 *   characterName: 'Nova',
 *   visualTags: {
 *     gender: 'female',
 *     ageRange: 'young-adult',
 *     build: 'athletic',
 *     // ... other tags
 *   }
 * });
 * console.log(result.referenceImageUrl);
 * ```
 */
export async function generateCharacterReference(
  input: GenerateCharacterReferenceInput
): Promise<GenerateCharacterReferenceOutput> {
  const client = getGeminiClient();
  const storage = getImageStorageService();

  // Build the reference sheet prompt
  const prompt = buildReferenceSheetPrompt(input.characterName, input.visualTags);

  console.log(`[CharacterRefGen] Generating reference for: ${input.characterName}`);
  console.log(`[CharacterRefGen] Prompt length: ${prompt.length} chars`);

  // Generate the image
  const result = await client.generateImage({
    prompt,
    negativePrompt: REFERENCE_NEGATIVE_PROMPT,
    aspectRatio: '16:9', // Wide aspect for reference sheet with multiple views
  });

  if (result.images.length === 0) {
    throw new Error(
      `Failed to generate reference image for character: ${input.characterName}`
    );
  }

  const image = result.images[0];
  if (!image) {
    throw new Error('No image data in generation result');
  }

  // Store the image using character reference as the "panel" ID
  const panelId = `char-ref-${input.characterId}`;
  const stored = await storage.storeImage(image.imageData, image.mimeType, {
    panelId,
    variant: 0,
  });

  console.log(`[CharacterRefGen] Stored reference image: ${stored.url}`);

  return {
    characterId: input.characterId,
    referenceImageUrl: stored.url,
    referenceImagePath: stored.storagePath,
    generationPrompt: prompt,
  };
}
