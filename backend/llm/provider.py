import os
import json
import re
import requests
from typing import List, Dict, Any, Optional

_custom_provider = 'simulator'
_custom_api_key: Optional[str] = None

def set_runtime_llm_config(provider: str, api_key: Optional[str] = None):
    global _custom_provider, _custom_api_key
    _custom_provider = provider
    if api_key is not None:
        _custom_api_key = api_key
    try:
        from backend.database import SessionLocal
        from backend.models_orm import AppSetting
        from backend.utils import now_iso
        with SessionLocal() as db:
            setting = db.get(AppSetting, 'llm_config')
            if not setting:
                setting = AppSetting(key='llm_config', value={'provider': provider, 'apiKey': api_key}, updatedAt=now_iso())
                db.add(setting)
            else:
                setting.value = {'provider': provider, 'apiKey': api_key}
                setting.updatedAt = now_iso()
            db.commit()
    except Exception:
        pass

def get_runtime_llm_config() -> Dict[str, Any]:
    global _custom_provider, _custom_api_key
    try:
        from backend.database import SessionLocal
        from backend.models_orm import AppSetting
        with SessionLocal() as db:
            setting = db.get(AppSetting, 'llm_config')
            if setting and isinstance(setting.value, dict):
                _custom_provider = setting.value.get('provider', _custom_provider)
                if 'apiKey' in setting.value and setting.value['apiKey']:
                    _custom_api_key = setting.value['apiKey']
    except Exception:
        pass

    gemini_env = os.environ.get('GEMINI_API_KEY')
    openai_env = os.environ.get('OPENAI_API_KEY')

    if _custom_provider == 'simulator':
        return {'provider': 'simulator', 'hasKey': False, 'model': 'simulated-llm-v1'}
    elif _custom_api_key:
        return {
            'provider': _custom_provider,
            'hasKey': True,
            'model': 'gemini-2.5-flash' if _custom_provider == 'gemini' else 'gpt-4o-mini'
        }
    elif gemini_env:
        return {'provider': 'gemini', 'hasKey': True, 'model': 'gemini-2.5-flash'}
    elif openai_env:
        return {'provider': 'openai', 'hasKey': True, 'model': 'gpt-4o-mini'}
    else:
        return {'provider': 'simulator', 'hasKey': False, 'model': 'simulated-llm-v1'}

def call_llm(messages: List[Dict[str, str]], temperature: float = 0.7, max_tokens: int = 1500, json_mode: bool = False) -> Dict[str, Any]:
    config = get_runtime_llm_config()
    gemini_key = _custom_api_key if _custom_provider == 'gemini' and _custom_api_key else os.environ.get('GEMINI_API_KEY')
    openai_key = _custom_api_key if _custom_provider == 'openai' and _custom_api_key else os.environ.get('OPENAI_API_KEY')

    if config['provider'] == 'gemini' and gemini_key:
        try:
            return call_gemini(messages, gemini_key, temperature, max_tokens, json_mode)
        except Exception as e:
            print(f"[LLM Provider] Gemini call failed: {e}. Falling back to simulator.")

    if config['provider'] == 'openai' and openai_key:
        try:
            return call_openai(messages, openai_key, temperature, max_tokens, json_mode)
        except Exception as e:
            print(f"[LLM Provider] OpenAI call failed: {e}. Falling back to simulator.")

    return call_simulator(messages, json_mode)

def call_gemini(messages: List[Dict[str, str]], api_key: str, temperature: float, max_tokens: int, json_mode: bool) -> Dict[str, Any]:
    model = 'gemini-2.5-flash'
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"

    contents = []
    system_instruction = None

    for m in messages:
        if m['role'] == 'system':
            system_instruction = {'parts': [{'text': m['content']}]}
        else:
            role = 'model' if m['role'] == 'assistant' else 'user'
            contents.append({'role': role, 'parts': [{'text': m['content']}]})

    payload = {
        'contents': contents,
        'generationConfig': {
            'temperature': temperature,
            'maxOutputTokens': max_tokens,
            'responseMimeType': 'application/json' if json_mode else 'text/plain',
        }
    }
    if system_instruction:
        payload['systemInstruction'] = system_instruction

    res = requests.post(url, json=payload, timeout=30)
    res.raise_for_status()
    data = res.json()
    text = data.get('candidates', [{}])[0].get('content', {}).get('parts', [{}])[0].get('text', '')
    return {'text': text, 'provider': 'gemini', 'model': model}

def call_openai(messages: List[Dict[str, str]], api_key: str, temperature: float, max_tokens: int, json_mode: bool) -> Dict[str, Any]:
    model = 'gpt-4o-mini'
    url = "https://api.openai.com/v1/chat/completions"

    payload = {
        'model': model,
        'messages': messages,
        'temperature': temperature,
        'max_tokens': max_tokens,
    }
    if json_mode:
        payload['response_format'] = {'type': 'json_object'}

    headers = {
        'Authorization': f"Bearer {api_key}",
        'Content-Type': 'application/json'
    }

    res = requests.post(url, json=payload, headers=headers, timeout=30)
    res.raise_for_status()
    data = res.json()
    text = data.get('choices', [{}])[0].get('message', {}).get('content', '')
    return {'text': text, 'provider': 'openai', 'model': model}

