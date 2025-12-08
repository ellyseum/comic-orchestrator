/**
 * Character Visual Tags & Reference Image Types
 *
 * Predefined tag categories for consistent character creation and
 * image generation. Users select from these tags in the UI.
 */

// ============================================================================
// Tag Categories - These become UI dropdowns/selectors
// ============================================================================

export const GENDER_OPTIONS = [
  'male',
  'female',
  'non-binary',
  'androgynous',
] as const;
export type Gender = (typeof GENDER_OPTIONS)[number];

export const AGE_RANGE_OPTIONS = [
  'child', // 8-12
  'teenager', // 13-17
  'young-adult', // 18-25
  'adult', // 26-45
  'middle-aged', // 46-60
  'elderly', // 60+
] as const;
export type AgeRange = (typeof AGE_RANGE_OPTIONS)[number];

export const BUILD_OPTIONS = [
  'slim',
  'athletic',
  'muscular',
  'stocky',
  'heavyset',
  'average',
  'lanky',
  'petite',
] as const;
export type Build = (typeof BUILD_OPTIONS)[number];

export const HEIGHT_OPTIONS = [
  'very-short',
  'short',
  'average',
  'tall',
  'very-tall',
] as const;
export type Height = (typeof HEIGHT_OPTIONS)[number];

export const SKIN_TONE_OPTIONS = [
  'pale',
  'fair',
  'light',
  'medium',
  'olive',
  'tan',
  'brown',
  'dark-brown',
  'deep',
] as const;
export type SkinTone = (typeof SKIN_TONE_OPTIONS)[number];

export const HAIR_COLOR_OPTIONS = [
  'black',
  'dark-brown',
  'brown',
  'light-brown',
  'auburn',
  'red',
  'ginger',
  'strawberry-blonde',
  'blonde',
  'platinum-blonde',
  'white',
  'gray',
  'silver',
  'blue',
  'purple',
  'pink',
  'green',
  'multicolored',
  'bald',
] as const;
export type HairColor = (typeof HAIR_COLOR_OPTIONS)[number];

export const HAIR_STYLE_OPTIONS = [
  'bald',
  'buzzcut',
  'short-cropped',
  'short-wavy',
  'short-curly',
  'medium-straight',
  'medium-wavy',
  'medium-curly',
  'long-straight',
  'long-wavy',
  'long-curly',
  'ponytail',
  'bun',
  'braided',
  'dreadlocks',
  'mohawk',
  'undercut',
  'afro',
  'pixie-cut',
  'bob',
  'mullet',
  'spiky',
] as const;
export type HairStyle = (typeof HAIR_STYLE_OPTIONS)[number];

export const EYE_COLOR_OPTIONS = [
  'brown',
  'dark-brown',
  'hazel',
  'amber',
  'green',
  'blue',
  'gray',
  'black',
  'red',
  'purple',
  'gold',
  'heterochromatic',
] as const;
export type EyeColor = (typeof EYE_COLOR_OPTIONS)[number];

export const FACIAL_FEATURES_OPTIONS = [
  'sharp-jawline',
  'round-face',
  'high-cheekbones',
  'square-jaw',
  'pointed-chin',
  'prominent-nose',
  'small-nose',
  'full-lips',
  'thin-lips',
  'heavy-brow',
  'arched-eyebrows',
  'freckles',
  'dimples',
  'beauty-mark',
  'cleft-chin',
] as const;
export type FacialFeature = (typeof FACIAL_FEATURES_OPTIONS)[number];

export const DISTINCTIVE_MARKS_OPTIONS = [
  'facial-scar',
  'body-scar',
  'tattoo',
  'birthmark',
  'burn-mark',
  'cybernetic-implant',
  'heterochromia',
  'missing-eye',
  'mechanical-limb',
  'unusual-ears',
  'fangs',
  'pointed-ears',
  'horns',
  'scales',
  'glowing-eyes',
  'unusual-skin-color',
] as const;
export type DistinctiveMark = (typeof DISTINCTIVE_MARKS_OPTIONS)[number];

export const FACIAL_HAIR_OPTIONS = [
  'none',
  'stubble',
  'short-beard',
  'full-beard',
  'long-beard',
  'goatee',
  'mustache',
  'sideburns',
  'mutton-chops',
] as const;
export type FacialHair = (typeof FACIAL_HAIR_OPTIONS)[number];

