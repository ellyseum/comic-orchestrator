// Character Visual Tags Type System
// Mirrors the backend types from @comic-orchestrator/shared

// Gender presentation options
export const GENDER_OPTIONS = [
  'masculine',
  'feminine',
  'androgynous',
  'non-binary',
] as const;
export type GenderOption = (typeof GENDER_OPTIONS)[number];

// Age range categories
export const AGE_RANGE_OPTIONS = [
  'child',
  'teenager',
  'young-adult',
  'adult',
  'middle-aged',
  'elderly',
] as const;
export type AgeRangeOption = (typeof AGE_RANGE_OPTIONS)[number];

// Body build types
export const BUILD_OPTIONS = [
  'slim',
  'athletic',
  'muscular',
  'stocky',
  'heavy',
  'average',
  'petite',
  'tall-lean',
] as const;
export type BuildOption = (typeof BUILD_OPTIONS)[number];

// Height categories
export const HEIGHT_OPTIONS = [
  'very-short',
  'short',
  'average',
  'tall',
  'very-tall',
] as const;
export type HeightOption = (typeof HEIGHT_OPTIONS)[number];

// Skin tone palette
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
  'fantasy-blue',
  'fantasy-green',
  'fantasy-gray',
  'fantasy-red',
] as const;
export type SkinToneOption = (typeof SKIN_TONE_OPTIONS)[number];

// Hair color options
export const HAIR_COLOR_OPTIONS = [
  'black',
  'dark-brown',
  'brown',
  'light-brown',
  'auburn',
  'red',
  'strawberry-blonde',
  'blonde',
  'platinum-blonde',
  'gray',
  'white',
  'bald',
  'dyed-blue',
  'dyed-pink',
  'dyed-purple',
  'dyed-green',
  'dyed-red',
  'multicolor',
] as const;
export type HairColorOption = (typeof HAIR_COLOR_OPTIONS)[number];

// Hair style options
export const HAIR_STYLE_OPTIONS = [
  'short-cropped',
  'buzz-cut',
  'pixie',
  'bob',
  'shoulder-length',
  'long-straight',
  'long-wavy',
  'long-curly',
  'ponytail',
  'bun',
  'braids',
  'dreadlocks',
  'mohawk',
  'undercut',
  'slicked-back',
  'messy',
  'afro',
  'bald',
  'shaved-sides',
] as const;
export type HairStyleOption = (typeof HAIR_STYLE_OPTIONS)[number];

// Eye color options
export const EYE_COLOR_OPTIONS = [
  'brown',
  'dark-brown',
  'hazel',
  'amber',
  'green',
  'blue',
  'gray',
  'black',
  'heterochromia',
  'red',
  'purple',
  'gold',
  'silver',
  'glowing',
] as const;
export type EyeColorOption = (typeof EYE_COLOR_OPTIONS)[number];

// Facial feature descriptors
export const FACIAL_FEATURES_OPTIONS = [
  'square-jaw',
  'round-face',
  'angular',
  'oval',
  'heart-shaped',
  'long-face',
  'prominent-cheekbones',
  'strong-brow',
  'soft-features',
  'sharp-features',
  'weathered',
  'youthful',
] as const;
export type FacialFeaturesOption = (typeof FACIAL_FEATURES_OPTIONS)[number];

// Distinctive marks
export const DISTINCTIVE_MARKS_OPTIONS = [
  'none',
  'scar-face',
  'scar-body',
  'birthmark',
  'freckles',
  'tattoos',
  'piercings',
  'cybernetic',
  'burn-marks',
  'eye-patch',
  'missing-limb',
  'heterochromia',
  'unusual-markings',
] as const;
export type DistinctiveMarksOption = (typeof DISTINCTIVE_MARKS_OPTIONS)[number];

