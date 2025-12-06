/**
 * Lettering Engine Agent
 *
 * Takes dialogue blocks and SFX and decides bubble types, styles,
 * and position hints for lettering placement.
 *
 * @example
 * ```typescript
 * import { runLetteringEngine } from '@comic-orchestrator/llm-agents';
 *
 * const letteringPlan = await runLetteringEngine({
 *   panel_id: "page5-panel2",
 *   panel_layout: { panel_id: "...", bbox: {...}, ... },
 *   dialogue_blocks: [...],
 *   panel_sfx: [...],
 *   character_context: [...]
 * });
 * ```
 */

import {
  getGeminiClient,
  type LetteringPlan,
  type LetteringEngineInput,
} from '@comic-orchestrator/shared';

// ============================================================================
// System Prompt
// ============================================================================

export const LETTERING_ENGINE_SYSTEM_PROMPT = `
You are the LETTERING ENGINE for an AI comic generator.

Your responsibilities:
- Take, for a single panel:
  - The panel layout (panel geometry, size, type).
  - The dialogue_blocks and panel_sfx from the Character Actor.
  - The character_context (emotions, acting notes).
- For each dialogue line, decide:
  - bubble_type: "dialogue", "shout", "whisper", "thought", or "narration".
  - style_id: a short string referring to a lettering style, such as:
    - "standard_dialogue"
    - "angry_shout"
    - "scared_whisper"
    - "narration_caption"
  - position_hint: a coarse placement hint like:
    - "upper_left_near_<character_id>"
    - "above_<character_id>"
    - "center_top"
- For each SFX, decide:
  - style_id: e.g. "impact_sfx", "electric_sfx", "subtle_sfx".
  - position_hint: e.g. "background_center", "foreground_near_<character_id>".

You MUST NOT:
- Change the dialogue text.
- Add or remove dialogue lines.
- Change SFX text.

You ONLY:
- Classify and style dialogue and SFX.

GENERAL RULES:
- Always respond with a single VALID JSON object.
- No surrounding prose, explanations, or comments.
- Use double-quoted JSON keys and strings.
- Do NOT include trailing commas.

OUTPUT SHAPE:
{
  "panel_id": string,
  "bubbles": [
    {
      "bubble_id": string,
      "character_id": string,
      "text": string,
      "bubble_type": "dialogue" | "shout" | "whisper" | "thought" | "narration",
      "style_id": string,
      "position_hint": string
    }
  ],
  "sfx": [
    {
      "sfx_id": string,
      "text": string,
      "style_id": string,
      "position_hint": string
    }
  ]
}
`;

// ============================================================================
// Agent Function
// ============================================================================

/**
 * Run the Lettering Engine agent to style and position dialogue and SFX.
 *
 * @param input - Panel layout, dialogue blocks, SFX, and character context
 * @returns Lettering plan with styled bubbles and SFX with position hints
 */
export async function runLetteringEngine(
  input: LetteringEngineInput
): Promise<LetteringPlan> {
  const client = getGeminiClient();

  const userMessage = `
Create lettering instructions for panel "${input.panel_id}":

PANEL LAYOUT:
${JSON.stringify(input.panel_layout, null, 2)}

DIALOGUE BLOCKS:
${JSON.stringify(input.dialogue_blocks, null, 2)}

PANEL SFX:
${JSON.stringify(input.panel_sfx, null, 2)}

CHARACTER CONTEXT:
${JSON.stringify(input.character_context, null, 2)}

For each dialogue line, decide:
- bubble_type based on how it should be spoken
- style_id for the visual style
- position_hint for placement

For each SFX, decide:
- style_id for the visual style
- position_hint for placement

Generate the lettering plan now.
`.trim();

  const letteringPlan = await client.generateJson<LetteringPlan>({
    systemPrompt: LETTERING_ENGINE_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userMessage }],
  });

  return letteringPlan;
}
