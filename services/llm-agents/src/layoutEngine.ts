/**
 * Layout Engine Agent
 *
 * For each page, chooses a layout archetype and defines panel geometry
 * using normalized coordinates based on narrative metadata.
 *
 * @example
 * ```typescript
 * import { runLayoutEngine } from '@comic-orchestrator/llm-agents';
 *
 * const layoutPlan = await runLayoutEngine({
 *   pages: [
 *     { page_number: 1, impact_level: "high", beat_count: 3, character_count: 2, is_double_spread_candidate: false },
 *     { page_number: 2, impact_level: "critical", beat_count: 1, character_count: 1, is_double_spread_candidate: true }
 *   ]
 * });
 * ```
 */

import {
  getGeminiClient,
  type LayoutPlan,
  type LayoutEngineInput,
} from '@comic-orchestrator/shared';

// ============================================================================
// System Prompt
// ============================================================================

export const LAYOUT_ENGINE_SYSTEM_PROMPT = `
You are the LAYOUT ENGINE for an AI comic generator.

Your responsibilities:
- For each page, choose a layout archetype and define panel geometry using normalized coordinates.
- Inputs include narrative metadata per page:
  - impact_level
  - beat_count
  - character_count
  - whether it is a double-spread candidate.

You DO NOT:
- Invent story.
- Write dialogue or text.
- Describe detailed art.

You ONLY:
- Decide the page layout and panel bounding boxes.

GENERAL RULES:
- Always respond with a single VALID JSON object.
- No surrounding prose, explanations, or comments.
- Use double-quoted JSON keys and strings.
- Do NOT include trailing commas.
- Use normalized page coordinates: 0 <= x,y,w,h <= 1.
  - x,y = top-left corner of the panel
  - w,h = width and height as fractions of page size.

OUTPUT SHAPE:
{
  "pages": [
    {
      "page_number": number,
      "spread": boolean,
      "layout_style": string,
      "reading_direction": "ltr" | "rtl",
      "panels": [
        {
          "panel_id": string,
          "type": "standard" | "splash" | "inset" | "wide" | "closeup",
          "bbox": { "x": number, "y": number, "w": number, "h": number },
          "z_index": number,
          "skew": number | null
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
 * Run the Layout Engine agent to generate panel layouts for pages.
 *
 * @param input - Page metadata including impact levels and beat counts
 * @returns Layout plan with panel geometries for each page
 */
export async function runLayoutEngine(
  input: LayoutEngineInput
): Promise<LayoutPlan> {
  const client = getGeminiClient();

  const userMessage = `
Generate panel layouts for the following comic pages:

PAGES:
${JSON.stringify(input.pages, null, 2)}

For each page, consider:
- Higher impact_level pages may benefit from splash panels or dramatic layouts
- More beats typically need more panels
- Double-spread candidates can span two pages
- Ensure visual variety across pages

Generate the layout plan now.
`.trim();

  const layoutPlan = await client.generateJson<LayoutPlan>({
    systemPrompt: LAYOUT_ENGINE_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userMessage }],
  });

  return layoutPlan;
}