// Art style for generation
export const ART_STYLE_OPTIONS = [
  'american-comic',
  'manga',
  'european-bd',
  'indie',
  'realistic',
  'stylized',
  'noir',
  'golden-age',
  'silver-age',
  'modern',
] as const;
export type ArtStyleOption = (typeof ART_STYLE_OPTIONS)[number];

// Costume style categories
export const COSTUME_STYLE_OPTIONS = [
  'superhero-spandex',
  'armored',
  'tactical-military',
  'casual-civilian',
  'formal',
  'street-urban',
  'fantasy-medieval',
  'sci-fi-tech',
  'mystical-robes',
  'punk-alternative',
  'business-professional',
  'athletic-sportswear',
] as const;
export type CostumeStyleOption = (typeof COSTUME_STYLE_OPTIONS)[number];

// Color palette for costume
export const PRIMARY_COLORS = [
  'red',
  'blue',
  'green',
  'yellow',
  'orange',
  'purple',
  'pink',
  'black',
  'white',
  'gray',
  'brown',
  'gold',
  'silver',
  'teal',
  'navy',
  'maroon',
  'olive',
] as const;
export type PrimaryColor = (typeof PRIMARY_COLORS)[number];

// Complete visual tags interface
export interface CharacterVisualTags {
  // Physical attributes
  gender: GenderOption;
  ageRange: AgeRangeOption;
  build: BuildOption;
  height: HeightOption;
  skinTone: SkinToneOption;

  // Hair
  hairColor: HairColorOption;
  hairStyle: HairStyleOption;

  // Face
  eyeColor: EyeColorOption;
  facialFeatures?: FacialFeaturesOption[];
  distinctiveMarks?: DistinctiveMarksOption[];

  // Style
  artStyle: ArtStyleOption;
  costumeStyle: CostumeStyleOption;
  primaryColor: PrimaryColor;
  secondaryColor?: PrimaryColor;
  accentColor?: PrimaryColor;
}

// API input for creating character with visuals
export interface CreateCharacterWithVisualsInput {
  name: string;
  aliases?: string[];
  visualTags: CharacterVisualTags;
  personality: {
    coreTraits: string[];
    motivations?: string[];
    fears?: string[];
    speechPatterns?: string;
    quirks?: string[];
  };
  backstory?: string;
  relationships?: Record<string, string>;
  isProtagonist?: boolean;
  generateReference?: boolean;
}

// API response for character with visuals
export interface CreateCharacterWithVisualsResponse {
  character: {
    id: string;
    name: string;
    aliases: string[];
    visualProfile: CharacterVisualTags | null;
    referenceImageUrl: string | null;
    canonicalPromptPrefix: string | null;
  };
  referenceGenerated: boolean;
  generatedPromptPrefix?: string;
}

