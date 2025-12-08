import { useState } from 'react';
import { Loader2, UserPlus, Wand2, Palette, User, Shirt, Sparkles, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import {
  GENDER_OPTIONS,
  AGE_RANGE_OPTIONS,
  BUILD_OPTIONS,
  HEIGHT_OPTIONS,
  SKIN_TONE_OPTIONS,
  HAIR_COLOR_OPTIONS,
  HAIR_STYLE_OPTIONS,
  EYE_COLOR_OPTIONS,
  FACIAL_FEATURES_OPTIONS,
  DISTINCTIVE_MARKS_OPTIONS,
  ART_STYLE_OPTIONS,
  COSTUME_STYLE_OPTIONS,
  PRIMARY_COLORS,
  getTagLabel,
  type CharacterVisualTags,
  type CreateCharacterWithVisualsInput,
  type GenderOption,
  type AgeRangeOption,
  type BuildOption,
  type HeightOption,
  type SkinToneOption,
  type HairColorOption,
  type HairStyleOption,
  type EyeColorOption,
  type FacialFeaturesOption,
  type DistinctiveMarksOption,
  type ArtStyleOption,
  type CostumeStyleOption,
  type PrimaryColor,
} from '@/types/characterVisuals';

// Random character data for testing
const RANDOM_NAMES = [
  'Nova Storm', 'Shadow Blade', 'Crimson Phoenix', 'Steel Guardian', 'Luna Eclipse',
  'Thunder Hawk', 'Frost Queen', 'Blaze Runner', 'Night Raven', 'Storm Weaver',
  'Titan Rex', 'Mystic Sage', 'Iron Wolf', 'Silver Arrow', 'Dark Phoenix',
  'Cosmic Ray', 'Venom Strike', 'Crystal Heart', 'Ghost Walker', 'Solar Flare',
];

const RANDOM_ALIASES = [
  ['The Protector', 'Guardian of Light'],
  ['Shadow', 'The Dark One'],
  ['Phoenix', 'The Reborn'],
  ['Shield', 'The Defender'],
  ['Eclipse', 'Moon Walker'],
  ['Hawk', 'Sky Master'],
  ['Ice Queen', 'Winter\'s Wrath'],
  ['Blazer', 'Fire Starter'],
  ['Raven', 'Night Wing'],
  ['Weaver', 'Storm Caller'],
];

const RANDOM_TRAITS = [
  'brave, loyal, stubborn',
  'cunning, charming, secretive',
  'fierce, protective, impulsive',
  'wise, patient, mysterious',
  'bold, reckless, passionate',
  'calm, calculating, ruthless',
  'compassionate, determined, naive',
  'stoic, honorable, solitary',
  'witty, resourceful, sarcastic',
  'gentle, powerful, conflicted',
];

const RANDOM_MOTIVATIONS = [
  'justice, protecting the innocent',
  'revenge, finding the truth',
  'redemption, proving themselves',
  'power, control over destiny',
  'love, protecting family',
  'glory, recognition, legacy',
  'knowledge, understanding the universe',
  'freedom, breaking chains of oppression',
  'survival, protecting their people',
  'balance, maintaining cosmic order',
];

const RANDOM_FEARS = [
  'losing control, hurting loved ones',
  'failure, being forgotten',
  'betrayal, trusting others',
  'the dark, their own power',
  'death of loved ones, isolation',
  'weakness, showing vulnerability',
  'their past, facing the truth',
  'losing their humanity, becoming a monster',
  'abandonment, being alone',
  'making the wrong choice, responsibility',
];

const RANDOM_SPEECH_PATTERNS = [
  'formal and eloquent',
  'street slang, quick wit',
  'poetic and metaphorical',
  'military precision, clipped',
  'warm and encouraging',
  'cold and calculating',
  'dramatic flair, theatrical',
  'few words, meaningful',
  'sarcastic, dry humor',
  'archaic, old-fashioned',
];

const RANDOM_QUIRKS = [
  'always quotes old movies, taps fingers when thinking',
  'never breaks eye contact, collects odd trinkets',
  'hums when nervous, sketches in spare moments',
  'speaks to weapons like friends, meditates at dawn',
  'obsessively organized, counts everything',
  'cracks knuckles before fights, never sits with back to door',
  'quotes ancient proverbs, drinks only herbal tea',
  'whistles specific tunes, always early',
  'touches scar when lying, loves terrible puns',
  'fidgets with rings, talks to self when problem-solving',
];

const RANDOM_BACKSTORIES = [
  'Born into a family of heroes, they grew up in the shadow of greatness. After their parents disappeared during a mission, they took up the mantle to find answers and continue the legacy.',
  'Once a brilliant scientist, an experiment gone wrong granted them incredible powers but cost them everything they loved. Now they walk the line between hero and vigilante.',
  'A former soldier betrayed by their own government, they now fight for those who cannot fight for themselves, haunted by the ghosts of wars past.',
  'Raised on the streets with nothing, they discovered their abilities during a moment of desperation. They swore to ensure no one else would suffer as they did.',
  'The last survivor of a dying world, they carry the hopes and memories of their people. On Earth, they found a new home worth protecting.',
  'Once a villain\'s most trusted lieutenant, a crisis of conscience led them to switch sides. Now they must prove their redemption while old allies hunt them.',
  'Trained from childhood in an ancient order, they are the latest in a line of guardians stretching back millennia. The weight of tradition is both their strength and burden.',
  'A chance encounter with a cosmic entity changed their life forever. Now they struggle to control powers they barely understand while cosmic forces take interest.',
  'They lived an ordinary life until discovering they were part of a long-dormant prophecy. Now they must embrace a destiny they never asked for.',
  'After losing their family to senseless violence, they dedicated their life to mastering every fighting style and weapon. Justice is their only purpose now.',
];

function randomElement<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomElements<T>(arr: readonly T[], count: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

interface VisualCharacterFormProps {
  onSubmit: (input: CreateCharacterWithVisualsInput) => void;
  isLoading?: boolean;
  error?: Error | null;
}

interface TagSelectProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly T[];
  required?: boolean;
}

function TagSelect<T extends string>({ label, value, onChange, options, required }: TagSelectProps<T>) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">
        {label} {required && <span className="text-destructive">*</span>}
      </label>
      <Select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        required={required}
      >
        <option value="">Select {label.toLowerCase()}...</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {getTagLabel(opt)}
          </option>
        ))}
      </Select>
    </div>
  );
}

