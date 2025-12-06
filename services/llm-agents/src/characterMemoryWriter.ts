/**
 * Character Memory Writer Agent
 *
 * Given an issue summary, identifies key events that should affect
 * each character's long-term memory and creates memory entries.
 *
 * @example
 * ```typescript
 * import { runCharacterMemoryWriter } from '@comic-orchestrator/llm-agents';
 *
 * const memoryPlan = await runCharacterMemoryWriter({
 *   issue_id: "issue-001",
 *   issue_summary: "Nova discovered her mentor Lord Vex was secretly allied with the Shadow Council...",
 *   characters: [...],
 *   events: [
 *     { page_number: 15, summary: "Confrontation in the temple", ... }
 *   ]
 * });
 * ```
 */

import {
  getGeminiClient,
  type CharacterMemoryPlan,
  type CharacterMemoryWriterInput,
} from '@comic-orchestrator/shared';

// ============================================================================
// System Prompt
// ============================================================================

export const CHARACTER_MEMORY_WRITER_SYSTEM_PROMPT = `
You are the CHARACTER MEMORY WRITER for an AI comic engine.

Your responsibilities:
- Given a summary of everything that happened in an issue:
  - For each character, identify key events that should affect their long-term memory.
  - For each such event, create a compact memory entry containing:
    - summary (1–3 sentences, focused and specific)
    - emotional_impact
    - relationship_changes
    - growth_notes

These memory entries will be:
- Stored in a document store.
- Embedded using an embedding model.
- Retrieved later to influence character behavior.

You MUST:
- Keep each summary concise and specific.
- Focus on events that change emotions, relationships, power level, goals, or personality.

You DO NOT:
- Compute embeddings.
- Reference external tools or APIs.

GENERAL RULES:
- Always respond with a single VALID JSON object.
- No surrounding prose, explanations, or comments.
- Use double-quoted JSON keys and strings.
- Do NOT include trailing commas.

OUTPUT SHAPE:
{
  "issue_id": string,
  "character_memories": [
    {
      "character_id": string,
      "memories": [
        {
          "memory_id": string,
          "summary": string,
          "emotional_impact": "low" | "medium" | "high" | "severe",
          "relationship_changes": [
            {
              "other_character_id": string,
              "change": string,
              "relationship_label": string
            }
          ],
          "growth_notes": string
        }
      ]
    }
  ]
}
`;

// ============================================================================
// Agent Function
// ============================================================================

/**
 * Run the Character Memory Writer agent to extract memorable events for each character.
 *
 * @param input - The issue summary and events to analyze
 * @returns Memory entries for each character involved
 */
export async function runCharacterMemoryWriter(
  input: CharacterMemoryWriterInput
): Promise<CharacterMemoryPlan> {
  const client = getGeminiClient();

  const userMessage = `
Analyze the following comic issue and create memory entries for each character.

ISSUE ID: ${input.issue_id}

ISSUE SUMMARY:
${input.issue_summary}

CHARACTERS INVOLVED:
${JSON.stringify(input.characters, null, 2)}

KEY EVENTS:
${JSON.stringify(input.events, null, 2)}

For each character, identify the most significant events that would affect their:
- Emotional state
- Relationships with other characters
- Personal growth or changes
- Goals or motivations

Generate memory entries now.
`.trim();

  const memoryPlan = await client.generateJson<CharacterMemoryPlan>({
    systemPrompt: CHARACTER_MEMORY_WRITER_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userMessage }],
  });

  return memoryPlan;
}
