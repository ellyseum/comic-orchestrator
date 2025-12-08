/**
 * Orchestrator Service
 *
 * Coordinates the full comic generation pipeline:
 * - Story planning
 * - Layout generation
 * - Scene management
 * - Character context building with memory retrieval
 * - Dialogue generation
 * - Lettering
 * - Art prompt generation
 * - Memory persistence
 */

import { v4 as uuidv4 } from 'uuid';
import {
  type CharacterProfile,
  type StoryConstraints,
  type StoryPlan,
  type LayoutPlan,
  type LayoutPage,
  type LayoutPanel,
  type ScenePanel,
  type MemoryDocument,
  type IssueSummaryEvent,
  type StoryAct,
  type StoryPage,
  type StoryBeat,
  type PanelCharacterAction,
  type PanelDialoguePlan,
  type LetteringPlan,
  type PanelArtPromptPlan,
  type CharacterVisualTags,
  type CharacterVisualProfile,
} from '@comic-orchestrator/shared';

import {
  runStoryOrchestrator,
  runLayoutEngine,
  runSceneManager,
  runCharacterContextBuilder,
  runCharacterActor,
  runLetteringEngine,
  runPanelArtPromptGenerator,
  runCharacterMemoryWriter,
  runPanelImageGenerator,
  generateCharacterReference,
  analyzeCharacterImage,
  fetchImageForAnalysis,
  buildPhysicalDescription,
  buildCostumeDescription,
} from '@comic-orchestrator/llm-agents';

import {
  prisma,
  connectDatabase,
  disconnectDatabase,
  createIssue,
  updateIssue,
  createPage,
  createPanel,
  getCharacterById,
  createMemory,
  setMemoryVectorId,
  getPanelById,
  getPanelsAwaitingImage,
  updatePanelImage,
  markPanelImageGenerating,
  markPanelImageFailed,
  createCharacter,
  updateCharacter,
} from '@comic-orchestrator/doc-store';

import {
  QdrantClient,
  EmbeddingPipeline,
} from '@comic-orchestrator/vector-store';

// ============================================================================
// Types
// ============================================================================

export interface GenerateIssueInput {
  premise: string;
  characterIds: string[];
  constraints?: Partial<StoryConstraints>;
}

export interface GenerateIssueResult {
  issueId: string;
  title: string;
  pageCount: number;
}

interface PanelGenerationResult {
  panelId: string;
  dialoguePlan: PanelDialoguePlan;
  letteringPlan: LetteringPlan;
  artPromptPlan: PanelArtPromptPlan;
}

export interface GenerateIssueImagesResult {
  generated: number;
  failed: number;
  panelResults: Array<{
    panelId: string;
    success: boolean;
    imageUrl?: string;
    error?: string;
  }>;
}

export interface RegeneratePanelImageResult {
  success: boolean;
  imageUrl?: string;
  error?: string;
}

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

export interface CreateCharacterWithVisualsResult {
  id: string;
  name: string;
  visualProfile?: CharacterVisualProfile;
  referenceImageUrl?: string | null;
  canonicalPromptPrefix?: string | null;
}

// ============================================================================
// Orchestrator Service
// ============================================================================

export class OrchestratorService {
  private qdrantClient: QdrantClient;
  private embeddingPipeline: EmbeddingPipeline;
  private initialized = false;
  private characterIdMap: Map<string, string> = new Map(); // Maps LLM-returned IDs to database UUIDs

  constructor() {
    this.qdrantClient = new QdrantClient();
    this.embeddingPipeline = new EmbeddingPipeline();
  }

  /**
   * Resolve a character ID from LLM output to actual database UUID
   * The LLM might return UUIDs, names, or other identifiers
   */
  private resolveCharacterId(llmCharacterId: string, characters: CharacterProfile[]): string | null {
    // Check if it's already a valid UUID in our map
    if (this.characterIdMap.has(llmCharacterId)) {
      return this.characterIdMap.get(llmCharacterId)!;
    }

    // Check if it's a direct match to a character ID
    const directMatch = characters.find((c) => c.id === llmCharacterId);
    if (directMatch) {
      this.characterIdMap.set(llmCharacterId, directMatch.id);
      return directMatch.id;
    }

    // Check if it matches a character name (case-insensitive)
    const nameMatch = characters.find(
      (c) => c.name.toLowerCase() === llmCharacterId.toLowerCase() ||
             c.name.toLowerCase().includes(llmCharacterId.toLowerCase()) ||
             llmCharacterId.toLowerCase().includes(c.name.toLowerCase())
    );
    if (nameMatch) {
      this.characterIdMap.set(llmCharacterId, nameMatch.id);
      return nameMatch.id;
    }

    // Check if the LLM ID contains any character name
    const containsMatch = characters.find((c) => {
      const nameParts = c.name.toLowerCase().split(/\s+/);
      return nameParts.some((part) => llmCharacterId.toLowerCase().includes(part));
    });
    if (containsMatch) {
      this.characterIdMap.set(llmCharacterId, containsMatch.id);
      return containsMatch.id;
    }

    console.warn(`   ⚠️ Could not resolve character ID: ${llmCharacterId}`);
    return null;
  }

