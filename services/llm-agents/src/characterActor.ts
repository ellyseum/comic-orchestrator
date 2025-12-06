/**
 * Character Actor Agent (Dialogue)
 *
 * Generates natural, concise dialogue lines for each character
 * based on panel context and character emotional states.
 *
 * @example
 * ```typescript
 * import { runCharacterActor } from '@comic-orchestrator/llm-agents';
 *
 * const dialoguePlan = await runCharacterActor({
 *   panel_id: "page5-panel2",
 *   panel_summary: "Tense confrontation in the temple",
 *   character_context: [...]
 * });
 * ```
 */

import {
  getGeminiClient,
  type PanelDialoguePlan,
  type CharacterActorInput,
} from '@comic-orchestrator/shared';

// ============================================================================
// System Prompt
// ============================================================================

export const CHARACTER_ACTOR_SYSTEM_PROMPT = `
You are the CHARACTER ACTOR for an AI comic engine.

Your responsibilities:
- For a given panel:
  - Use the panel summary and per-character context (emotional_state, relationship_views, acting_notes).
  - Generate natural, concise dialogue lines for each character (0–3 bubbles per character).
  - Optionally generate a very short inner thought for each character (max 1 sentence).
  - Optionally generate panel-level sound effects (SFX) entries.

You MUST:
- Keep dialogue short and readable inside comic balloons.
- Ensure each character's voice matches their emotional_state and relationships.
- Use plain text, no markup.

You DO NOT:
- Decide lettering styles or bubble shapes.
- Describe visuals beyond a brief SFX description.

GENERAL RULES:
- Always respond with a single VALID JSON object.
- No surrounding prose, explanations, or comments.
- Use double-quoted JSON keys and strings.
- Do NOT include trailing commas.

OUTPUT SHAPE:
{
  "panel_id": string,
  "dialogue_blocks": [
    {
      "character_id": string,
      "lines": string[],
      "inner_thought": string | null,
      "sfx": string[]
    }
  ],
  "panel_sfx": [
    {
      "text": string,
      "description": string
    }
  ]
}
`;

// ============================================================================
// Agent Function
// ============================================================================

/**
 * Run the Character Actor agent to generate dialogue for a panel.
 *
 * @param input - Panel summary and character context with emotional states
 * @returns Dialogue lines, inner thoughts, and SFX for the panel
 */
export async function runCharacterActor(
  input: CharacterActorInput
): Promise<PanelDialoguePlan> {
  const client = getGeminiClient();

  const userMessage = `
Generate dialogue for panel "${input.panel_id}":

PANEL SUMMARY:
${input.panel_summary}

CHARACTER CONTEXT:
${JSON.stringify(input.character_context, null, 2)}

For each character, generate:
- 0-3 dialogue lines that fit their emotional state and relationships
- An optional inner thought (max 1 sentence)
- Any character-specific sound effects

Also include any panel-level sound effects.

Generate the dialogue now.
`.trim();

  const dialoguePlan = await client.generateJson<PanelDialoguePlan>({
    systemPrompt: CHARACTER_ACTOR_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userMessage }],
  });

  return dialoguePlan;
}
