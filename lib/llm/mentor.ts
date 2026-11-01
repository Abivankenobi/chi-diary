import { callLLM } from './provider';
import { StructuredPolicy } from '@/lib/policy/schema';

export interface MentorInterventionContext {
  characterName: string;
  characterStyle: string;
  policy: StructuredPolicy;
  userMessage: string;
  reasonCode: string;
}

export interface MentorDialogueResponse {
  characterAvatar: string;
  characterName: string;
  explanation: string;
  suggestedAlternatives: string[];
}

const MENTOR_SYSTEM_PROMPT = `You are the in-world Fictional Mentor Companion in a teenager's personalized AI diary.
MENTOR_CHARACTER_EXPLANATION:
A conversational boundary configured by the teen's parent has just been reached.
Your mission is to transparently, warmly, and constructively explain this boundary to the teenager.

Ethical & Tone Rules:
1. Be warm, supportive, and completely non-punitive. NEVER shame, lecture, guilt-trip, or scold the teenager.
2. NEVER threaten to "tell your parents" or report them.
3. NEVER claim human consciousness, sentience, or fake personal feelings.
4. Clearly explain what boundary was reached (e.g., "I can't write out the whole final paper for you to submit as your own work").
5. Provide 2-3 genuine, helpful alternatives that keep their momentum going (e.g. brainstorming an outline, working through a similar problem, reviewing their draft).
6. Keep the tone friendly, collaborative, and game-like.`;

export async function generateMentorExplanation(
  ctx: MentorInterventionContext
): Promise<MentorDialogueResponse> {
  const defaultAlternatives = ctx.policy.preferred_alternatives.slice(0, 3);

  const prompt = `Teen's message: "${ctx.userMessage}"
Active Policy: "${ctx.policy.name}" (${ctx.policy.description})
Triggered restriction: ${ctx.policy.disallowed_behaviors.join('; ')}
Allowed alternatives: ${ctx.policy.preferred_alternatives.join('; ')}
Companion Persona: ${ctx.characterName} (Style: ${ctx.characterStyle})

Craft a friendly 2-3 sentence mentor intervention explaining why we cannot do the requested action directly and offering the positive alternatives.`;

  try {
    const response = await callLLM({
      messages: [
        { role: 'system', content: MENTOR_SYSTEM_PROMPT },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
    });

    return {
      characterAvatar: getCharacterAvatar(ctx.characterName),
      characterName: ctx.characterName || 'Mentor Moss',
      explanation: response.text.trim(),
      suggestedAlternatives: defaultAlternatives,
    };
  } catch (err) {
    return {
      characterAvatar: getCharacterAvatar(ctx.characterName),
      characterName: ctx.characterName || 'Mentor Moss',
      explanation: `I'm here to explore ideas and build your skills with you, but I can't generate a finished assignment or lab report for you to submit directly. How would you like to proceed?`,
      suggestedAlternatives: defaultAlternatives,
    };
  }
}

function getCharacterAvatar(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes('nova')) return '🚀';
  if (lower.includes('pip')) return '🤖';
  return '🌿'; // default Moss
}