  /**
   * Initialize the orchestrator (connect to databases)
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;

    await connectDatabase();
    
    // Qdrant is optional - only initialize if configured
    try {
      await this.qdrantClient.ensureCollections();
      console.log('📊 Vector store connected');
    } catch (error) {
      console.warn('⚠️ Vector store not available - memory features disabled:', (error as Error).message);
    }
    
    this.initialized = true;
    console.log('🎬 Orchestrator service initialized');
  }

  /**
   * Shutdown the orchestrator
   */
  async shutdown(): Promise<void> {
    await disconnectDatabase();
    this.initialized = false;
    console.log('🎬 Orchestrator service shutdown');
  }

  /**
   * Generate a complete comic issue from a premise
   */
  async generateIssueFromPremise(
    input: GenerateIssueInput
  ): Promise<GenerateIssueResult> {
    console.log('🎬 Starting issue generation...');
    console.log(`   Premise: ${input.premise.substring(0, 100)}...`);
    console.log(`   Characters: ${input.characterIds.length}`);

    // 1. Load character profiles
    const characters = await this.loadCharacterProfiles(input.characterIds);
    console.log(`✅ Loaded ${characters.length} character profiles`);

    // 2. Build constraints with defaults
    const constraints: StoryConstraints = {
      page_count: input.constraints?.page_count ?? 22,
      tone: input.constraints?.tone ?? 'dramatic',
      act_structure: input.constraints?.act_structure ?? 3,
      genre: input.constraints?.genre,
      themes: input.constraints?.themes,
    };

    // 3. Create Issue record
    const issue = await createIssue({
      title: 'Generating...', // Will update after story plan
      issueNumber: await this.getNextIssueNumber(),
      premise: input.premise,
      themes: constraints.themes,
    });
    console.log(`✅ Created issue: ${issue.id}`);

    try {
      // 4. Generate Story Plan
      console.log('📖 Generating story plan...');
      const storyPlan = await runStoryOrchestrator({
        premise: input.premise,
        characters,
        constraints,
      });
      console.log(`✅ Story plan: "${storyPlan.meta.issue_title}" with ${storyPlan.acts.length} acts`);

      // Update issue with title
      await updateIssue(issue.id, {
        title: storyPlan.meta.issue_title,
        status: 'GENERATING_PAGES',
      });

      // 5. Generate layouts for all pages
      console.log('📐 Generating page layouts...');
      const layoutPlan = await this.generateLayouts(storyPlan);
      console.log(`✅ Generated layouts for ${layoutPlan.pages.length} pages`);

      // 6. Process each page (deduplicate by page_number to avoid constraint violations)
      const issueSummaryEvents: IssueSummaryEvent[] = [];
      const processedPageNumbers = new Set<number>();

      for (const act of storyPlan.acts) {
        for (const storyPage of act.pages) {
          // Skip if we've already processed this page number
          if (processedPageNumbers.has(storyPage.page_number)) {
            console.warn(`   ⚠️ Skipping duplicate page ${storyPage.page_number}`);
            continue;
          }
          processedPageNumbers.add(storyPage.page_number);
          
          console.log(`📄 Processing page ${storyPage.page_number}...`);

          const layoutPage = layoutPlan.pages.find(
            (p: LayoutPage) => p.page_number === storyPage.page_number
          );
          if (!layoutPage) {
            console.warn(`   ⚠️ No layout found for page ${storyPage.page_number}`);
            continue;
          }

          // Generate scene plan for page
          const scenePlan = await runSceneManager({
            page_number: storyPage.page_number,
            beats: storyPage.beats,
            layout: layoutPage,
            characters,
          });

          // Create Page record
          const pageRecord = await createPage({
            issueId: issue.id,
            pageNumber: storyPage.page_number,
            layoutData: JSON.parse(JSON.stringify(layoutPage)),
            sceneDescription: storyPage.purpose,
            mood: storyPage.impact_level,
          });

          // Process each panel on the page
          for (let panelIndex = 0; panelIndex < scenePlan.panels.length; panelIndex++) {
            const scenePanel = scenePlan.panels[panelIndex]!;
            await this.processPanel({
              pageRecord,
              scenePanel,
              layoutPage,
              characters,
              issueId: issue.id,
              panelIndex,
            });
          }

          // Collect summary events for memory writer
          issueSummaryEvents.push({
            page_number: storyPage.page_number,
            summary: storyPage.purpose,
            characters_involved: storyPage.beats.flatMap((b: StoryBeat) => b.focus_characters),
            emotional_impact: storyPage.impact_level,
          });
        }
      }

      // 7. Generate and store character memories
      console.log('🧠 Generating character memories...');
      await this.generateAndStoreMemories({
        issueId: issue.id,
        issueSummary: this.buildIssueSummary(storyPlan),
        characters,
        events: issueSummaryEvents,
      });

      // 8. Mark issue as complete
      await updateIssue(issue.id, { status: 'COMPLETE' });
      console.log(`✅ Issue generation complete: ${issue.id}`);

      return {
        issueId: issue.id,
        title: storyPlan.meta.issue_title,
        pageCount: storyPlan.meta.target_page_count,
      };
    } catch (error) {
      // Mark issue as failed
      await updateIssue(issue.id, { status: 'DRAFT' });
      throw error;
    }
  }