export const ART_STYLE_OPTIONS = [
  'american-comic', // Marvel/DC style
  'manga', // Japanese manga
  'european-bd', // Franco-Belgian bande dessinée
  'indie-comic', // Alternative/indie style
  'noir', // High contrast, shadowy
  'cartoon', // Animated/stylized
  'realistic', // Detailed realistic
  'semi-realistic', // Balanced realism and stylization
  'cel-shaded', // Anime-influenced cel shading
  'watercolor', // Painted look
  'sketch', // Rough sketch aesthetic
] as const;
export type ArtStyle = (typeof ART_STYLE_OPTIONS)[number];

export const COSTUME_STYLE_OPTIONS = [
  'casual',
  'formal',
  'business',
  'streetwear',
  'athletic',
  'military',
  'superhero-spandex',
  'superhero-armored',
  'fantasy-armor',
  'fantasy-robes',
  'sci-fi-suit',
  'cyberpunk',
  'steampunk',
  'historical',
  'uniform',
  'ninja',
  'martial-arts',
] as const;
export type CostumeStyle = (typeof COSTUME_STYLE_OPTIONS)[number];

export const PRIMARY_COLORS = [
  'red',
  'crimson',
  'maroon',
  'orange',
  'gold',
  'yellow',
  'lime',
  'green',
  'forest-green',
  'teal',
  'cyan',
  'blue',
  'navy',
  'indigo',
  'purple',
  'magenta',
  'pink',
  'white',
  'silver',
  'gray',
  'black',
  'brown',
  'tan',
] as const;
export type PrimaryColor = (typeof PRIMARY_COLORS)[number];

// ============================================================================
// Structured Visual Profile (Selected Tags)
// ============================================================================

export interface CharacterVisualTags {
  // Core physical attributes
  gender: Gender;
  ageRange: AgeRange;
  build: Build;
  height: Height;

  // Face
  skinTone: SkinTone;
  eyeColor: EyeColor;
  facialFeatures: FacialFeature[]; // Multi-select
  facialHair?: FacialHair;

  // Hair
  hairColor: HairColor;
  hairStyle: HairStyle;

  // Distinctive marks (optional)
  distinctiveMarks?: DistinctiveMark[];
  distinctiveMarkDetails?: string; // Free text for specifics like "scar across left eye"

  // Costume
  costumeStyle: CostumeStyle;
  primaryColor: PrimaryColor;
  secondaryColor?: PrimaryColor;
  accentColor?: PrimaryColor;

  // Art style preference
  artStyle: ArtStyle;

  // Optional custom details
  customDetails?: string; // Free text for anything not covered by tags
}

// ============================================================================
// Reference Image Types
// ============================================================================

export interface CharacterReferenceImage {
  /** URL to the generated reference image */
  imageUrl: string;
  /** Storage path for the image */
  storagePath: string;
  /** The prompt used to generate this reference */
  generationPrompt: string;
  /** AI-analyzed detailed description from the image */
  analyzedDescription: string;
  /** Timestamp of generation */
  generatedAt: Date;
  /** Image dimensions */
  width?: number;
  height?: number;
}

// ============================================================================
// Visual Anchors from Image Analysis
// ============================================================================

export interface CharacterVisualAnchors {
  /** Detailed face description */
  face: string;
  /** Hair description */
  hair: string;
  /** Body type description */
  body: string;
  /** Costume/outfit description */
  costume: string;
  /** List of distinctive visual features */
  distinctiveFeatures: string[];
}

// ============================================================================
// Complete Visual Profile (Tags + Generated Reference)
// ============================================================================

export interface CharacterVisualProfile {
  /** User-selected visual tags */
  tags: CharacterVisualTags;
  /** Generated reference image data */
  referenceImage?: CharacterReferenceImage;
  /** Extracted visual anchors from image analysis */
  visualAnchors?: CharacterVisualAnchors;
  /** Canonical prompt prefix for this character (used in all panel generations) */
  canonicalPromptPrefix?: string;
}

// ============================================================================
// Input/Output Types for Agents
// ============================================================================

export interface GenerateCharacterReferenceInput {
  characterId: string;
  characterName: string;
  visualTags: CharacterVisualTags;
}

export interface GenerateCharacterReferenceOutput {
  characterId: string;
  referenceImageUrl: string;
  referenceImagePath: string;
  generationPrompt: string;
}

export interface AnalyzeCharacterImageInput {
  /** Base64 encoded image data */
  imageData: string;
  /** MIME type of the image */
  mimeType: string;
  /** Character name for context */
  characterName: string;
}

export interface AnalyzeCharacterImageOutput {
  /** Detailed visual description extracted from the image */
  detailedDescription: string;
  /** Canonical prompt prefix for future generations */
  canonicalPromptPrefix: string;
  /** Key visual anchors that must be preserved */
  visualAnchors: CharacterVisualAnchors;
}