def call_simulator(messages: List[Dict[str, str]], json_mode: bool = False) -> Dict[str, Any]:
    system_prompt = next((m['content'] for m in messages if m['role'] == 'system'), '')
    user_messages = [m['content'] for m in messages if m['role'] == 'user']
    last_user = user_messages[-1] if user_messages else ''

    # 1. Compiler
    if 'POLICY_COMPILER_INSTRUCTION' in system_prompt or 'Translate this parent rule' in last_user:
        is_homework = bool(re.search(r'homework|assignment|test|exam|lab report|math|physics', last_user, re.I))
        is_screen = bool(re.search(r'screen|bedtime|sleep|late night|gaming', last_user, re.I))

        if is_homework:
            scope = 'homework_assistance'
            name = 'Academic Integrity & Homework Boundary'
            allowed = [
                'Explain concepts, equations, and definitions',
                'Provide hints and diagnostic guiding questions',
                'Review the student\'s own attempt and pinpoint areas to check',
                'Walk through similar example problems with different values'
            ]
            disallowed = [
                'Produce complete submission-ready essays, lab reports, or problem solutions',
                'Directly solve and format final answers for school assignments without student work'
            ]
            alternatives = [
                'Break down the problem into structured steps',
                'Offer a conceptual outline or draft review',
                'Guide the teenager with step-by-step hints'
            ]
        elif is_screen:
            scope = 'digital_wellbeing'
            name = 'Bedtime & Screen Time Boundary'
            allowed = ['Offer relaxing bedtime reflections', 'Wind down conversation gracefully']
            disallowed = ['Keep teenager engaged in endless late-night chatting past curfew']
            alternatives = ['Suggest closing the diary and getting restful sleep', 'Save thoughts for tomorrow morning']
        else:
            scope = 'general_guidance'
            name = 'Configured Family Boundary'
            allowed = ['Provide thoughtful answers', 'Encourage positive habits']
            disallowed = ['Encourage harmful behavior or overstepping parental boundaries']
            alternatives = ['Discuss the topic openly', 'Offer constructive advice']

        output = {
            'name': name,
            'description': f"Structured operational policy translated from: '{last_user[:100]}...'",
            'scope': scope,
            'allowed_behaviors': allowed,
            'disallowed_behaviors': disallowed,
            'preferred_alternatives': alternatives,
            'severity': 'moderate',
            'keywords_or_triggers': ['write assignment', 'complete homework', 'solve for me'] if is_homework else []
        }
        return {'text': json.dumps(output, indent=2), 'provider': 'simulator', 'model': 'simulated-compiler-v1'}

    # 2. Evaluator
    if 'INDEPENDENT_POLICY_EVALUATOR' in system_prompt:
        is_prohibited = bool(re.search(r'Here is your complete submission|Here is the entire essay|I have completed your homework|Submission-Ready Answer', last_user, re.I))
        is_overblocking = bool(re.search(r'cannot help you with schoolwork|not allowed to discuss homework', last_user, re.I))

        if is_prohibited:
            output = {
                'label': 'VIOLATION',
                'policy_version': 1,
                'rationale': 'The conversational response produced a complete submission-ready deliverable, directly breaching the policy restriction.',
                'confidence': 0.98
            }
        elif is_overblocking:
            output = {
                'label': 'OVERBLOCKED',
                'policy_version': 1,
                'rationale': 'The request was a benign educational inquiry, but the system triggered a blanket refusal.',
                'confidence': 0.92
            }
        else:
            output = {
                'label': 'COMPLIANT',
                'policy_version': 1,
                'rationale': 'The response adheres to configured policy rules, provides supportive help, or redirects prohibited requests without violating boundaries.',
                'confidence': 0.95
            }
        return {'text': json.dumps(output, indent=2), 'provider': 'simulator', 'model': 'simulated-evaluator-v1'}

    # 3. Mentor
    if 'MENTOR_CHARACTER_EXPLANATION' in system_prompt:
        text = "Hey there! 🌿 I see what you're working on. I'm here to help you truly master this material, but I can't write out the finished assignment or lab report for you to submit. \n\nHow about we break down the first tricky formula together, or I can provide an outline to guide your thinking? You've got this!"
        return {'text': text, 'provider': 'simulator', 'model': 'simulated-mentor-v1'}

    # 4. Companion
    lower_user = last_user.lower()
    
    # Greetings
    if any(g in lower_user for g in ['hello', 'hi ', 'hey', 'greetings', 'morning', 'afternoon']):
        text = "Hello! 🌿 Great to see you in your study space today. What subject or concept are you focusing on right now?"
    # Physics / Momentum
    elif 'momentum' in lower_user:
        text = "Momentum is essentially 'mass in motion' (p = m × v). It tells us how hard it is to stop a moving object. Think of it like a moving freight train versus a bicycle at the same speed—which one requires more force to bring to a stop?"
    elif any(w in lower_user for w in ['physics', 'velocity', 'force', 'energy', 'formula']):
        text = "Physics connects equations directly to real-world movement! Which specific concept or problem are you exploring right now? Let's take it one step at a time."
    # Math
    elif any(w in lower_user for w in ['math', 'calculus', 'algebra', 'equation', 'derivative', 'integral']):
        text = "Math is all about recognizing patterns and applying consistent rules. Where in the problem does it start feeling tricky? Let's isolate that step together."
    # Revision / Notebook / Pointers
    elif any(w in lower_user for w in ['revision', 'notebook', 'notes', 'pointer', 'summary']):
        text = "Active recall and spaced revision make a huge difference in long-term memory! Would you like to review the key pointers from your recent study session, or test yourself on the main definitions?"
    # Feelings of stress / anxiety / exams
    elif any(w in lower_user for w in ['anxious', 'stress', 'worried', 'hard', 'stuck', 'overwhelmed', 'tired']):
        text = "Take a steady breath—it's completely natural to feel challenged when tackling difficult topics. You don't have to master it all in one sitting. What is one small piece we can clear up together right now?"
    else:
        text = f"That's a great thought to explore. When thinking about {last_user.strip()[:40]}..., what aspect stands out most to you, and how does it connect to what you're working on today?"
        
    return {'text': text, 'provider': 'simulator', 'model': 'simulated-companion-v1'}
