/**
 * Character Visual Prompt Builder
 *
 * Converts visual tags into consistent, detailed prompts for image generation.
 */

import type {
  CharacterVisualTags,
  AgeRange,
  Build,
  Height,
  ArtStyle,
  SkinTone,
} from '@comic-orchestrator/shared';

// ============================================================================
// Descriptor Mappings
// ============================================================================

const AGE_DESCRIPTORS: Record<AgeRange, string> = {
  child: 'a young child (around 10 years old)',
  teenager: 'a teenage',
  'young-adult': 'a young adult in their early 20s',
  adult: 'an adult in their 30s',
  'middle-aged': 'a middle-aged adult in their 50s',
  elderly: 'an elderly person in their 70s',
};

const BUILD_DESCRIPTORS: Record<Build, string> = {
  slim: 'slim, lean',
  athletic: 'athletic, toned',
  muscular: 'muscular, well-built',
  stocky: 'stocky, broad-shouldered',
  heavyset: 'heavyset, large-framed',
  average: 'average build',
  lanky: 'lanky, long-limbed',
  petite: 'petite, small-framed',
};

const HEIGHT_DESCRIPTORS: Record<Height, string> = {
  'very-short': 'very short',
  short: 'short',
  average: 'average height',
  tall: 'tall',
  'very-tall': 'very tall, imposing height',
};

const ART_STYLE_PROMPTS: Record<ArtStyle, string> = {
  'american-comic':
    'American comic book style, bold lines, dynamic shading, Marvel/DC inspired',
  manga: 'Japanese manga style, clean lines, expressive features, anime-influenced',
  'european-bd': 'European bande dessinée style, detailed linework, Moebius-inspired',
  'indie-comic': 'indie comic style, unique artistic interpretation, alternative comics',
  noir: 'noir comic style, high contrast, heavy shadows, dramatic lighting',
  cartoon: 'animated cartoon style, stylized, expressive, clean shapes',
  realistic: 'realistic comic style, detailed anatomy, lifelike rendering',
  'semi-realistic': 'semi-realistic comic style, balanced stylization and realism',
  'cel-shaded': 'cel-shaded style, flat colors, anime-influenced shading',
  watercolor: 'watercolor comic style, painted textures, soft edges',
  sketch: 'sketch style, rough pencil lines, artistic draftsmanship',
};

const SKIN_TONE_DESCRIPTORS: Record<SkinTone, string> = {
  pale: 'very pale, porcelain skin',
  fair: 'fair skin with light complexion',
  light: 'light skin tone',
  medium: 'medium skin tone',
  olive: 'olive complexion',
  tan: 'tanned skin',
  brown: 'brown skin',
  'dark-brown': 'dark brown skin',
  deep: 'deep, rich dark skin',
};

// ============================================================================
// Prompt Builder Functions
// ============================================================================

/**
 * Build a detailed physical description from tags
 */
export function buildPhysicalDescription(tags: CharacterVisualTags): string {
  const parts: string[] = [];

  // Age and gender
  parts.push(`${AGE_DESCRIPTORS[tags.ageRange]} ${tags.gender}`);

  // Build and height
  parts.push(`${BUILD_DESCRIPTORS[tags.build]}, ${HEIGHT_DESCRIPTORS[tags.height]}`);

  // Skin
  parts.push(SKIN_TONE_DESCRIPTORS[tags.skinTone]);

  // Hair
  if (tags.hairColor !== 'bald' && tags.hairStyle !== 'bald') {
    parts.push(
      `${tags.hairColor.replace(/-/g, ' ')} ${tags.hairStyle.replace(/-/g, ' ')} hair`
    );
  } else {
    parts.push('bald head');
  }

  // Eyes
  parts.push(`${tags.eyeColor.replace(/-/g, ' ')} eyes`);

  // Facial features
  if (tags.facialFeatures && tags.facialFeatures.length > 0) {
    parts.push(
      `with ${tags.facialFeatures.map((f: string) => f.replace(/-/g, ' ')).join(', ')}`
    );
  }

  // Facial hair
  if (tags.facialHair && tags.facialHair !== 'none') {
    parts.push(`${tags.facialHair.replace(/-/g, ' ')}`);
  }

  // Distinctive marks
  if (tags.distinctiveMarks && tags.distinctiveMarks.length > 0) {
    const marks = tags.distinctiveMarkDetails
      ? tags.distinctiveMarkDetails
      : tags.distinctiveMarks.map((m: string) => m.replace(/-/g, ' ')).join(', ');
    parts.push(`distinctive features: ${marks}`);
  }

  return parts.join(', ');
}

