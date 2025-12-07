/**
 * Panel Image Generator Agent
 *
 * Generates comic panel images using Gemini Imagen 3
 * based on art prompts produced by the Panel Art Prompt Generator.
 *
 * @example
 * ```typescript
 * import { runPanelImageGenerator } from '@comic-orchestrator/llm-agents';
 *
 * const result = await runPanelImageGenerator({
 *   panelId: "panel-uuid-123",
 *   positivePrompt: "A heroic figure stands atop a building...",
 *   negativePrompt: "blurry, low quality, text",
 *   aspectRatio: "4:3"
 * });
 * // result.imageUrl, result.storagePath, etc.
 * ```
 */

import {
  getGeminiClient,
  getImageStorageService,
  type GenerateImageResult,
  type StoredImage,
  type GenerateImageOptions,
} from '@comic-orchestrator/shared';

// ============================================================================
// Types
// ============================================================================

export interface PanelImageGeneratorInput {
  /** Panel ID for storage naming */
  panelId: string;
  /** The main prompt describing the image to generate */
  positivePrompt: string;
  /** Elements to avoid in the generated image */
  negativePrompt?: string;
  /** Aspect ratio for the panel image */
  aspectRatio?: '1:1' | '3:4' | '4:3' | '9:16' | '16:9';
  /** Style hints for comic generation */
  styleHints?: {
    style?: string;
    colorPalette?: string;
    influences?: string[];
  };
  /** Variant number for regeneration tracking */
  variant?: number;
}

export interface PanelImageGeneratorOutput {
  /** Panel ID */
  panelId: string;
  /** Public URL to access the generated image */
  imageUrl: string;
  /** Internal storage path */
  storagePath: string;
  /** MIME type of the generated image */
  mimeType: string;
  /** Timestamp of generation */
  generatedAt: Date;
}

// ============================================================================
// Prompt Enhancement
// ============================================================================

/**
 * Comic-specific style modifiers to enhance prompts
 */
const COMIC_STYLE_MODIFIERS = [
  'comic book art style',
  'graphic novel illustration',
  'dynamic composition',
  'bold ink outlines',
  'vibrant colors',
  'professional comic book panel',
  'high quality illustration',
];

/**
 * Default elements to avoid in comic panel generation
 */
const DEFAULT_NEGATIVE_ELEMENTS = [
  'blurry',
  'low quality',
  'watermark',
  'signature',
  'text',
  'speech bubbles',
  'word balloons',
  'UI elements',
  'photograph',
  'realistic photo',
  '3D render',
  'deformed',
  'bad anatomy',
  'extra limbs',
  'cropped',
  'out of frame',
  'duplicate',
  'morbid',
  'mutilated',
];

/**
 * Enhance the art prompt with comic-specific styling
 */
function enhancePromptForComicStyle(
  basePrompt: string,
  styleHints?: PanelImageGeneratorInput['styleHints']
): string {
  const parts: string[] = [basePrompt];

  // Add comic style modifiers
  parts.push(...COMIC_STYLE_MODIFIERS);

  // Add style-specific influences
  if (styleHints?.influences?.length) {
    parts.push(`in the style of ${styleHints.influences.join(' and ')}`);
  }

  // Add color palette hint
  if (styleHints?.colorPalette) {
    parts.push(`with ${styleHints.colorPalette} color palette`);
  }

  // Add general style
  if (styleHints?.style) {
    parts.push(styleHints.style);
  }

  return parts.filter(Boolean).join(', ');
}

/**
 * Build a comprehensive negative prompt for comic panels
 */
function buildNegativePrompt(baseNegative?: string): string {
  const negatives = [...DEFAULT_NEGATIVE_ELEMENTS];

  if (baseNegative) {
    negatives.push(baseNegative);
  }

  return negatives.join(', ');
}

// ============================================================================
// Agent Function
// ============================================================================

/**
 * Generate a comic panel image using Gemini Imagen 3
 *
 * @param input - Panel details and style preferences
 * @returns Generated image details including URL and storage path
 */
export async function runPanelImageGenerator(
  input: PanelImageGeneratorInput
): Promise<PanelImageGeneratorOutput> {
  const client = getGeminiClient();
  const storage = getImageStorageService();

  // Enhance prompts for comic style
  const enhancedPrompt = enhancePromptForComicStyle(
    input.positivePrompt,
    input.styleHints
  );
  const negativePrompt = buildNegativePrompt(input.negativePrompt);

  console.log(`   🎨 Generating image for panel ${input.panelId}...`);

  // Build generation options
  const imageOptions: GenerateImageOptions = {
    prompt: enhancedPrompt,
    negativePrompt,
    aspectRatio: input.aspectRatio ?? '4:3', // Default comic panel ratio
    numberOfImages: 1,
    personGeneration: 'ALLOW_ADULT',
    safetyFilterLevel: 'BLOCK_MEDIUM_AND_ABOVE',
  };

  // Generate image using Gemini Imagen 3
  const result: GenerateImageResult = await client.generateImage(imageOptions);

  if (!result.images.length) {
    throw new Error(`No image generated for panel ${input.panelId}`);
  }

  const image = result.images[0]!;

  // Store image to configured storage backend
  const stored: StoredImage = await storage.storeImage(
    image.imageData,
    image.mimeType,
    {
      panelId: input.panelId,
      variant: input.variant ?? 0,
    }
  );

  console.log(`   ✅ Image stored: ${stored.url}`);

  return {
    panelId: input.panelId,
    imageUrl: stored.url,
    storagePath: stored.storagePath,
    mimeType: image.mimeType,
    generatedAt: new Date(),
  };
}