interface MultiTagSelectProps<T extends string> {
  label: string;
  value: T[];
  onChange: (value: T[]) => void;
  options: readonly T[];
}

function MultiTagSelect<T extends string>({ label, value, onChange, options }: MultiTagSelectProps<T>) {
  const handleToggle = (opt: T) => {
    if (value.includes(opt)) {
      onChange(value.filter((v) => v !== opt));
    } else {
      onChange([...value, opt]);
    }
  };

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">{label}</label>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => handleToggle(opt)}
            className={`px-3 py-1 text-sm rounded-full border transition-colors ${
              value.includes(opt)
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-background border-input hover:bg-accent'
            }`}
          >
            {getTagLabel(opt)}
          </button>
        ))}
      </div>
    </div>
  );
}

export function VisualCharacterForm({ onSubmit, isLoading, error }: VisualCharacterFormProps) {
  // Basic info
  const [name, setName] = useState('');
  const [aliases, setAliases] = useState('');

  // Visual tags - Physical
  const [gender, setGender] = useState<GenderOption | ''>('');
  const [ageRange, setAgeRange] = useState<AgeRangeOption | ''>('');
  const [build, setBuild] = useState<BuildOption | ''>('');
  const [height, setHeight] = useState<HeightOption | ''>('');
  const [skinTone, setSkinTone] = useState<SkinToneOption | ''>('');

  // Visual tags - Hair
  const [hairColor, setHairColor] = useState<HairColorOption | ''>('');
  const [hairStyle, setHairStyle] = useState<HairStyleOption | ''>('');

  // Visual tags - Face
  const [eyeColor, setEyeColor] = useState<EyeColorOption | ''>('');
  const [facialFeatures, setFacialFeatures] = useState<FacialFeaturesOption[]>([]);
  const [distinctiveMarks, setDistinctiveMarks] = useState<DistinctiveMarksOption[]>([]);

  // Visual tags - Style
  const [artStyle, setArtStyle] = useState<ArtStyleOption | ''>('');
  const [costumeStyle, setCostumeStyle] = useState<CostumeStyleOption | ''>('');
  const [primaryColor, setPrimaryColor] = useState<PrimaryColor | ''>('');
  const [secondaryColor, setSecondaryColor] = useState<PrimaryColor | ''>('');
  const [accentColor, setAccentColor] = useState<PrimaryColor | ''>('');

  // Personality
  const [traits, setTraits] = useState('');
  const [motivations, setMotivations] = useState('');
  const [fears, setFears] = useState('');
  const [speechPatterns, setSpeechPatterns] = useState('');
  const [quirks, setQuirks] = useState('');

  // Other
  const [backstory, setBackstory] = useState('');
  const [isProtagonist, setIsProtagonist] = useState(false);
  const [generateReference, setGenerateReference] = useState(true);

  // Randomize all fields for quick testing
  const handleRandomize = () => {
    // Random name and aliases
    setName(randomElement(RANDOM_NAMES));
    const aliasIndex = Math.floor(Math.random() * RANDOM_ALIASES.length);
    setAliases(RANDOM_ALIASES[aliasIndex].join(', '));

    // Random physical attributes
    setGender(randomElement(GENDER_OPTIONS));
    setAgeRange(randomElement(AGE_RANGE_OPTIONS));
    setBuild(randomElement(BUILD_OPTIONS));
    setHeight(randomElement(HEIGHT_OPTIONS));
    setSkinTone(randomElement(SKIN_TONE_OPTIONS));

    // Random hair
    setHairColor(randomElement(HAIR_COLOR_OPTIONS));
    setHairStyle(randomElement(HAIR_STYLE_OPTIONS));

    // Random face
    setEyeColor(randomElement(EYE_COLOR_OPTIONS));
    setFacialFeatures(randomElements(FACIAL_FEATURES_OPTIONS, Math.floor(Math.random() * 3) + 1));
    setDistinctiveMarks(
      Math.random() > 0.3
        ? randomElements(DISTINCTIVE_MARKS_OPTIONS.filter(m => m !== 'none'), Math.floor(Math.random() * 2) + 1)
        : ['none']
    );

    // Random style
    setArtStyle(randomElement(ART_STYLE_OPTIONS));
    setCostumeStyle(randomElement(COSTUME_STYLE_OPTIONS));
    const colors = randomElements(PRIMARY_COLORS, 3);
    setPrimaryColor(colors[0]);
    setSecondaryColor(colors[1]);
    setAccentColor(colors[2]);

    // Random personality
    setTraits(randomElement(RANDOM_TRAITS));
    setMotivations(randomElement(RANDOM_MOTIVATIONS));
    setFears(randomElement(RANDOM_FEARS));
    setSpeechPatterns(randomElement(RANDOM_SPEECH_PATTERNS));
    setQuirks(randomElement(RANDOM_QUIRKS));

    // Random backstory
    setBackstory(randomElement(RANDOM_BACKSTORIES));
    setIsProtagonist(Math.random() > 0.5);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const visualTags: CharacterVisualTags = {
      gender: gender as GenderOption,
      ageRange: ageRange as AgeRangeOption,
      build: build as BuildOption,
      height: height as HeightOption,
      skinTone: skinTone as SkinToneOption,
      hairColor: hairColor as HairColorOption,
      hairStyle: hairStyle as HairStyleOption,
      eyeColor: eyeColor as EyeColorOption,
      artStyle: artStyle as ArtStyleOption,
      costumeStyle: costumeStyle as CostumeStyleOption,
      primaryColor: primaryColor as PrimaryColor,
      ...(facialFeatures.length > 0 && { facialFeatures }),
      ...(distinctiveMarks.length > 0 && { distinctiveMarks }),
      ...(secondaryColor && { secondaryColor: secondaryColor as PrimaryColor }),
      ...(accentColor && { accentColor: accentColor as PrimaryColor }),
    };

    onSubmit({
      name,
      aliases: aliases.split(',').map((a) => a.trim()).filter(Boolean),
      visualTags,
      personality: {
        coreTraits: traits.split(',').map((t) => t.trim()).filter(Boolean),
        motivations: motivations ? motivations.split(',').map((m) => m.trim()).filter(Boolean) : undefined,
        fears: fears ? fears.split(',').map((f) => f.trim()).filter(Boolean) : undefined,
        speechPatterns: speechPatterns || undefined,
        quirks: quirks ? quirks.split(',').map((q) => q.trim()).filter(Boolean) : undefined,
      },
      backstory: backstory || undefined,
      isProtagonist,
      generateReference,
    });
  };

  const canSubmit =
    name.length > 0 &&
    gender &&
    ageRange &&
    build &&
    height &&
    skinTone &&
    hairColor &&
    hairStyle &&
    eyeColor &&
    artStyle &&
    costumeStyle &&
    primaryColor &&
    traits.length > 0 &&
    !isLoading;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-6 w-6" />
              Create Character with Visual Profile
            </CardTitle>
            <CardDescription>
              Select visual attributes to generate consistent character art across all panels
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleRandomize}
            className="flex items-center gap-2"
          >
            <Shuffle className="h-4 w-4" />
            Randomize
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Info Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <User className="h-5 w-5" />
              Basic Info
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Name <span className="text-destructive">*</span></label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Character name"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Aliases</label>
                <Input
                  value={aliases}
                  onChange={(e) => setAliases(e.target.value)}
                  placeholder="Comma-separated aliases"
                />
              </div>
            </div>
          </div>

          {/* Physical Attributes Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <User className="h-5 w-5" />
              Physical Attributes
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <TagSelect
                label="Gender"
                value={gender}
                onChange={setGender}
                options={GENDER_OPTIONS}
                required
              />
              <TagSelect
                label="Age Range"
                value={ageRange}
                onChange={setAgeRange}
                options={AGE_RANGE_OPTIONS}
                required
              />
              <TagSelect
                label="Build"
                value={build}
                onChange={setBuild}
                options={BUILD_OPTIONS}
                required
              />
              <TagSelect
                label="Height"
                value={height}
                onChange={setHeight}
                options={HEIGHT_OPTIONS}
                required
              />
              <TagSelect
                label="Skin Tone"
                value={skinTone}
                onChange={setSkinTone}
                options={SKIN_TONE_OPTIONS}
                required
              />
            </div>
          </div>

          {/* Hair Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Hair</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TagSelect
                label="Hair Color"
                value={hairColor}
                onChange={setHairColor}
                options={HAIR_COLOR_OPTIONS}
                required
              />
              <TagSelect
                label="Hair Style"
                value={hairStyle}
                onChange={setHairStyle}
                options={HAIR_STYLE_OPTIONS}
                required
              />
            </div>
          </div>

          {/* Face Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Face</h3>
            <div className="space-y-4">
              <TagSelect
                label="Eye Color"
                value={eyeColor}
                onChange={setEyeColor}
                options={EYE_COLOR_OPTIONS}
                required
              />
              <MultiTagSelect
                label="Facial Features"
                value={facialFeatures}
                onChange={setFacialFeatures}
                options={FACIAL_FEATURES_OPTIONS}
              />
              <MultiTagSelect
                label="Distinctive Marks"
                value={distinctiveMarks}
                onChange={setDistinctiveMarks}
                options={DISTINCTIVE_MARKS_OPTIONS}
              />
            </div>
          </div>

          {/* Style Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Shirt className="h-5 w-5" />
              Style & Costume
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TagSelect
                label="Art Style"
                value={artStyle}
                onChange={setArtStyle}
                options={ART_STYLE_OPTIONS}
                required
              />
              <TagSelect
                label="Costume Style"
                value={costumeStyle}
                onChange={setCostumeStyle}
                options={COSTUME_STYLE_OPTIONS}
                required
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <TagSelect
                label="Primary Color"
                value={primaryColor}
                onChange={setPrimaryColor}
                options={PRIMARY_COLORS}
                required
              />
              <TagSelect
                label="Secondary Color"
                value={secondaryColor}
                onChange={setSecondaryColor}
                options={PRIMARY_COLORS}
              />
              <TagSelect
                label="Accent Color"
                value={accentColor}
                onChange={setAccentColor}
                options={PRIMARY_COLORS}
              />
            </div>
          </div>

          {/* Personality Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              Personality
            </h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Core Traits <span className="text-destructive">*</span></label>
                <Input
                  value={traits}
                  onChange={(e) => setTraits(e.target.value)}
                  placeholder="Comma-separated traits: brave, curious, impulsive..."
                  required
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Motivations</label>
                  <Input
                    value={motivations}
                    onChange={(e) => setMotivations(e.target.value)}
                    placeholder="justice, revenge, love..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Fears</label>
                  <Input
                    value={fears}
                    onChange={(e) => setFears(e.target.value)}
                    placeholder="failure, betrayal, the dark..."
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Speech Patterns</label>
                  <Input
                    value={speechPatterns}
                    onChange={(e) => setSpeechPatterns(e.target.value)}
                    placeholder="formal, slang, poetic..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Quirks</label>
                  <Input
                    value={quirks}
                    onChange={(e) => setQuirks(e.target.value)}
                    placeholder="fidgets, hums, collects coins..."
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Backstory Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Backstory</h3>
            <Textarea
              value={backstory}
              onChange={(e) => setBackstory(e.target.value)}
              placeholder="Their history and background..."
              className="min-h-[100px]"
            />
          </div>

          {/* Options Section */}
          <div className="space-y-4 border-t pt-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isProtagonist"
                  checked={isProtagonist}
                  onChange={(e) => setIsProtagonist(e.target.checked)}
                  className="h-4 w-4"
                />
                <label htmlFor="isProtagonist" className="text-sm font-medium">
                  Protagonist character
                </label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="generateReference"
                  checked={generateReference}
                  onChange={(e) => setGenerateReference(e.target.checked)}
                  className="h-4 w-4"
                />
                <label htmlFor="generateReference" className="text-sm font-medium flex items-center gap-1">
                  <Wand2 className="h-4 w-4" />
                  Generate reference image
                </label>
              </div>
            </div>
          </div>

          {/* Submit */}
          <Button type="submit" className="w-full" size="lg" disabled={!canSubmit}>
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                {generateReference ? 'Creating & Generating Reference...' : 'Creating...'}
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4 mr-2" />
                Create Character
              </>
            )}
          </Button>

          {error && (
            <p className="text-sm text-destructive text-center">{error.message}</p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