/**
 * Build costume description from tags
 */
export function buildCostumeDescription(tags: CharacterVisualTags): string {
  const colors: string[] = [tags.primaryColor];
  if (tags.secondaryColor) colors.push(tags.secondaryColor);
  if (tags.accentColor) colors.push(tags.accentColor);

  const colorString = colors.map((c) => c.replace(/-/g, ' ')).join(' and ');

  return `wearing ${tags.costumeStyle.replace(/-/g, ' ')} attire in ${colorString} colors`;
}

/**
 * Get the art style prompt string
 */
export function getArtStylePrompt(artStyle: ArtStyle): string {
  return ART_STYLE_PROMPTS[artStyle];
}

/**
 * Build the full reference sheet prompt
 */
export function buildReferenceSheetPrompt(
  characterName: string,
  tags: CharacterVisualTags
): string {
  const physicalDesc = buildPhysicalDescription(tags);
  const costumeDesc = buildCostumeDescription(tags);
  const artStyle = ART_STYLE_PROMPTS[tags.artStyle];

  const customPart = tags.customDetails
    ? ` Additional details: ${tags.customDetails}.`
    : '';

  return `
High-resolution, clean, ${artStyle} full-body character reference sheet illustration.

CHARACTER: ${characterName}

PHYSICAL APPEARANCE: ${physicalDesc}

COSTUME: ${costumeDesc}${customPart}

COMPOSITION: Character turnaround sheet showing the same character from multiple angles (front view, 3/4 view, profile view). Full body visible from head to toe. Include a head/face close-up detail.

REQUIREMENTS:
- The character must be in a natural, neutral pose
- The character must look IDENTICAL in each view (same face, same proportions, same costume)
- Pure white background with no props, effects, or environment
- No text, signatures, watermarks, or logos
- No smoke, fire, energy effects, or magical auras
- Professional character design reference sheet quality
- Clean, clear linework suitable for reference
`.trim();
}

/**
 * Build a canonical prompt prefix for panel generation
 * This will be prepended to every panel prompt featuring this character
 */
export function buildCanonicalPromptPrefix(
  characterName: string,
  tags: CharacterVisualTags,
  analyzedDescription?: string
): string {
  // If we have an analyzed description from the reference image, use that
  // as it will be more specific and match what was actually generated
  if (analyzedDescription) {
    return `${characterName}: ${analyzedDescription}`;
  }

  // Fall back to building from tags
  const physicalDesc = buildPhysicalDescription(tags);
  const costumeDesc = buildCostumeDescription(tags);

  return `${characterName}: ${physicalDesc}, ${costumeDesc}`;
}

/**
 * Standard negative prompt for reference sheets
 */
export const REFERENCE_NEGATIVE_PROMPT = [
  'multiple different characters',
  'inconsistent features between views',
  'different faces',
  'different body types',
  'background elements',
  'props',
  'action poses',
  'dynamic angles',
  'foreshortening',
  'speech bubbles',
  'text',
  'watermarks',
  'signatures',
  'special effects',
  'smoke',
  'fire',
  'energy',
  'particles',
  'blurry',
  'low quality',
  'deformed',
  'bad anatomy',
  'extra limbs',
  'cropped',
  'partial body',
].join(', ');
