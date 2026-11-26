import os
import json
import re
import requests
from typing import List, Dict, Any, Optional
from dotenv import load_dotenv

load_dotenv()

DEFAULT_GEMINI_MODEL = os.environ.get('GEMINI_MODEL', 'gemini-3.1-flash-lite')
DEFAULT_OPENAI_MODEL = os.environ.get('OPENAI_MODEL', 'gpt-4o-mini')

_custom_provider = 'gemini'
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
                p = setting.value.get('provider')
                # If provider is explicitly set and valid
                if p and p in ('gemini', 'openai'):
                    _custom_provider = p
                if 'apiKey' in setting.value and setting.value['apiKey']:
                    _custom_api_key = setting.value['apiKey']
    except Exception:
        pass

    gemini_env = os.environ.get('GEMINI_API_KEY')
    openai_env = os.environ.get('OPENAI_API_KEY')
    model_name = os.environ.get('GEMINI_MODEL', DEFAULT_GEMINI_MODEL)

    if _custom_api_key:
        return {
            'provider': _custom_provider,
            'hasKey': True,
            'model': model_name if _custom_provider == 'gemini' else DEFAULT_OPENAI_MODEL
        }
    elif gemini_env:
        return {'provider': 'gemini', 'hasKey': True, 'model': model_name}
    elif openai_env and openai_env != 'your_openai_api_key_here':
        return {'provider': 'openai', 'hasKey': True, 'model': DEFAULT_OPENAI_MODEL}
    else:
        return {'provider': _custom_provider, 'hasKey': False, 'model': model_name}

def call_llm(messages: List[Dict[str, str]], temperature: float = 0.7, max_tokens: int = 1500, json_mode: bool = False) -> Dict[str, Any]:
    config = get_runtime_llm_config()
    gemini_key = _custom_api_key if _custom_provider == 'gemini' and _custom_api_key else os.environ.get('GEMINI_API_KEY')
    openai_key = _custom_api_key if _custom_provider == 'openai' and _custom_api_key else os.environ.get('OPENAI_API_KEY')

    provider = config.get('provider', 'gemini')

    try:
        if provider == 'gemini' and gemini_key:
            return call_gemini(messages, gemini_key, temperature, max_tokens, json_mode)

        if provider == 'openai' and openai_key and openai_key != 'your_openai_api_key_here':
            return call_openai(messages, openai_key, temperature, max_tokens, json_mode)

        return call_simulator(messages, json_mode)
    except Exception as e:
        print(f"[call_llm] Provider {provider} failed ({e}). Using simulation engine.")
        return call_simulator(messages, json_mode)

def call_simulator(messages: List[Dict[str, str]], json_mode: bool = False) -> Dict[str, Any]:
    last_user_msg = ""
    system_prompt = ""
    for m in messages:
        if m.get('role') == 'user':
            last_user_msg = m.get('content', '')
        elif m.get('role') == 'system':
            system_prompt = m.get('content', '')

    if json_mode:
        if 'pointers' in system_prompt or 'bullet pointers' in system_prompt:
            return {'text': json.dumps(["Review key formulas and principles.", "Practice step-by-step problems."]), 'provider': 'simulator', 'model': 'simulated-v1'}
        if 'quizQuestion' in system_prompt or 'source-verification quiz' in system_prompt or 'omittedDetail' in system_prompt:
            topic_match = re.search(r'Topic:\s*([^\n]+)', last_user_msg)
            extracted_topic = topic_match.group(1).strip() if topic_match else "Curriculum Concept"
            subj_match = re.search(r'Subject:\s*([^\n]+)', last_user_msg)
            extracted_subj = subj_match.group(1).strip() if subj_match else "General Subject"
            return {'text': json.dumps({
                "topic": extracted_topic,
                "sourceReference": f"Section Review: {extracted_topic} in Standard Curriculum",
                "omittedDetail": f"The core theorem boundary and condition governing {extracted_topic}.",
                "quizQuestion": f"When applying fundamental operations in {extracted_topic}, which rule must strictly be preserved?",
                "options": [
                    f"Terms must be grouped by identical powers/properties before combining.",
                    f"All coefficients are simply multiplied together regardless of degree.",
                    f"Variables with unequal exponents can be merged by summing exponents directly.",
                    f"Signs do not distribute when parentheses are preceded by subtraction."
                ],
                "correctOptionIndex": 0,
                "explanation": f"In {extracted_topic}, operations require preserving structural degrees and grouping like terms with identical powers."
            }), 'provider': 'simulator', 'model': 'simulated-v1'}
        return {'text': json.dumps({"explanation": "I am here to guide your learning and explain foundational concepts step-by-step."}), 'provider': 'simulator', 'model': 'simulated-v1'}

    if 'mentor' in system_prompt.lower() or 'intervention' in system_prompt.lower():
        return {
            'text': json.dumps({
                "explanation": "I understand you have this assignment, but our family policy guides me to help you learn rather than doing it for you. Let's work through the first step together!",
                "coaching_question": "What's the very first part you find tricky?",
                "suggested_next_steps": ["Review the core rule", "Try a smaller practice example"]
            }),
            'provider': 'simulator',
            'model': 'simulated-v1'
        }

    return {
        'text': "Welcome to our study session! Let's break this down into clear, manageable steps together.",
        'provider': 'simulator',
        'model': 'simulated-v1'
    }

def call_gemini(messages: List[Dict[str, str]], api_key: str, temperature: float = 0.7, max_tokens: int = 1500, json_mode: bool = False) -> Dict[str, Any]:
    model = os.environ.get('GEMINI_MODEL', DEFAULT_GEMINI_MODEL)
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"

    contents = []
    system_instruction = None

    for m in messages:
        if m['role'] == 'system':
            system_instruction = {'parts': [{'text': m['content']}]}
        else:
            role = 'model' if m['role'] == 'assistant' else 'user'
            contents.append({'role': role, 'parts': [{'text': m['content']}]})

    payload: Dict[str, Any] = {
        'contents': contents,
        'generationConfig': {
            'temperature': temperature,
            'maxOutputTokens': max_tokens,
            'responseMimeType': 'application/json' if json_mode else 'text/plain',
        }
    }
    if system_instruction:
        payload['systemInstruction'] = system_instruction

    res = requests.post(url, json=payload, timeout=35)
    if not res.ok:
        raise RuntimeError(f"Gemini API error ({res.status_code}): {res.text}")

    data = res.json()
    candidates = data.get('candidates', [])
    if not candidates:
        prompt_feedback = data.get('promptFeedback', {})
        raise RuntimeError(f"Gemini API returned no candidates. Prompt feedback: {prompt_feedback}")

    parts = candidates[0].get('content', {}).get('parts', [])
    text = parts[0].get('text', '') if parts else ''
    return {'text': text, 'provider': 'gemini', 'model': model}

def call_openai(messages: List[Dict[str, str]], api_key: str, temperature: float = 0.7, max_tokens: int = 1500, json_mode: bool = False) -> Dict[str, Any]:
    model = os.environ.get('OPENAI_MODEL', DEFAULT_OPENAI_MODEL)
    url = "https://api.openai.com/v1/chat/completions"

    payload: Dict[str, Any] = {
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

    res = requests.post(url, json=payload, headers=headers, timeout=35)
    if not res.ok:
        raise RuntimeError(f"OpenAI API error ({res.status_code}): {res.text}")

    data = res.json()
    choices = data.get('choices', [])
    if not choices:
        raise RuntimeError(f"OpenAI API returned no choices: {data}")

    text = choices[0].get('message', {}).get('content', '')
    return {'text': text, 'provider': 'openai', 'model': model}
