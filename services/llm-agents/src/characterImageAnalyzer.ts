/**
 * Character Image Analyzer Agent
 *
 * Analyzes a generated character reference image and extracts a detailed,
 * canonical description that can be used for consistent image generation.
 *
 * This uses Gemini's vision capabilities to "see" what was actually generated
 * and produce a description that matches the specific visual details.
 */

import {
  getGeminiClient,
  type AnalyzeCharacterImageInput,
  type AnalyzeCharacterImageOutput,
} from '@comic-orchestrator/shared';

// ============================================================================
// System Prompt
// ============================================================================

const IMAGE_ANALYSIS_SYSTEM_PROMPT = `
You are a visual analysis expert for comic book character design. Your task is to analyze a character reference sheet image and extract an extremely detailed, precise visual description.

This description will be used to maintain character consistency across multiple AI-generated comic panels. Therefore, you must be:
1. EXTREMELY SPECIFIC about every visual detail
2. Use precise descriptive language that an image generation AI can interpret
3. Note exact colors, proportions, and distinctive features
4. Describe the costume/clothing in complete detail

Your analysis must include:

FACE DETAILS:
- Exact face shape and structure
- Eye color, shape, and any distinctive qualities
- Nose shape and size
- Lip shape and expression tendency
- Eyebrow shape and color
- Any facial hair with exact style
- Skin tone with precise description
- Any marks, scars, or distinctive features

HAIR:
- Exact color (be specific: not just "brown" but "dark chestnut brown")
- Style and length
- Texture (straight, wavy, curly)
- Any highlights or color variations
- How it frames the face

BODY:
- Build and proportions
- Height impression
- Posture tendencies
- Any visible musculature or body type indicators

COSTUME/CLOTHING:
- Every piece of clothing/armor visible
- Exact colors of each element
- Materials/textures apparent
- Logos, symbols, or patterns
- Accessories (belts, gloves, boots, jewelry, etc.)

DISTINCTIVE FEATURES:
- Anything unique that must be preserved
- Scars, tattoos, cybernetics, unusual features
- Signature visual elements

OUTPUT FORMAT:
Return a JSON object with:
{
  "detailedDescription": "A single paragraph (200-400 words) with complete visual description",
  "canonicalPromptPrefix": "A concise but complete prompt prefix (max 150 words) for use in panel generation. Start with the character description, no preamble.",
  "visualAnchors": {
    "face": "Concise face description (1-2 sentences)",
    "hair": "Concise hair description (1-2 sentences)", 
    "body": "Concise body type description (1-2 sentences)",
    "costume": "Concise costume description (1-2 sentences)",
    "distinctiveFeatures": ["feature1", "feature2", ...]
  }
}

Be thorough and precise. This description is the foundation for all future images of this character.
`;

// ============================================================================
// Agent Function
// ============================================================================

/**
 * Analyze a character reference image and extract detailed visual description
 *
 * @param input - Image data and character context
 * @returns Detailed visual analysis with canonical prompt prefix
 *
 * @example
 * ```typescript
 * const analysis = await analyzeCharacterImage({
 *   imageData: 'base64...',
 *   mimeType: 'image/png',
 *   characterName: 'Nova'
 * });
 * console.log(analysis.canonicalPromptPrefix);
 * ```
 */
export async function analyzeCharacterImage(
  input: AnalyzeCharacterImageInput
): Promise<AnalyzeCharacterImageOutput> {
  const client = getGeminiClient();

  console.log(
    `[CharacterAnalyzer] Analyzing reference image for: ${input.characterName}`
  );

  const userMessage = `
Analyze this character reference sheet for "${input.characterName}".

Extract a complete, detailed visual description that can be used to generate consistent images of this character in future comic panels.

Be extremely specific and precise. The description you provide will be the canonical visual reference for this character.
`.trim();

  // Use Gemini's vision capability with the image
  const result = await client.generateJsonWithImage<AnalyzeCharacterImageOutput>({
    systemPrompt: IMAGE_ANALYSIS_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userMessage }],
    image: {
      data: input.imageData,
      mimeType: input.mimeType,
    },
    temperature: 0.3, // Lower temperature for more consistent analysis
  });

  console.log(
    `[CharacterAnalyzer] Extracted description length: ${result.detailedDescription.length} chars`
  );
  console.log(
    `[CharacterAnalyzer] Canonical prefix: ${result.canonicalPromptPrefix.substring(0, 100)}...`
  );

  return result;
}

/**
 * Fetch an image from a URL and prepare it for analysis
 */
export async function fetchImageForAnalysis(
  imageUrl: string
): Promise<{ imageData: string; mimeType: string }> {
  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch image: ${response.statusText}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const imageData = Buffer.from(arrayBuffer).toString('base64');
  const mimeType = response.headers.get('content-type') ?? 'image/png';

  return { imageData, mimeType };
}