// Helper to get display labels for options
export const TAG_LABELS: Record<string, string> = {
  // Gender
  masculine: 'Masculine',
  feminine: 'Feminine',
  androgynous: 'Androgynous',
  'non-binary': 'Non-Binary',

  // Age
  child: 'Child',
  teenager: 'Teenager',
  'young-adult': 'Young Adult',
  adult: 'Adult',
  'middle-aged': 'Middle-Aged',
  elderly: 'Elderly',

  // Build
  slim: 'Slim',
  athletic: 'Athletic',
  muscular: 'Muscular',
  stocky: 'Stocky',
  heavy: 'Heavy',
  average: 'Average',
  petite: 'Petite',
  'tall-lean': 'Tall & Lean',

  // Height
  'very-short': 'Very Short',
  short: 'Short',
  tall: 'Tall',
  'very-tall': 'Very Tall',

  // Skin tone
  pale: 'Pale',
  fair: 'Fair',
  light: 'Light',
  medium: 'Medium',
  olive: 'Olive',
  tan: 'Tan',
  brown: 'Brown',
  'dark-brown': 'Dark Brown',
  deep: 'Deep',
  'fantasy-blue': 'Fantasy Blue',
  'fantasy-green': 'Fantasy Green',
  'fantasy-gray': 'Fantasy Gray',
  'fantasy-red': 'Fantasy Red',

  // Hair color
  black: 'Black',
  'light-brown': 'Light Brown',
  auburn: 'Auburn',
  red: 'Red',
  'strawberry-blonde': 'Strawberry Blonde',
  blonde: 'Blonde',
  'platinum-blonde': 'Platinum Blonde',
  gray: 'Gray',
  white: 'White',
  bald: 'Bald',
  'dyed-blue': 'Dyed Blue',
  'dyed-pink': 'Dyed Pink',
  'dyed-purple': 'Dyed Purple',
  'dyed-green': 'Dyed Green',
  'dyed-red': 'Dyed Red',
  multicolor: 'Multicolor',

  // Hair style
  'short-cropped': 'Short Cropped',
  'buzz-cut': 'Buzz Cut',
  pixie: 'Pixie',
  bob: 'Bob',
  'shoulder-length': 'Shoulder Length',
  'long-straight': 'Long Straight',
  'long-wavy': 'Long Wavy',
  'long-curly': 'Long Curly',
  ponytail: 'Ponytail',
  bun: 'Bun',
  braids: 'Braids',
  dreadlocks: 'Dreadlocks',
  mohawk: 'Mohawk',
  undercut: 'Undercut',
  'slicked-back': 'Slicked Back',
  messy: 'Messy',
  afro: 'Afro',
  'shaved-sides': 'Shaved Sides',

  // Eye color
  hazel: 'Hazel',
  amber: 'Amber',
  green: 'Green',
  blue: 'Blue',
  heterochromia: 'Heterochromia',
  purple: 'Purple',
  gold: 'Gold',
  silver: 'Silver',
  glowing: 'Glowing',

  // Facial features
  'square-jaw': 'Square Jaw',
  'round-face': 'Round Face',
  angular: 'Angular',
  oval: 'Oval',
  'heart-shaped': 'Heart Shaped',
  'long-face': 'Long Face',
  'prominent-cheekbones': 'Prominent Cheekbones',
  'strong-brow': 'Strong Brow',
  'soft-features': 'Soft Features',
  'sharp-features': 'Sharp Features',
  weathered: 'Weathered',
  youthful: 'Youthful',

  // Distinctive marks
  none: 'None',
  'scar-face': 'Facial Scar',
  'scar-body': 'Body Scar',
  birthmark: 'Birthmark',
  freckles: 'Freckles',
  tattoos: 'Tattoos',
  piercings: 'Piercings',
  cybernetic: 'Cybernetic',
  'burn-marks': 'Burn Marks',
  'eye-patch': 'Eye Patch',
  'missing-limb': 'Missing Limb',
  'unusual-markings': 'Unusual Markings',

  // Art style
  'american-comic': 'American Comic',
  manga: 'Manga',
  'european-bd': 'European BD',
  indie: 'Indie',
  realistic: 'Realistic',
  stylized: 'Stylized',
  noir: 'Noir',
  'golden-age': 'Golden Age',
  'silver-age': 'Silver Age',
  modern: 'Modern',

  // Costume style
  'superhero-spandex': 'Superhero Spandex',
  armored: 'Armored',
  'tactical-military': 'Tactical Military',
  'casual-civilian': 'Casual Civilian',
  formal: 'Formal',
  'street-urban': 'Street Urban',
  'fantasy-medieval': 'Fantasy Medieval',
  'sci-fi-tech': 'Sci-Fi Tech',
  'mystical-robes': 'Mystical Robes',
  'punk-alternative': 'Punk Alternative',
  'business-professional': 'Business Professional',
  'athletic-sportswear': 'Athletic Sportswear',

  // Colors
  yellow: 'Yellow',
  orange: 'Orange',
  pink: 'Pink',
  teal: 'Teal',
  navy: 'Navy',
  maroon: 'Maroon',
};

// Get label for a tag value
export function getTagLabel(value: string): string {
  return TAG_LABELS[value] || value.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}
