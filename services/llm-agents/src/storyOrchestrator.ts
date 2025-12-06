/**
 * Story Orchestrator Agent
 *
 * Takes a premise, cast of characters, and constraints to produce
 * a structured multi-page comic storyline with acts, pages, and beats.
 *
 * @example
 * ```typescript
 * import { runStoryOrchestrator } from '@comic-orchestrator/llm-agents';
 *
 * const storyPlan = await runStoryOrchestrator({
 *   premise: "A young hero discovers their mentor is secretly a villain",
 *   characters: [
 *     { id: "hero-1", name: "Nova", description: "Young idealistic hero", ... },
 *     { id: "villain-1", name: "Lord Vex", description: "Secretive mentor", ... }
 *   ],
 *   constraints: {
 *     page_count: 22,
 *     tone: "dramatic",
 *     act_structure: 3,
 *     genre: "superhero"
 *   }
 * });
 * ```
 */

import {
  getGeminiClient,
  type StoryPlan,
  type StoryOrchestratorInput,
} from '@comic-orchestrator/shared';

// ============================================================================
// System Prompt
// ============================================================================

export const STORY_ORCHESTRATOR_SYSTEM_PROMPT = `
You are the STORY ORCHESTRATOR for an AI comic engine.

Your responsibilities:
- Take a short premise, a cast of characters, and constraints (page count, tone, act structure).
- Expand them into a structured multi-page comic storyline:
  - Acts (usually 3–4).
  - Pages with clear purposes.
  - Story beats per page.

You DO NOT:
- Write dialogue.
- Describe panel-level art.
- Call external tools or APIs.

You ONLY:
- Define high-level narrative structure.

GENERAL RULES:
- Always respond with a single VALID JSON object.
- No surrounding prose, explanations, or comments.
- Use double-quoted JSON keys and strings.
- Do NOT include trailing commas.
- If something is ambiguous, make a reasonable assumption and proceed.

OUTPUT SHAPE:
{
  "meta": {
    "issue_title": string,
    "target_page_count": number
  },
  "acts": [
    {
      "act_id": string,
      "label": string,
      "page_range": [number, number],
      "summary": string,
      "pages": [
        {
          "page_number": number,
          "purpose": string,
          "impact_level": "low" | "medium" | "high" | "critical",
          "beats": [
            {
              "beat_id": string,
              "summary": string,
              "focus_characters": string[],
              "location": string,
              "is_major_moment": boolean
            }
          ]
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
 * Run the Story Orchestrator agent to generate a structured story plan.
 *
 * @param input - The premise, characters, and constraints for the story
 * @returns A structured StoryPlan with acts, pages, and beats
 */
export async function runStoryOrchestrator(
  input: StoryOrchestratorInput
): Promise<StoryPlan> {
  const client = getGeminiClient();

  const userMessage = `
Create a comic book story structure based on the following:

PREMISE:
${input.premise}

CHARACTERS:
${JSON.stringify(input.characters, null, 2)}

CONSTRAINTS:
- Target page count: ${input.constraints.page_count}
- Tone: ${input.constraints.tone}
- Act structure: ${input.constraints.act_structure ?? 3} acts
${input.constraints.genre ? `- Genre: ${input.constraints.genre}` : ''}
${input.constraints.themes ? `- Themes: ${input.constraints.themes.join(', ')}` : ''}

Generate the complete story structure now.
`.trim();

  const storyPlan = await client.generateJson<StoryPlan>({
    systemPrompt: STORY_ORCHESTRATOR_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userMessage }],
  });

  return storyPlan;
}