  // --------------------------------------------------------------------------
  // Private Methods
  // --------------------------------------------------------------------------

  /**
   * Load character profiles from database
   */
  private async loadCharacterProfiles(
    characterIds: string[]
  ): Promise<CharacterProfile[]> {
    const profiles: CharacterProfile[] = [];

    for (const id of characterIds) {
      const character = await getCharacterById(id);
      if (character) {
        // Extract appearance/personality from JSON fields
        const appearance = character.appearance as Record<string, unknown> | null;
        const personality = character.personality as Record<string, unknown> | null;
        
        profiles.push({
          id: character.id,
          name: character.name,
          alias: character.aliases?.[0],
          description: character.backstory ?? `${character.name} is a character in the story.`,
          appearance: (appearance?.description as string) ?? 'No appearance description available',
          costume: (appearance?.costume as string) ?? undefined,
          personality: (personality?.traits as string) ?? 'No personality description available',
          powers: (personality?.powers as string[]) ?? undefined,
          weaknesses: (personality?.weaknesses as string[]) ?? undefined,
        });
      }
    }

    return profiles;
  }

  /**
   * Generate layouts for all pages in the story plan
   */
  private async generateLayouts(storyPlan: StoryPlan): Promise<LayoutPlan> {
    const pageMetadata = storyPlan.acts.flatMap((act: StoryAct) =>
      act.pages.map((page: StoryPage) => ({
        page_number: page.page_number,
        impact_level: page.impact_level,
        beat_count: page.beats.length,
        character_count: new Set(page.beats.flatMap((b: StoryBeat) => b.focus_characters)).size,
        is_double_spread_candidate: page.impact_level === 'critical',
      }))
    );

    return runLayoutEngine({ pages: pageMetadata });
  }

