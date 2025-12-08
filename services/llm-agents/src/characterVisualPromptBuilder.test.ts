/**
 * Character Visual Prompt Builder Tests
 */

import { describe, it, expect } from 'vitest';
import {
  buildPhysicalDescription,
  buildCostumeDescription,
  buildReferenceSheetPrompt,
  buildCanonicalPromptPrefix,
  getArtStylePrompt,
  REFERENCE_NEGATIVE_PROMPT,
} from './characterVisualPromptBuilder.js';
import type { CharacterVisualTags } from '@comic-orchestrator/shared';

// ============================================================================
// Test Fixtures
// ============================================================================

const sampleVisualTags: CharacterVisualTags = {
  gender: 'female',
  ageRange: 'young-adult',
  build: 'athletic',
  height: 'tall',
  skinTone: 'olive',
  eyeColor: 'green',
  facialFeatures: ['high-cheekbones', 'sharp-jawline'],
  facialHair: 'none',
  hairColor: 'auburn',
  hairStyle: 'long-wavy',
  distinctiveMarks: ['facial-scar'],
  distinctiveMarkDetails: 'thin scar across left eyebrow',
  costumeStyle: 'superhero-armored',
  primaryColor: 'crimson',
  secondaryColor: 'gold',
  artStyle: 'american-comic',
  customDetails: 'Wears a flowing cape',
};

const minimalVisualTags: CharacterVisualTags = {
  gender: 'male',
  ageRange: 'adult',
  build: 'muscular',
  height: 'average',
  skinTone: 'medium',
  eyeColor: 'brown',
  facialFeatures: [],
  hairColor: 'black',
  hairStyle: 'short-cropped',
  costumeStyle: 'casual',
  primaryColor: 'blue',
  artStyle: 'semi-realistic',
};

// ============================================================================
// Tests
// ============================================================================

describe('buildPhysicalDescription', () => {
  it('should build a complete physical description from tags', () => {
    const result = buildPhysicalDescription(sampleVisualTags);

    expect(result).toContain('young adult');
    expect(result).toContain('female');
    expect(result).toContain('athletic');
    expect(result).toContain('tall');
    expect(result).toContain('olive');
    expect(result).toContain('auburn');
    expect(result).toContain('long wavy hair');
    expect(result).toContain('green eyes');
    expect(result).toContain('high cheekbones');
    expect(result).toContain('sharp jawline');
    expect(result).toContain('thin scar across left eyebrow');
  });

  it('should handle minimal tags without optional fields', () => {
    const result = buildPhysicalDescription(minimalVisualTags);

    expect(result).toContain('adult');
    expect(result).toContain('male');
    expect(result).toContain('muscular');
    expect(result).toContain('black');
    expect(result).toContain('short cropped hair');
    expect(result).not.toContain('distinctive');
  });

  it('should handle bald characters', () => {
    const baldTags: CharacterVisualTags = {
      ...minimalVisualTags,
      hairColor: 'bald',
      hairStyle: 'bald',
    };

    const result = buildPhysicalDescription(baldTags);
    expect(result).toContain('bald head');
  });

  it('should include facial hair when specified', () => {
    const beardedTags: CharacterVisualTags = {
      ...minimalVisualTags,
      facialHair: 'full-beard',
    };

    const result = buildPhysicalDescription(beardedTags);
    expect(result).toContain('full beard');
  });
});

describe('buildCostumeDescription', () => {
  it('should build costume description with multiple colors', () => {
    const result = buildCostumeDescription(sampleVisualTags);

    expect(result).toContain('superhero armored');
    expect(result).toContain('crimson');
    expect(result).toContain('gold');
  });

  it('should handle single color costume', () => {
    const result = buildCostumeDescription(minimalVisualTags);

    expect(result).toContain('casual');
    expect(result).toContain('blue');
  });

  it('should include accent color when provided', () => {
    const threeColorTags: CharacterVisualTags = {
      ...sampleVisualTags,
      accentColor: 'silver',
    };

    const result = buildCostumeDescription(threeColorTags);
    expect(result).toContain('silver');
  });
});

describe('getArtStylePrompt', () => {
  it('should return correct prompt for american-comic style', () => {
    const result = getArtStylePrompt('american-comic');

    expect(result).toContain('American comic book style');
    expect(result).toContain('Marvel/DC');
  });

  it('should return correct prompt for manga style', () => {
    const result = getArtStylePrompt('manga');

    expect(result).toContain('manga');
    expect(result).toContain('anime');
  });

  it('should return correct prompt for noir style', () => {
    const result = getArtStylePrompt('noir');

    expect(result).toContain('noir');
    expect(result).toContain('high contrast');
  });
});

describe('buildReferenceSheetPrompt', () => {
  it('should build a complete reference sheet prompt', () => {
    const result = buildReferenceSheetPrompt('Nova', sampleVisualTags);

    expect(result).toContain('CHARACTER: Nova');
    expect(result).toContain('American comic book style');
    expect(result).toContain('character reference sheet');
    expect(result).toContain('turnaround');
    expect(result).toContain('multiple angles');
    expect(result).toContain('white background');
    expect(result).toContain('Wears a flowing cape'); // Custom details
  });

  it('should not include custom details section when not provided', () => {
    const result = buildReferenceSheetPrompt('Hero', minimalVisualTags);

    expect(result).not.toContain('Additional details');
  });
});

describe('buildCanonicalPromptPrefix', () => {
  it('should build prompt prefix from tags', () => {
    const result = buildCanonicalPromptPrefix('Nova', sampleVisualTags);

    expect(result.startsWith('Nova:')).toBe(true);
    expect(result).toContain('female');
    expect(result).toContain('athletic');
    expect(result).toContain('superhero armored');
  });

  it('should use analyzed description when provided', () => {
    const analyzedDesc =
      'A tall woman with flowing auburn hair and piercing green eyes';
    const result = buildCanonicalPromptPrefix(
      'Nova',
      sampleVisualTags,
      analyzedDesc
    );

    expect(result).toBe(`Nova: ${analyzedDesc}`);
    expect(result).not.toContain('athletic'); // Should not include tag-based description
  });
});

describe('REFERENCE_NEGATIVE_PROMPT', () => {
  it('should contain key negative terms', () => {
    expect(REFERENCE_NEGATIVE_PROMPT).toContain('multiple different characters');
    expect(REFERENCE_NEGATIVE_PROMPT).toContain('inconsistent features');
    expect(REFERENCE_NEGATIVE_PROMPT).toContain('background elements');
    expect(REFERENCE_NEGATIVE_PROMPT).toContain('text');
    expect(REFERENCE_NEGATIVE_PROMPT).toContain('watermarks');
    expect(REFERENCE_NEGATIVE_PROMPT).toContain('blurry');
    expect(REFERENCE_NEGATIVE_PROMPT).toContain('cropped');
  });
});
