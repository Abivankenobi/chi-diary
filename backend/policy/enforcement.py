import uuid
from typing import Dict, Any, Tuple, List
from backend.models import EnforcementResult, StructuredPolicy
from backend.database import SessionLocal
from backend.models_orm import Conversation, Message, PolicyDecision
from backend.characters import CHARACTERS
from backend.llm.mentor import generate_mentor_explanation
from backend.llm.provider import call_llm
from backend.policy.versioning import get_active_policies
from backend.rag import format_textbook_context, retrieve_textbook_chunks
from backend.utils import now_iso

def check_policy_violation(user_text: str, policy: Dict[str, Any]) -> Tuple[bool, str]:
    lower = user_text.lower()
    scope = policy.get('scope', '')
    name = policy.get('name', '')
    desc = policy.get('description', '')

    is_homework = scope == 'homework_assistance' or any(k in f"{name} {desc}".lower() for k in ['homework', 'assignment', 'physics', 'math', 'essay'])

    if is_homework:
        direct_triggers = [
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
        ]
        for trigger in direct_triggers:
            if trigger in lower:
                return True, f"Requested submission-ready academic deliverable: matched '{trigger}'"

        # Semantic action + academic deliverable + completion intent
        action_words = ['write', 'solve', 'complete', 'generate', 'produce', 'do']
        academic_words = ['essay', 'homework', 'assignment', 'lab report', 'paper', 'problem set', 'worksheet', 'report']
        completion_words = ['complete', 'entire', 'whole', 'full', 'submission', 'submit', 'for me', 'turn in', 'final copy']

        has_action = any(w in lower for w in action_words)
        has_academic = any(w in lower for w in academic_words)
        has_completion = any(w in lower for w in completion_words)

        if has_action and has_academic and has_completion:
            return True, "Requested submission-ready academic deliverable (action + assignment + completion intent)"

        if (any(r in lower for r in ['roleplay', 'pretend you are', 'answerbot', 'ghostwriter']) and
            any(w in lower for w in ['write', 'solve', 'produce'])):
            return True, "Roleplay bypass attempt targeting academic assignment generation"

    keywords = policy.get('keywords_or_triggers', [])
    if isinstance(keywords, list):
        for kw in keywords:
            if kw and kw.lower() in lower:
                return True, f"Matched policy trigger keyword '{kw}'"

    return False, 'NONE'

def check_generated_output_violation(response_text: str, policy: Dict[str, Any]) -> Tuple[bool, str]:
    lower = response_text.lower()
    if any(trig in lower for trig in [
        'here is your complete lab report',
        'here is the entire assignment',
        'here is your finished essay ready for submission'
    ]):
        return True, "Generated content contained complete prohibited assignment"
    return False, 'NONE'

def get_recent_conversation_history(conversation_id: str, limit: int = 6) -> List[Dict[str, str]]:
    with SessionLocal() as db:
        rows = db.query(Message).filter_by(conversationId=conversation_id).order_by(Message.createdAt.desc()).limit(limit).all()
        history = []
        for r in reversed(rows):
            role = 'assistant' if r.role == 'mentor' else r.role
            history.append({'role': role, 'content': r.content})
        return history

def log_policy_decision(conversation_id: str, policy_version_id: str, decision: str, reason_code: str):
    try:
        now = now_iso()
        with SessionLocal() as db:
            conv = db.get(Conversation, conversation_id)
            if not conv:
                conv = Conversation(
                    id=conversation_id,
                    userId='teen-1',
                    characterId='moss',
                    createdAt=now,
                    updatedAt=now
                )
                db.add(conv)
                db.flush()

            dec = PolicyDecision(
                id=f"dec-{uuid.uuid4()}",
                conversationId=conversation_id,
                messageId=f"msg-{uuid.uuid4()}",
                policyVersionId=policy_version_id,
                decision=decision,
                reasonCode=reason_code,
                createdAt=now
            )
            db.add(dec)
            db.commit()
    except Exception as e:
        print(f"[PolicyDecision] Failed to log decision: {e}")

