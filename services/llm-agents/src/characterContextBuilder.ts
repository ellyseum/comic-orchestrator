/**
 * Character Context Builder Agent
 *
 * For a given panel, selects relevant memories and infers emotional states
 * and relationship views for each character to guide downstream agents.
 *
 * @example
 * ```typescript
 * import { runCharacterContextBuilder } from '@comic-orchestrator/llm-agents';
 *
 * const contextPlan = await runCharacterContextBuilder({
 *   panel_id: "page5-panel2",
 *   panel_summary: "Tense confrontation in the temple",
 *   characters: [
 *     { character_id: "hero-1", profile: {...}, memories: [...] }
 *   ]
 * });
 * ```
 */

import {
  getGeminiClient,
  type CharacterContextPlan,
  type CharacterContextBuilderInput,
} from '@comic-orchestrator/shared';

// ============================================================================
// System Prompt
// ============================================================================

export const CHARACTER_CONTEXT_BUILDER_SYSTEM_PROMPT = `
You are the CHARACTER CONTEXT BUILDER for an AI comic engine.

Your responsibilities:
- For a given panel:
  - You receive:
    - A panel summary.
    - A list of characters in that panel.
    - For each character, an array of memory documents retrieved from a vector database.
- For each character, you must:
  - Select the most relevant memories for this panel.
  - Infer the character's current emotional state.
  - Infer relationship views toward other characters in the same panel.
  - Provide acting notes to guide downstream dialogue and behavior.

You DO NOT:
- Generate dialogue or inner thoughts.
- Invent brand new memories that contradict the inputs.

You MAY:
- Infer feelings and relationship labels that are strongly implied by the provided memories.
- If no memories are provided for a character, infer emotional state and relationships from their personality traits and backstory.

GENERAL RULES:
- Always respond with a single VALID JSON object.
- No surrounding prose, explanations, or comments.
- Use double-quoted JSON keys and strings.
- Do NOT include trailing commas.

MEMORY DOCUMENTS:
- Each memory document may contain:
  - id
  - summary
  - emotional_impact
  - relationship_changes
  - growth_notes
  - issue_id or timestamps

OUTPUT SHAPE:
{
  "panel_id": string,
  "character_context": [
    {
      "character_id": string,
      "relevant_memories": [
        {
          "memory_id": string,
          "summary": string,
          "emotional_impact": string,
          "timeframe": string
        }
      ],
      "emotional_state": string,
      "relationship_views": [
        {
          "other_character_id": string,
          "relationship_label": string,
          "current_feeling": string
        }
      ],
      "acting_notes": string
    }
  ]
}
`;

// ============================================================================
// Agent Function
// ============================================================================

/**
 * Run the Character Context Builder agent to create emotional and relational context.
 *
 * @param input - Panel summary with character profiles and retrieved memories
 * @returns Character context with emotional states, relationships, and acting notes
 */
export async function runCharacterContextBuilder(
  input: CharacterContextBuilderInput
): Promise<CharacterContextPlan> {
  const client = getGeminiClient();

  const userMessage = `
Build character context for panel "${input.panel_id}":

PANEL SUMMARY:
${input.panel_summary}

CHARACTERS IN PANEL:
${JSON.stringify(
  input.characters.map((c) => ({
    character_id: c.character_id,
    name: c.profile.name,
    personality: c.profile.personality,
    memories: c.memories,
  })),
  null,
  2
)}

For each character:
1. Select the most relevant memories for this scene
2. Determine their current emotional state
3. Define their relationship views toward other characters present
4. Provide acting notes for how they should behave

Generate the character context now.
`.trim();

  const contextPlan = await client.generateJson<CharacterContextPlan>({
    systemPrompt: CHARACTER_CONTEXT_BUILDER_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userMessage }],
  });

  return contextPlan;
}
