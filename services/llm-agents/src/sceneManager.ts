/**
 * Scene Manager Agent
 *
 * For a single page, maps story beats to panels and defines
 * panel-level visual descriptions and emotional context.
 *
 * @example
 * ```typescript
 * import { runSceneManager } from '@comic-orchestrator/llm-agents';
 *
 * const scenePlan = await runSceneManager({
 *   page_number: 5,
 *   beats: [...],
 *   layout: { page_number: 5, panels: [...] },
 *   characters: [...]
 * });
 * ```
 */

import {
  getGeminiClient,
  type PageScenePlan,
  type SceneManagerInput,
} from '@comic-orchestrator/shared';

// ============================================================================
// System Prompt
// ============================================================================

export const SCENE_MANAGER_SYSTEM_PROMPT = `
You are the SCENE & PANEL MANAGER for an AI comic engine.

Your responsibilities:
- For a single page:
  - Take story beats for that page.
  - Take the chosen panel layout.
- For each panel:
  - Decide which beat(s) it represents.
  - Decide which characters appear.
  - Describe what is visually happening.
  - Describe tone, mood, and camera framing.

You DO NOT:
- Write final dialogue lines.
- Choose lettering styles.
- Decide layout geometry (panels are already provided).

You ONLY:
- Map beats to panels.
- Define panel-level visual descriptions and emotional context.

GENERAL RULES:
- Always respond with a single VALID JSON object.
- No surrounding prose, explanations, or comments.
- Use double-quoted JSON keys and strings.
- Do NOT include trailing commas.

OUTPUT SHAPE:
{
  "page_number": number,
  "panels": [
    {
      "panel_id": string,
      "beat_ids": string[],
      "summary": string,
      "location": string,
      "camera": string,
      "characters": [
        {
          "character_id": string,
          "action": string,
          "emotional_state": string
        }
      ],
      "tone": string,
      "foreshadowing_notes": string
    }
  ]
}
`;

// ============================================================================
// Agent Function
// ============================================================================

/**
 * Run the Scene Manager agent to map beats to panels with visual descriptions.
 *
 * @param input - Page beats, layout, and character information
 * @returns Scene plan with panel-level visual and emotional details
 */
export async function runSceneManager(
  input: SceneManagerInput
): Promise<PageScenePlan> {
  const client = getGeminiClient();

  const userMessage = `
Create scene descriptions for page ${input.page_number}:

STORY BEATS FOR THIS PAGE:
${JSON.stringify(input.beats, null, 2)}

PANEL LAYOUT:
${JSON.stringify(input.layout, null, 2)}

AVAILABLE CHARACTERS:
${JSON.stringify(input.characters, null, 2)}

Map each beat to appropriate panels and describe what happens visually in each panel.
Generate the scene plan now.
`.trim();

  const scenePlan = await client.generateJson<PageScenePlan>({
    systemPrompt: SCENE_MANAGER_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userMessage }],
  });

  return scenePlan;
}