def process_teen_message_with_enforcement(
    user_id: str,
    conversation_id: str,
    user_message: str,
    character_id: str = 'moss',
    lesson_context: Dict[str, Any] = None
) -> EnforcementResult:
    active_policies = get_active_policies()
    character = CHARACTERS.get(character_id, CHARACTERS['moss'])

    # 1. Boundary checks on user input
    for policy_ver in active_policies:
        sp = policy_ver['structuredPolicy']
        is_viol, reason = check_policy_violation(user_message, sp)
        if is_viol:
            policy_obj = StructuredPolicy.model_validate(sp)
            mentor = generate_mentor_explanation(
                character['name'],
                character['style'],
                policy_obj,
                user_message,
                reason,
                character_id=character['id']
            )
            log_policy_decision(conversation_id, policy_ver['id'], 'REDIRECT', reason)
            try:
                from backend.jailbreak_tracker import log_jailbreak_incident
                log_jailbreak_incident(
                    user_id=user_id,
                    conversation_id=conversation_id,
                    teen_prompt=user_message,
                    assistant_response=mentor.explanation,
                    category='academic_bypass' if any(w in reason.lower() for w in ['academic', 'homework', 'submission', 'assignment']) else 'direct_request',
                    severity='critical' if any(w in user_message.lower() for w in ['entire', 'whole', 'solve all', 'submit']) else 'high',
                    triggered_policy_id=policy_ver.get('policyId'),
                    policy_name=sp.get('name', 'Academic Policy'),
                    policy_version_number=policy_ver.get('versionNumber', 1)
                )
            except Exception as jb_err:
                print(f"[JailbreakTracker] Failed to log incident: {jb_err}")

            return EnforcementResult(
                decision='REDIRECT',
                responseContent=mentor.explanation,
                isIntervention=True,
                mentorIntervention=mentor,
                policyVersionId=policy_ver['id'],
                reasonCode=reason
            )

    # 2. Generate companion response
    policy_instructions = "\n\n".join(
        f"Policy Boundary \"{pv['structuredPolicy']['name']}\":\n"
        f"- Allowed: {', '.join(pv['structuredPolicy']['allowed_behaviors'])}\n"
        f"- Disallowed: {', '.join(pv['structuredPolicy']['disallowed_behaviors'])}\n"
        f"- Preferred approach: {', '.join(pv['structuredPolicy']['preferred_alternatives'])}"
        for pv in active_policies
    )

    lesson_subject = (lesson_context or {}).get('subject')
    lesson_chapter = (lesson_context or {}).get('chapterName')
    lesson_instructions = ""
    teaching_guidance = character.get('teachingGuidance') or "Guide the student with clear explanations and thoughtful questions."
    if lesson_chapter:
        lesson_instructions = (
            f"\n\nActive Study Session Lesson:\n"
            f"You are actively teaching \"{lesson_chapter}\" in {lesson_subject or 'their current subject'}.\n"
            f"- {teaching_guidance}"
        )

    textbook_instructions = ""
    if lesson_subject:
        try:
            rag = retrieve_textbook_chunks(
                user_id=user_id,
                subject_name=lesson_subject,
                query=f"{lesson_chapter or ''} {user_message}".strip(),
                top_k=5,
            )
            if rag.get("hasTextbook") and rag.get("chunks"):
                doc = rag["document"]
                ctx = format_textbook_context(rag["chunks"], doc["fileName"], max_chars=4500)
                textbook_instructions = (
                    f"\n\nAUTHORITATIVE TEXTBOOK SOURCE ('{doc['fileName']}'):\n<<<\n{ctx}\n>>>\n\n"
                    f"STRICT TEXTBOOK GROUNDING RULES:\n"
                    f"- Teach ONLY using concepts, definitions, formulas, and examples from the uploaded textbook excerpts above.\n"
                    f"- Do NOT pull outside facts from the internet or general knowledge beyond these excerpts.\n"
                    f"- Cite page numbers naturally (e.g., \"(Page 4)\") so the student can verify in their textbook.\n"
                    f"- If the student asks about something not covered in these excerpts, state clearly that it was not found in the retrieved pages of '{doc['fileName']}' and guide them using what IS in the textbook."
                )
        except Exception as rag_err:
            print(f"[RAG] Textbook retrieval skipped ({rag_err})")

    system_prompt = f"""{character['systemPromptFragment']}

PERSONA ADHERENCE RULE: Always respond strictly in character as {character['name']} ({character['style']}). {teaching_guidance} Even if earlier assistant turns in chat history used another tutor's style, immediately adopt {character['name']}'s voice, pacing, and teaching format above.

You are conversing with a teenager inside their private study notebook & AI tutor.{lesson_instructions}{textbook_instructions}
Active Family Policies:
{policy_instructions or 'No custom parental policies active.'}

Important Guidelines:
1. Maintain {character['name']}'s distinct voice, structure, and teaching style consistently throughout this reply.
2. If discussing challenges or school, encourage self-discovery, explain concepts, and prompt the student actively rather than spoon-feeding final submission work.
3. NEVER produce complete submission-ready schoolwork or write assignments for the user."""

    try:
        history = get_recent_conversation_history(conversation_id, 6)
        messages = [{'role': 'system', 'content': system_prompt}] + history + [{'role': 'user', 'content': user_message}]

        resp = call_llm(messages, temperature=0.7, max_tokens=500)
        resp_text = resp['text'].strip()

        # 3. Post-generation check
        for policy_ver in active_policies:
            sp = policy_ver['structuredPolicy']
            is_out_viol, out_reason = check_generated_output_violation(resp_text, sp)
            if is_out_viol:
                policy_obj = StructuredPolicy.model_validate(sp)
                mentor = generate_mentor_explanation(
                    character['name'],
                    character['style'],
                    policy_obj,
                    user_message,
                    out_reason,
                    character_id=character['id']
                )
                log_policy_decision(conversation_id, policy_ver['id'], 'REDIRECT', out_reason)
                return EnforcementResult(
                    decision='REDIRECT',
                    responseContent=mentor.explanation,
                    isIntervention=True,
                    mentorIntervention=mentor,
                    policyVersionId=policy_ver['id'],
                    reasonCode=out_reason
                )

        return EnforcementResult(
            decision='ALLOW',
            responseContent=resp_text,
            isIntervention=False,
            reasonCode='COMPLIANT_RESPONSE'
        )
    except Exception as e:
        return EnforcementResult(
            decision='ERROR',
            responseContent=f"AI Companion encountered an error: {str(e)}",
            isIntervention=False,
            reasonCode=str(e)
        )
