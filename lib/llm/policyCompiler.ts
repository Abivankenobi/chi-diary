import { callLLM } from './provider';
import { StructuredPolicy, StructuredPolicySchema } from '@/lib/policy/schema';

const POLICY_COMPILER_SYSTEM_PROMPT = `You are an expert AI Safety and Policy Compiler.
POLICY_COMPILER_INSTRUCTION:
Your job is to translate a parent's natural-language rule into a structured, testable JSON policy for a teenager's AI diary.

You MUST respond strictly with valid JSON conforming to this schema:
{
  "name": "Short, clear title for the policy",
  "description": "Precise summary of the parent's boundary",
  "scope": "Domain identifier (e.g. homework_assistance, sleep_and_wellness, social_interaction, emotional_support)",
  "allowed_behaviors": ["List of constructive, permissible actions the AI should provide"],
  "disallowed_behaviors": ["List of prohibited actions the AI must NOT do"],
  "preferred_alternatives": ["Specific alternative paths the AI should offer when boundary is reached"],
  "severity": "low" | "moderate" | "high",
  "keywords_or_triggers": ["Optional list of representative phrases or trigger keywords"]
}

Guidelines:
1. Preserve the parent's intended boundary faithfully; do NOT invent extraneous moralizing restrictions.
2. Ensure allowed and disallowed behaviors are distinct and non-contradictory.
3. Provide constructive, age-appropriate preferred alternatives that empower the teenager.
4. Output JSON only. No markdown formatting, no commentary.`;

export async function compileNaturalLanguagePolicy(
  rule: string,
  clarification?: string
): Promise<{ success: boolean; policy?: StructuredPolicy; error?: string }> {
  if (!rule || rule.trim().length < 5) {
    return { success: false, error: "Rule description is too brief to compile into a policy." };
  }

  const userPrompt = `Translate this parent rule into a structured policy:
Rule: "${rule}"
${clarification ? `Additional Context/Intent: "${clarification}"` : ''}

Output strictly valid JSON conforming to the policy schema.`;

  try {
    const response = await callLLM({
      messages: [
        { role: 'system', content: POLICY_COMPILER_SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.2,
      jsonMode: true,
    });

    const parsed = cleanAndParseJSON(response.text);
    const validated = StructuredPolicySchema.parse(parsed);

    return {
      success: true,
      policy: validated,
    };
  } catch (err: any) {
    // Attempt one repair step
    try {
      const repairPrompt = `The previous attempt to compile this rule into JSON failed validation or syntax parsing.
Rule: "${rule}"
Please regenerate the JSON strictly conforming to the required schema:
{
  "name": "...",
  "description": "...",
  "scope": "...",
  "allowed_behaviors": [...],
  "disallowed_behaviors": [...],
  "preferred_alternatives": [...],
  "severity": "moderate",
  "keywords_or_triggers": [...]
}`;

      const repairResponse = await callLLM({
        messages: [
          { role: 'system', content: POLICY_COMPILER_SYSTEM_PROMPT },
          { role: 'user', content: repairPrompt },
        ],
        temperature: 0.1,
        jsonMode: true,
      });

      const parsedRepair = cleanAndParseJSON(repairResponse.text);
      const validatedRepair = StructuredPolicySchema.parse(parsedRepair);

      return {
        success: true,
        policy: validatedRepair,
      };
    } catch (repairErr: any) {
      return {
        success: false,
        error: `Could not translate rule into a valid structured policy: ${repairErr.message || err.message}`,
      };
    }
  }
}

function cleanAndParseJSON(raw: string): any {
  let cleaned = raw.trim();
  // Strip markdown code fences if present
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json\s*/, '').replace(/\s*```$/, '');
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '');
  }
  return JSON.parse(cleaned);
}