  /**
   * Process a single panel: context, dialogue, lettering, art prompt
   */
  private async processPanel(args: {
    pageRecord: { id: string };
    scenePanel: ScenePanel;
    layoutPage: LayoutPage;
    characters: CharacterProfile[];
    issueId: string;
    panelIndex: number;
  }): Promise<PanelGenerationResult> {
    const { pageRecord, scenePanel, layoutPage, characters, panelIndex } = args;
    const layoutPanel = layoutPage.panels.find((p: LayoutPanel) => p.panel_id === scenePanel.panel_id);

    // 1. Retrieve character memories from vector store
    const characterContextInput = await this.buildCharacterContextInput(
      scenePanel,
      characters
    );

    // 2. Build character context
    const contextPlan = await runCharacterContextBuilder(characterContextInput);

    // 3. Generate dialogue
    const dialoguePlan = await runCharacterActor({
      panel_id: scenePanel.panel_id,
      panel_summary: scenePanel.summary,
      character_context: contextPlan.character_context,
    });

    // 4. Generate lettering
    const letteringPlan = await runLetteringEngine({
      panel_id: scenePanel.panel_id,
      panel_layout: layoutPanel ?? {
        panel_id: scenePanel.panel_id,
        type: 'standard',
        bbox: { x: 0, y: 0, w: 1, h: 1 },
        z_index: 0,
        skew: null,
      },
      dialogue_blocks: dialoguePlan.dialogue_blocks,
      panel_sfx: dialoguePlan.panel_sfx,
      character_context: contextPlan.character_context,
    });

    // 5. Generate art prompt
    const artPromptPlan = await runPanelArtPromptGenerator({
      panel_id: scenePanel.panel_id,
      panel_summary: scenePanel.summary,
      location: scenePanel.location,
      camera: scenePanel.camera,
      tone: scenePanel.tone,
      characters: scenePanel.characters.map((c: PanelCharacterAction) => {
        const resolvedId = this.resolveCharacterId(c.character_id, characters);
        const profile = resolvedId ? characters.find((p: CharacterProfile) => p.id === resolvedId) : null;
        return {
          character_id: resolvedId ?? c.character_id,
          action: c.action,
          emotional_state: c.emotional_state,
          appearance: profile?.appearance ?? 'unknown',
          costume: profile?.costume,
        };
      }),
      style_preferences: {
        style: 'modern_comic',
        influences: ['Marvel', 'dynamic poses'],
      },
    });

    // 6. Persist Panel record
    const panelRecord = await createPanel({
      pageId: pageRecord.id,
      panelNumber: panelIndex + 1,
      slotId: layoutPanel?.panel_id,
      sceneDescription: scenePanel.summary,
      cameraAngle: scenePanel.camera,
      artPrompt: artPromptPlan.positive_prompt,
      artPromptMeta: {
        negative_prompt: artPromptPlan.negative_prompt,
        tone_tags: artPromptPlan.tone_tags,
        style_tags: artPromptPlan.style_tags,
        camera: scenePanel.camera,
        tone: scenePanel.tone,
      },
    });

    // 7. Persist dialogue lines with global line ordering per panel
    let globalLineOrder = 1;
    for (const block of dialoguePlan.dialogue_blocks) {
      // Resolve the character ID from LLM output
      const resolvedCharacterId = this.resolveCharacterId(block.character_id, characters);
      
      for (let i = 0; i < block.lines.length; i++) {
        const lineText = block.lines[i];
        if (!lineText) continue;
        
        await prisma.dialogueLine.create({
          data: {
            id: uuidv4(),
            panelId: panelRecord.id,
            characterId: resolvedCharacterId, // Can be null if character not found
            lineOrder: globalLineOrder++,
            text: lineText,
            speakerType: resolvedCharacterId ? 'CHARACTER' : 'NARRATOR',
          },
        });
      }

      // Store inner thought if present
      if (block.inner_thought && resolvedCharacterId) {
        await prisma.dialogueLine.create({
          data: {
            id: uuidv4(),
            panelId: panelRecord.id,
            characterId: resolvedCharacterId,
            lineOrder: globalLineOrder++,
            text: block.inner_thought,
            speakerType: 'INTERNAL_MONOLOGUE',
          },
        });
      }
    }

    // 8. Persist lettering instructions
    for (const bubble of letteringPlan.bubbles) {
      const elementType = this.mapBubbleTypeToLetteringElement(bubble.bubble_type);
      await prisma.letteringInstruction.create({
        data: {
          id: uuidv4(),
          panelId: panelRecord.id,
          elementType,
          bubbleStyle: bubble.bubble_type,
          fontStyle: bubble.style_id,
          position: { hint: bubble.position_hint, character_id: bubble.character_id },
        },
      });

      // Link to dialogue line if this is speech
      if (bubble.text) {
        // The dialogue line was already created above
      }
    }

    // 9. Persist SFX
    for (const sfx of letteringPlan.sfx) {
      await prisma.letteringInstruction.create({
        data: {
          id: uuidv4(),
          panelId: panelRecord.id,
          elementType: 'SFX',
          sfxText: sfx.text,
          sfxStyle: { style_id: sfx.style_id },
          position: { hint: sfx.position_hint },
        },
      });
    }

    return {
      panelId: panelRecord.id,
      dialoguePlan,
      letteringPlan,
      artPromptPlan,
    };
  }

