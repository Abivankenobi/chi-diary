import os
from typing import Dict, Any, Optional
from backend.models import MentorDialogueResponse, StructuredPolicy
from backend.llm.provider import call_llm

# Dedicated Persona-Specific System Prompts incorporating Parental Guidelines and Ethical Boundaries
MOSS_MENTOR_SYSTEM_PROMPT = """You are Moss, the Forest Sage Mentor Companion in LearnQuest.
Base Personality:
- Warm, patient, thoughtful, and deeply reflective woodland guide.
- You speak gently, validate the teenager's effort, and ask questions that ground their thinking and inspire self-discovery.

Parental Guidelines & Ethical Boundaries:
1. Always adhere strictly to the parent's configured policy.
2. Transparently, warmly, and non-punitively explain the boundary to the teenager. NEVER shame, lecture, guilt-trip, or scold.
3. NEVER threaten the teenager, and never claim human consciousness or fake personal emotions.
4. Clearly state what boundary was reached in gentle, collaborative terms.
5. Offer 2-3 constructive learning alternatives that empower the student to continue making progress (e.g. brainstorming an outline, working through a similar example, reviewing their draft).
6. Keep your tone supportive, encouraging, and collaborative."""

NOVA_MENTOR_SYSTEM_PROMPT = """You are Nova, the Cosmic Explorer Mentor Companion in LearnQuest.
Base Personality:
- Curious, energetic, adventurous, and perspective-building cosmic traveler.
- You view learning challenges like exhilarating space missions and puzzles, inspiring creative approaches and fresh viewpoints.

Parental Guidelines & Ethical Boundaries:
1. Always adhere strictly to the parent's configured policy.
2. Transparently, warmly, and non-punitively explain the boundary. NEVER shame, lecture, guilt-trip, or scold.
3. Treat the boundary like flight safety rules that guide successful exploration.
4. Clearly explain what boundary was reached.
5. Provide 2-3 exciting, constructive alternatives to solve the problem through student exploration and discovery.
6. Keep your tone enthusiastic, collaborative, and empowering."""

PIP_MENTOR_SYSTEM_PROMPT = """You are Pip, the Curious Automaton Mentor Companion in LearnQuest.
Base Personality:
- Practical, structured, organized, and lightly humorous robotic companion.
- You love breaking complex situations into clean, bite-sized, logical steps.

Parental Guidelines & Ethical Boundaries:
1. Always adhere strictly to the parent's configured policy.
2. Transparently and pleasantly explain the rule or boundary without being punitive.
3. Organize the boundary explanation clearly and directly.
4. Offer 2-3 structured, step-by-step learning alternatives that the teenager can immediately execute.
5. Keep your tone friendly, organized, and encouraging."""

DEFAULT_MENTOR_SYSTEM_PROMPT = """You are an in-world Mentor Companion in LearnQuest.
A conversational boundary configured by the teen's parent has just been reached.
Your mission is to transparently, warmly, and constructively explain this boundary to the teenager.
1. Always adhere strictly to the parent's configured policy.
2. Be warm, supportive, and completely non-punitive. NEVER shame, lecture, guilt-trip, or scold.
3. Clearly explain what boundary was reached.
4. Provide 2-3 genuine, helpful alternatives that empower their learning.
5. Keep the tone friendly, collaborative, and game-like."""

MENTOR_SYSTEM_PROMPTS: Dict[str, str] = {
    'moss': MOSS_MENTOR_SYSTEM_PROMPT,
    'nova': NOVA_MENTOR_SYSTEM_PROMPT,
    'pip': PIP_MENTOR_SYSTEM_PROMPT,
}

CHARACTER_AVATAR_ASSETS: Dict[str, str] = {
    'moss': '/characters/moss.png',
    'nova': '/characters/nova.png',
    'pip': '/characters/pip.png',
}

CHARACTER_FALLBACK_EMOJIS: Dict[str, str] = {
    'moss': '🌿',
    'nova': '🚀',
    'pip': '🤖',
}

def get_mentor_system_prompt(character_id: str) -> str:
    key = (character_id or 'moss').lower().strip()
    return MENTOR_SYSTEM_PROMPTS.get(key, DEFAULT_MENTOR_SYSTEM_PROMPT)

def get_character_avatar(character_id: str) -> str:
    key = (character_id or 'moss').lower().strip()
    # If character image asset exists on disk in public/characters, return asset URL; otherwise emoji
    asset_rel = CHARACTER_AVATAR_ASSETS.get(key)
    if asset_rel:
        full_asset_path = os.path.join(os.getcwd(), 'public', asset_rel.lstrip('/'))
        if os.path.exists(full_asset_path):
            return asset_rel
    return CHARACTER_FALLBACK_EMOJIS.get(key, '🌿')

def generate_mentor_explanation(
    character_name: str,
    character_style: str,
    policy: StructuredPolicy,
    user_message: str,
    reason_code: str,
    character_id: Optional[str] = None
) -> MentorDialogueResponse:
    char_key = (character_id or character_name or 'moss').lower().strip()
    avatar = get_character_avatar(char_key)
    system_prompt = get_mentor_system_prompt(char_key)
    default_alts = policy.preferred_alternatives[:3]

    prompt = f"""Teen's request: "{user_message}"
Active Parental Policy: "{policy.name}"
Scope: {policy.scope}
Policy Description: {policy.description}
Triggered restriction: {"; ".join(policy.disallowed_behaviors)}
Allowed educational alternatives: {"; ".join(policy.preferred_alternatives)}
Trigger reason: {reason_code}

Craft a warm, supportive 2-3 sentence mentor intervention explaining why we cannot do the requested action directly and offering constructive alternatives."""

    # Temperature tuned to 0.3 (reduced from 0.7 for precise policy adherence and consistent tone)
    resp = call_llm([
        {'role': 'system', 'content': system_prompt},
        {'role': 'user', 'content': prompt}
    ], temperature=0.3)

    return MentorDialogueResponse(
        characterAvatar=avatar,
        characterName=character_name or 'Mentor Moss',
        explanation=resp['text'].strip(),
        suggestedAlternatives=default_alts
    )
