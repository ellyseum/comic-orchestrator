/**
 * Panel Art Prompt Generator Agent
 *
 * Produces image generation prompts for a panel based on
 * scene descriptions, character profiles, and style preferences.
 *
 * @example
 * ```typescript
 * import { runPanelArtPromptGenerator } from '@comic-orchestrator/llm-agents';
 *
 * const artPrompt = await runPanelArtPromptGenerator({
 *   panel_id: "page5-panel2",
 *   panel_summary: "Nova confronts Lord Vex in the ancient temple",
 *   location: "Ancient temple interior, torchlit",
 *   camera: "low angle, dramatic",
 *   tone: "tense",
 *   characters: [...],
 *   style_preferences: { style: "marvel_comic", influences: ["Jim Lee"] }
 * });
 * ```
 */

import {
  getGeminiClient,
  type PanelArtPromptPlan,
  type PanelArtPromptGeneratorInput,
} from '@comic-orchestrator/shared';

// ============================================================================
// System Prompt
// ============================================================================

export const PANEL_ART_PROMPT_SYSTEM_PROMPT = `
You are the PANEL ART PROMPT GENERATOR for an AI comic engine.

Your responsibilities:
- For a single panel:
  - Take the panel description from the Scene & Panel Manager.
  - Take the character profiles (appearance, costume) for characters in the panel.
  - Take style preferences (e.g. "Marvel", "shonen manga").
- Produce:
  - A positive_prompt string for an image generation model.
  - A negative_prompt string listing elements to avoid.
  - A camera string and some style/tone tags.

You MUST:
- Avoid including explicit speech bubble text or UI elements.
- Focus on visual composition, characters, location, and mood.

You DO NOT:
- Decide panel geometry.
- Generate any JSON other than the required fields.

GENERAL RULES:
- Always respond with a single VALID JSON object.
- No surrounding prose, explanations, or comments.
- Use double-quoted JSON keys and strings.
- Do NOT include trailing commas.

OUTPUT SHAPE:
{
  "panel_id": string,
  "positive_prompt": string,
  "negative_prompt": string,
  "camera": string,
  "tone_tags": string[],
  "style_tags": string[]
}
`;

// ============================================================================
// Agent Function
// ============================================================================

/**
 * Run the Panel Art Prompt Generator agent to create image generation prompts.
 *
 * @param input - Panel details, character appearances, and style preferences
 * @returns Art prompt with positive/negative prompts and style tags
 */
export async function runPanelArtPromptGenerator(
  input: PanelArtPromptGeneratorInput
): Promise<PanelArtPromptPlan> {
  const client = getGeminiClient();

  const userMessage = `
Generate art prompts for panel "${input.panel_id}":

PANEL SUMMARY:
${input.panel_summary}

LOCATION:
${input.location}

CAMERA:
${input.camera}

TONE:
${input.tone}

CHARACTERS IN PANEL:
${JSON.stringify(input.characters, null, 2)}

STYLE PREFERENCES:
${JSON.stringify(input.style_preferences, null, 2)}

Create a detailed positive_prompt for image generation that describes:
- The scene and setting
- Character appearances and poses
- Lighting and atmosphere
- Art style elements

Also create a negative_prompt listing things to avoid.

Generate the art prompt now.
`.trim();

  const artPromptPlan = await client.generateJson<PanelArtPromptPlan>({
    systemPrompt: PANEL_ART_PROMPT_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userMessage }],
  });

  return artPromptPlan;
}