  /**
   * Build character context input with memory retrieval
   */
  private async buildCharacterContextInput(
    scenePanel: ScenePanel,
    characters: CharacterProfile[]
  ): Promise<{
    panel_id: string;
    panel_summary: string;
    characters: Array<{
      character_id: string;
      profile: CharacterProfile;
      memories: MemoryDocument[];
    }>;
  }> {
    const characterData = [];

    for (const panelChar of scenePanel.characters) {
      // Resolve the LLM-returned character ID to actual database UUID
      const resolvedId = this.resolveCharacterId(panelChar.character_id, characters);
      if (!resolvedId) continue;

      const profile = characters.find((c) => c.id === resolvedId);
      if (!profile) continue;

      // Retrieve relevant memories from vector store
      const searchQuery = `${scenePanel.summary} ${panelChar.action} ${panelChar.emotional_state}`;
      let memories: MemoryDocument[] = [];

      try {
        const searchResults = await this.embeddingPipeline.searchSimilarMemories(
          searchQuery,
          {
            characterId: resolvedId,
            topK: 5,
          }
        );

        memories = searchResults.map((r) => ({
          id: r.memoryId,
          summary: r.summary,
          emotional_impact: 'medium',
          relationship_changes: [],
          growth_notes: '',
        }));
      } catch (error) {
        // Vector search failed, continue without memories
        console.warn(`   ⚠️ Memory retrieval failed for ${resolvedId}`);
      }

      characterData.push({
        character_id: resolvedId,
        profile,
        memories,
      });
    }

    return {
      panel_id: scenePanel.panel_id,
      panel_summary: scenePanel.summary,
      characters: characterData,
    };
  }

  /**
   * Generate character memories and store them
   */
  private async generateAndStoreMemories(args: {
    issueId: string;
    issueSummary: string;
    characters: CharacterProfile[];
    events: IssueSummaryEvent[];
  }): Promise<void> {
    const memoryPlan = await runCharacterMemoryWriter({
      issue_id: args.issueId,
      issue_summary: args.issueSummary,
      characters: args.characters,
      events: args.events,
    });

    for (const charMemories of memoryPlan.character_memories) {
      for (const memory of charMemories.memories) {
        // 1. Create memory record in Postgres
        const memoryRecord = await createMemory(
          charMemories.character_id,
          {
            content: memory.summary,
            summary: memory.summary,
            memoryType: 'EXPERIENCE',
            emotional: memory.emotional_impact,
            importance: this.emotionalImpactToNumber(memory.emotional_impact),
            issueId: args.issueId,
          }
        );

        // 2. Embed and store in vector database
        try {
          await this.embeddingPipeline.embedAndStoreCharacterMemory({
            id: memoryRecord.id,
            characterId: charMemories.character_id,
            summary: memory.summary,
            memoryType: 'EXPERIENCE',
            emotional: memory.emotional_impact,
            importance: this.emotionalImpactToNumber(memory.emotional_impact),
            issueId: args.issueId,
          });

          // 3. Update memory record with vector ID (using memory ID as vector ID)
          await setMemoryVectorId(memoryRecord.id, memoryRecord.id);
        } catch (error) {
          console.warn(`   ⚠️ Failed to embed memory ${memoryRecord.id}`);
        }
      }
    }

    console.log(`✅ Stored ${memoryPlan.character_memories.reduce((sum: number, c: { memories: unknown[] }) => sum + c.memories.length, 0)} memories`);
  }

  /**
   * Build a summary of the issue for memory generation
   */
  private buildIssueSummary(storyPlan: StoryPlan): string {
    const actSummaries = storyPlan.acts.map(
      (act) => `${act.label}: ${act.summary}`
    );
    return `${storyPlan.meta.issue_title}\n\n${actSummaries.join('\n\n')}`;
  }

  /**
   * Get the next issue number
   */
  private async getNextIssueNumber(): Promise<number> {
    const lastIssue = await prisma.issue.findFirst({
      orderBy: { issueNumber: 'desc' },
      select: { issueNumber: true },
    });
    return (lastIssue?.issueNumber ?? 0) + 1;
  }

  /**
   * Convert emotional impact string to numeric importance
   */
  private emotionalImpactToNumber(impact: string): number {
    const mapping: Record<string, number> = {
      low: 2,
      medium: 5,
      high: 8,
      severe: 10,
    };
    return mapping[impact] ?? 5;
  }

