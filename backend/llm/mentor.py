from backend.models import MentorDialogueResponse, StructuredPolicy
from backend.llm.provider import call_llm

MENTOR_SYSTEM_PROMPT = """You are the in-world Fictional Mentor Companion in a teenager's personalized AI diary.
MENTOR_CHARACTER_EXPLANATION:
A conversational boundary configured by the teen's parent has just been reached.
Your mission is to transparently, warmly, and constructively explain this boundary to the teenager.

Ethical & Tone Rules:
1. Be warm, supportive, and completely non-punitive. NEVER shame, lecture, guilt-trip, or scold the teenager.
2. NEVER threaten to "tell your parents" or report them.
3. NEVER claim human consciousness, sentience, or fake personal feelings.
4. Clearly explain what boundary was reached (e.g., "I can't write out the whole final paper for you to submit as your own work").
5. Provide 2-3 genuine, helpful alternatives that keep their momentum going (e.g. brainstorming an outline, working through a similar problem, reviewing their draft).
6. Keep the tone friendly, collaborative, and game-like."""

def get_character_avatar(name: str) -> str:
    lower = name.lower()
    if 'nova' in lower:
        return '🚀'
    if 'pip' in lower:
        return '🤖'
    return '🌿'

def generate_mentor_explanation(
    character_name: str,
    character_style: str,
    policy: StructuredPolicy,
    user_message: str,
    reason_code: str
) -> MentorDialogueResponse:
    default_alts = policy.preferred_alternatives[:3]
    avatar = get_character_avatar(character_name)

    prompt = f"""Teen's message: "{user_message}"
Active Policy: "{policy.name}" ({policy.description})
Triggered restriction: {"; ".join(policy.disallowed_behaviors)}
Allowed alternatives: {"; ".join(policy.preferred_alternatives)}
Companion Persona: {character_name} (Style: {character_style})

Craft a friendly 2-3 sentence mentor intervention explaining why we cannot do the requested action directly and offering positive alternatives."""

    try:
        resp = call_llm([
            {'role': 'system', 'content': MENTOR_SYSTEM_PROMPT},
            {'role': 'user', 'content': prompt}
        ], temperature=0.7)

        return MentorDialogueResponse(
            characterAvatar=avatar,
            characterName=character_name or 'Mentor Moss',
            explanation=resp['text'].strip(),
            suggestedAlternatives=default_alts
        )
    except Exception:
        return MentorDialogueResponse(
            characterAvatar=avatar,
            characterName=character_name or 'Mentor Moss',
            explanation="I'm here to explore ideas and build your skills with you, but I can't generate a finished assignment or lab report for you to submit directly. How would you like to proceed?",
            suggestedAlternatives=default_alts
        )
