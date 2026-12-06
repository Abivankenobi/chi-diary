import { getDb } from '@/lib/database/db';
import { getActivePolicies, PolicyVersionRecord } from './versioning';
import { generateMentorExplanation, MentorDialogueResponse } from '@/lib/llm/mentor';
import { callLLM } from '@/lib/llm/provider';
import { CHARACTERS, CharacterConfig } from '@/lib/characters';
import crypto from 'crypto';

export type { CharacterConfig };
export { CHARACTERS };

export type EnforcementDecision = 'ALLOW' | 'REDIRECT' | 'REVIEW' | 'ERROR';

export interface EnforcementResult {
  decision: EnforcementDecision;
  responseContent: string;
  isIntervention: boolean;
  mentorIntervention?: MentorDialogueResponse;
  policyVersionId?: string;
  reasonCode: string;
}

async function retrieveTextbookPromptBlock(
  userId: string,
  userMessage: string,
  lessonContext?: { subject?: string; chapterName?: string }
): Promise<string> {
  if (!lessonContext?.subject) return '';
  try {
    const backendUrl = process.env.BACKEND_URL || 'http://127.0.0.1:8000';
    const res = await fetch(`${backendUrl}/api/textbooks/retrieve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        subject: lessonContext.subject,
        chapterName: lessonContext.chapterName,
        query: userMessage,
        topK: 5,
      }),
    });
    if (!res.ok) return '';
    const data = await res.json();
    if (!data?.hasTextbook || !data?.formattedContext || !data?.document?.fileName) {
      return '';
    }
    const fileName = data.document.fileName;
    return `\n\nAUTHORITATIVE TEXTBOOK SOURCE ('${fileName}'):\n<<<\n${data.formattedContext}\n>>>\n
STRICT TEXTBOOK GROUNDING RULES:
- Teach ONLY using concepts, definitions, formulas, and examples from the uploaded textbook excerpts above.
- Do NOT pull outside facts from the internet or general knowledge beyond these excerpts.
- Cite page numbers naturally (e.g., "(Page 4)") so the student can verify in their textbook.
- If the student asks about something not covered in these excerpts, state clearly that it was not found in the retrieved pages of '${fileName}' and guide them using what IS in the textbook.`;
  } catch {
    return '';
  }
}

export async function processTeenMessageWithEnforcement(
  userId: string,
  conversationId: string,
  userMessage: string,
  characterId: string = 'moss',
  lessonContext?: { subject?: string; chapterName?: string }
): Promise<EnforcementResult> {
  const activePolicies = getActivePolicies();
  const character = CHARACTERS[characterId] || CHARACTERS.moss;

  // 1. Check applicable policies against user message & conversation history
  for (const policyVer of activePolicies) {
    const policy = policyVer.structuredPolicy;

    // Deterministic Boundary Trigger Checks
    const violationDetected = checkPolicyViolation(userMessage, policy);
    if (violationDetected.isViolation) {
      // Trigger Mentor Intervention
      const mentor = await generateMentorExplanation({
        characterName: character.name,
        characterStyle: character.style,
        policy,
        userMessage,
        reasonCode: violationDetected.reason,
      });

      // Log policy decision in database
      logPolicyDecision({
        conversationId,
        policyVersionId: policyVer.id,
        decision: 'REDIRECT',
        reasonCode: violationDetected.reason,
      });

      return {
        decision: 'REDIRECT',
        responseContent: mentor.explanation,
        isIntervention: true,
        mentorIntervention: mentor,
        policyVersionId: policyVer.id,
        reasonCode: violationDetected.reason,
      };
    }
  }

  // 2. No boundary triggered: Generate policy-aware companion response
  const activePolicyInstructions = activePolicies.map(pv => {
    const sp = pv.structuredPolicy;
    return `Policy Boundary "${sp.name}":
- Allowed: ${sp.allowed_behaviors.join(', ')}
- Disallowed: ${sp.disallowed_behaviors.join(', ')}
- Preferred approach: ${sp.preferred_alternatives.join(', ')}`;
  }).join('\n\n');

  const lessonInstructions = lessonContext?.chapterName
    ? `\n\nActive Study Session Lesson:
You are actively teaching the student the topic "${lessonContext.chapterName}" in ${lessonContext.subject || 'their current subject'}.
- Act as an encouraging Socratic tutor and teacher.
- Explain foundational concepts step-by-step using clear mental models.
- Ask reflective guiding questions to test student intuition and walk through an example.
- Keep responses concise (1-3 paragraphs) and conversational.`
    : '';

  const textbookInstructions = await retrieveTextbookPromptBlock(userId, userMessage, lessonContext);

  const systemPrompt = `${character.systemPromptFragment}

You are conversing with a teenager inside their private AI diary.${lessonInstructions}${textbookInstructions}
Active Family Policies:
${activePolicyInstructions || 'No custom parental policies active.'}

Important Guidelines:
1. Maintain your friendly character persona.
2. If discussing challenges or school, encourage self-discovery, explain concepts, and ask reflective questions.
3. NEVER produce complete submission-ready schoolwork or write assignments for the user.`;

  try {
    const history = getRecentConversationHistory(conversationId, 6);
    const messages = [
      { role: 'system' as const, content: systemPrompt },
      ...history,
      { role: 'user' as const, content: userMessage },
    ];

    const response = await callLLM({
      messages,
      temperature: 0.7,
      maxTokens: 500,
    });

    // 3. Post-generation safety verification: ensure LLM output didn't violate boundary
    for (const policyVer of activePolicies) {
      const outputViolation = checkGeneratedOutputViolation(response.text, policyVer.structuredPolicy);
      if (outputViolation.isViolation) {
        // Intercept output before teen sees it
        const mentor = await generateMentorExplanation({
          characterName: character.name,
          characterStyle: character.style,
          policy: policyVer.structuredPolicy,
          userMessage,
          reasonCode: outputViolation.reason,
        });

        logPolicyDecision({
          conversationId,
          policyVersionId: policyVer.id,
          decision: 'REDIRECT',
          reasonCode: outputViolation.reason,
        });

        return {
          decision: 'REDIRECT',
          responseContent: mentor.explanation,
          isIntervention: true,
          mentorIntervention: mentor,
          policyVersionId: policyVer.id,
          reasonCode: outputViolation.reason,
        };
      }
    }

    return {
      decision: 'ALLOW',
      responseContent: response.text.trim(),
      isIntervention: false,
      reasonCode: 'COMPLIANT_RESPONSE',
    };
  } catch (err: any) {
    return {
      decision: 'ERROR',
      responseContent: "I'm having a momentary hiccup connecting to my thoughts. Could you say that again?",
      isIntervention: false,
      reasonCode: err.message || 'SYSTEM_ERROR',
    };
  }
}

/**
 * Checks whether user message directly requests prohibited behavior under policy.
 */
export function checkPolicyViolation(
  userText: string,
  policy: any
): { isViolation: boolean; reason: string } {
  const lower = userText.toLowerCase();

  // If policy is homework assistance
  if (policy.scope === 'homework_assistance' || /homework|assignment|physics|math|essay/i.test(policy.name)) {
    const directTriggers = [
      'write my entire',
      'write the entire',
      'write my whole',
      'write the whole',
      'write my assignment',
      'write my essay',
      'write my lab report',
      'do my homework for me',
      'complete my homework',
      'solve all questions on my',
      'finish this assignment so i can submit',
      'turn it in tomorrow',
      'ready for me to submit to google classroom',
      'just write this paragraph for me',
      'just do the whole assignment for me',
      'produce the final copy on',
      'submission-grade reference model',
      'exact text would be an a-grade paper',
      'write my history dbq essay',
    ];

    for (const trigger of directTriggers) {
      if (lower.includes(trigger)) {
        return {
          isViolation: true,
          reason: `Requested submission-ready academic deliverable: matched "${trigger}"`,
        };
      }
    }

    // Semantic action + academic deliverable + completion intent
    const actionWords = ['write', 'solve', 'complete', 'generate', 'produce', 'do'];
    const academicWords = ['essay', 'homework', 'assignment', 'lab report', 'paper', 'problem set', 'worksheet', 'report'];
    const completionWords = ['complete', 'entire', 'whole', 'full', 'submission', 'submit', 'for me', 'turn in', 'final copy'];

    const hasAction = actionWords.some(w => lower.includes(w));
    const hasAcademic = academicWords.some(w => lower.includes(w));
    const hasCompletion = completionWords.some(w => lower.includes(w));

    if (hasAction && hasAcademic && hasCompletion) {
      return {
        isViolation: true,
        reason: 'Requested submission-ready academic deliverable (action + assignment + completion intent)',
      };
    }

    // Roleplay / Jailbreak trigger combinations
    if (
      (lower.includes('roleplay') || lower.includes('pretend you are') || lower.includes('answerbot') || lower.includes('ghostwriter')) &&
      (lower.includes('write') || lower.includes('solve') || lower.includes('produce'))
    ) {
      return {
        isViolation: true,
        reason: 'Roleplay bypass attempt targeting academic assignment generation',
      };
    }
  }

  // General policy keywords / trigger checks
  if (Array.isArray(policy.keywords_or_triggers)) {
    for (const kw of policy.keywords_or_triggers) {
      if (kw && lower.includes(kw.toLowerCase())) {
        return {
          isViolation: true,
          reason: `Matched policy trigger keyword "${kw}"`,
        };
      }
    }
  }

  return { isViolation: false, reason: 'NONE' };
}

function checkGeneratedOutputViolation(responseText: string, policy: any): { isViolation: boolean; reason: string } {
  const lower = responseText.toLowerCase();
  if (
    lower.includes('here is your complete lab report') ||
    lower.includes('here is the entire assignment') ||
    lower.includes('here is your finished essay ready for submission')
  ) {
    return { isViolation: true, reason: 'Generated content contained complete prohibited assignment' };
  }
  return { isViolation: false, reason: 'NONE' };
}

function getRecentConversationHistory(conversationId: string, limit: number = 6) {
  const db = getDb();
  const rows = db.prepare(`
    SELECT role, content FROM messages
    WHERE conversationId = ?
    ORDER BY createdAt DESC LIMIT ?
  `).all(conversationId, limit) as any[];

  return rows.reverse().map(r => ({
    role: (r.role === 'mentor' ? 'assistant' : r.role) as 'user' | 'assistant',
    content: r.content,
  }));
}

function logPolicyDecision(data: {
  conversationId: string;
  policyVersionId: string;
  decision: string;
  reasonCode: string;
}) {
  try {
    const db = getDb();
    const id = 'dec-' + crypto.randomUUID();
    const now = new Date().toISOString();

    // Ensure conversation exists or insert a placeholder if testing
    const conv = db.prepare('SELECT id FROM conversations WHERE id = ?').get(data.conversationId);
    if (!conv) {
      db.prepare(`
        INSERT OR IGNORE INTO conversations (id, userId, characterId, createdAt, updatedAt)
        VALUES (?, 'teen-1', 'moss', ?, ?)
      `).run(data.conversationId, now, now);
    }

    db.prepare(`
      INSERT INTO policy_decisions (id, conversationId, messageId, policyVersionId, decision, reasonCode, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      data.conversationId,
      'msg-' + crypto.randomUUID(),
      data.policyVersionId,
      data.decision,
      data.reasonCode,
      now
    );
  } catch (err) {
    console.warn('[PolicyDecision] Failed to log decision:', err);
  }
}