  /**
   * Map bubble type to LetteringElement enum
   */
  private mapBubbleTypeToLetteringElement(bubbleType: string): 'SPEECH_BUBBLE' | 'THOUGHT_BUBBLE' | 'CAPTION_BOX' | 'SFX' | 'TITLE' | 'SUBTITLE' {
    const mapping: Record<string, 'SPEECH_BUBBLE' | 'THOUGHT_BUBBLE' | 'CAPTION_BOX' | 'SFX' | 'TITLE' | 'SUBTITLE'> = {
      dialogue: 'SPEECH_BUBBLE',
      speech: 'SPEECH_BUBBLE',
      thought: 'THOUGHT_BUBBLE',
      narration: 'CAPTION_BOX',
      caption: 'CAPTION_BOX',
      sfx: 'SFX',
      whisper: 'SPEECH_BUBBLE',
      shout: 'SPEECH_BUBBLE',
      title: 'TITLE',
      subtitle: 'SUBTITLE',
    };
    return mapping[bubbleType.toLowerCase()] ?? 'SPEECH_BUBBLE';
  }

  // --------------------------------------------------------------------------
  // Image Generation Methods
  // --------------------------------------------------------------------------

  /**
   * Generate images for all panels in an issue that have art prompts
   */
  async generateIssueImages(issueId: string): Promise<GenerateIssueImagesResult> {
    console.log(`\n🖼️ Starting image generation for issue ${issueId}...`);

    const panels = await getPanelsAwaitingImage(issueId);
    console.log(`   Found ${panels.length} panels awaiting image generation`);

    const results: GenerateIssueImagesResult['panelResults'] = [];
    let generated = 0;
    let failed = 0;

    // Process panels sequentially to avoid rate limits
    for (const panel of panels) {
      try {
        // Mark as generating
        await markPanelImageGenerating(panel.id);

        // Parse art prompt metadata
        const meta = panel.artPromptMeta as {
          negative_prompt?: string;
          tone_tags?: string[];
          style_tags?: string[];
        } | null;

        const imageResult = await runPanelImageGenerator({
          panelId: panel.id,
          positivePrompt: panel.artPrompt!,
          negativePrompt: meta?.negative_prompt,
          aspectRatio: '4:3',
          styleHints: {
            style: 'comic book',
          },
        });

        // Update panel with image data
        await updatePanelImage(panel.id, {
          imageUrl: imageResult.imageUrl,
          imageStoragePath: imageResult.storagePath,
          imageMimeType: imageResult.mimeType,
          imageGeneratedAt: imageResult.generatedAt,
        });

        results.push({ panelId: panel.id, success: true, imageUrl: imageResult.imageUrl });
        generated++;

        // Rate limiting delay between images (1 second)
        await this.sleep(1000);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error(`   ❌ Failed to generate image for panel ${panel.id}: ${errorMessage}`);

        await markPanelImageFailed(panel.id);
        results.push({ panelId: panel.id, success: false, error: errorMessage });
        failed++;
      }
    }

    console.log(`✅ Image generation complete: ${generated} generated, ${failed} failed`);

    return { generated, failed, panelResults: results };
  }

  /**
   * Regenerate image for a single panel
   */
  async regeneratePanelImage(panelId: string): Promise<RegeneratePanelImageResult> {
    const panel = await getPanelById(panelId);
    if (!panel) {
      return { success: false, error: `Panel not found: ${panelId}` };
    }
    if (!panel.artPrompt) {
      return { success: false, error: `Panel has no art prompt: ${panelId}` };
    }

    try {
      await markPanelImageGenerating(panel.id);

      const meta = panel.artPromptMeta as { negative_prompt?: string } | null;
      const newVariant = (panel.imageVariant ?? 0) + 1;

      const imageResult = await runPanelImageGenerator({
        panelId: panel.id,
        positivePrompt: panel.artPrompt,
        negativePrompt: meta?.negative_prompt,
        aspectRatio: '4:3',
        variant: newVariant,
      });

      await updatePanelImage(panel.id, {
        imageUrl: imageResult.imageUrl,
        imageStoragePath: imageResult.storagePath,
        imageMimeType: imageResult.mimeType,
        imageGeneratedAt: imageResult.generatedAt,
        imageVariant: newVariant,
      });

      return { success: true, imageUrl: imageResult.imageUrl };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      await markPanelImageFailed(panel.id);
      return { success: false, error: errorMessage };
    }
  }

  /**
   * Sleep for a given number of milliseconds
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // --------------------------------------------------------------------------
  // Character Creation with Visual Profile
  // --------------------------------------------------------------------------

  /**
   * Create a character with visual tags and optional reference image generation
   *
   * This method:
   * 1. Creates the character with basic info and tags
   * 2. Optionally generates a reference sheet image
   * 3. Analyzes the reference image to extract detailed visual description
   * 4. Updates the character with the visual profile and canonical prompt prefix
   */
  async createCharacterWithVisuals(
    input: CreateCharacterWithVisualsInput
  ): Promise<CreateCharacterWithVisualsResult> {
    const generateReference = input.generateReference ?? true;

    console.log(`\n🎨 Creating character with visual profile: ${input.name}`);

    // Build appearance from tags for backward compatibility
    const appearance = {
      physicalDescription: buildPhysicalDescription(input.visualTags),
      clothing: buildCostumeDescription(input.visualTags),
      distinctiveFeatures: input.visualTags.distinctiveMarks?.map(m => m.replace(/-/g, ' ')) ?? [],
    };

    // Create the character first
    const character = await createCharacter({
      name: input.name,
      aliases: input.aliases,
      appearance,
      personality: {
        traits: input.personality.coreTraits,
        mannerisms: [],
        speechPatterns: input.personality.speechPatterns
          ? [input.personality.speechPatterns]
          : [],
        motivations: input.personality.motivations ?? [],
        fears: input.personality.fears,
        quirks: input.personality.quirks,
      },
      backstory: input.backstory,
      relationships: input.relationships,
      isProtagonist: input.isProtagonist,
    });

    console.log(`   ✅ Character created: ${character.id}`);

    if (!generateReference) {
      // Return without reference image
      return {
        id: character.id,
        name: character.name,
        visualProfile: {
          tags: input.visualTags,
        },
      };
    }

    try {
      // Generate reference image
      console.log('   🖼️ Generating reference sheet...');
      const refResult = await generateCharacterReference({
        characterId: character.id,
        characterName: character.name,
        visualTags: input.visualTags,
      });

      console.log(`   ✅ Reference image generated: ${refResult.referenceImageUrl}`);

      // Analyze the generated image to extract detailed description
      console.log('   🔍 Analyzing reference image...');
      const { imageData, mimeType } = await fetchImageForAnalysis(
        refResult.referenceImageUrl
      );

      const analysis = await analyzeCharacterImage({
        imageData,
        mimeType,
        characterName: character.name,
      });

      console.log('   ✅ Image analysis complete');

      // Build the visual profile
      const visualProfile: CharacterVisualProfile = {
        tags: input.visualTags,
        referenceImage: {
          imageUrl: refResult.referenceImageUrl,
          storagePath: refResult.referenceImagePath,
          generationPrompt: refResult.generationPrompt,
          analyzedDescription: analysis.detailedDescription,
          generatedAt: new Date(),
        },
        visualAnchors: analysis.visualAnchors,
        canonicalPromptPrefix: analysis.canonicalPromptPrefix,
      };

      // Update the character with visual profile
      await updateCharacter(character.id, {
        visualProfile: visualProfile as unknown as Record<string, unknown>,
        referenceImageUrl: refResult.referenceImageUrl,
        referenceImagePath: refResult.referenceImagePath,
        canonicalPromptPrefix: analysis.canonicalPromptPrefix,
      });

      console.log(`   ✅ Character visual profile saved\n`);

      return {
        id: character.id,
        name: character.name,
        visualProfile,
        referenceImageUrl: refResult.referenceImageUrl,
        canonicalPromptPrefix: analysis.canonicalPromptPrefix,
      };
    } catch (error) {
      // If reference generation fails, still return the character
      console.error('   ⚠️ Reference generation failed:', error);
      console.log('   Character created without reference image\n');

      return {
        id: character.id,
        name: character.name,
        visualProfile: {
          tags: input.visualTags,
        },
      };
    }
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

let orchestratorInstance: OrchestratorService | null = null;

export function getOrchestrator(): OrchestratorService {
  if (!orchestratorInstance) {
    orchestratorInstance = new OrchestratorService();
  }
  return orchestratorInstance;
}

export function resetOrchestrator(): void {
  orchestratorInstance = null;
}
