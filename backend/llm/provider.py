import os
import json
import re
import time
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

def call_llm(
    messages: List[Dict[str, str]],
    temperature: float = 0.7,
    max_tokens: int = 1500,
    json_mode: bool = False,
    allow_simulator_fallback: bool = False,
) -> Dict[str, Any]:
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
        if not allow_simulator_fallback:
            raise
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
            transcript_turns = len(re.findall(r'^(Student|Tutor):', last_user_msg, flags=re.MULTILINE))
            target_count = 4 if transcript_turns >= 6 else 3 if transcript_turns >= 3 else 2
            pool = [
                {
                    "topic": extracted_topic,
                    "sourceReference": f"Section 1 Review: {extracted_topic} ({extracted_subj})",
                    "omittedDetail": f"The boundary condition governing when {extracted_topic} rules apply.",
                    "quizQuestion": f"When applying core principles in {extracted_topic} ({extracted_subj}), which invariant condition must hold?",
                    "options": [
                        "Terms and quantities must satisfy the stated domain and unit prerequisites.",
                        "All coefficients can be combined regardless of underlying structure.",
                        "Boundary assumptions may be omitted once a final estimate is formed.",
                        "Signs do not propagate across multi-step transformations."
                    ],
                    "correctOptionIndex": 0,
                    "explanation": f"In {extracted_topic}, valid transformations require preserving the foundational domain and unit constraints.",
                    "hints": {
                        "layer1": f"Think about what conditions must remain true before applying rules in {extracted_topic}.",
                        "layer2": "Look for the option emphasizing structural prerequisites rather than shortcuts.",
                        "layer3": f"Review the foundational assumption of {extracted_topic}: domain and unit consistency must be preserved throughout."
                    }
                },
                {
                    "topic": extracted_topic,
                    "sourceReference": f"Section 2 Proof & Reasoning: {extracted_topic} ({extracted_subj})",
                    "omittedDetail": f"Why intermediate assumptions in {extracted_topic} change the interpretation of results.",
                    "quizQuestion": f"During step-by-step analysis of {extracted_topic}, how should intermediate assumptions be verified?",
                    "options": [
                        "Only after writing down the final answer.",
                        "By testing each step directly against the source principle and stated assumptions.",
                        "By replacing variable constraints with arbitrary averages.",
                        "By assuming linear scaling holds universally."
                    ],
                    "correctOptionIndex": 1,
                    "explanation": f"Verifying intermediate steps against {extracted_topic}'s core principles prevents hidden logical or algebraic errors.",
                    "hints": {
                        "layer1": "Consider when errors usually creep into multi-step reasoning.",
                        "layer2": "Eliminate choices that delay checking constraints or assume unverified shortcuts.",
                        "layer3": "Checking each intermediate step directly against the source principle ensures valid conclusions."
                    }
                },
                {
                    "topic": extracted_topic,
                    "sourceReference": f"Section 3 Application Notes: {extracted_topic} ({extracted_subj})",
                    "omittedDetail": f"Distinguishing standard cases from edge exceptions in {extracted_topic}.",
                    "quizQuestion": f"What is the most reliable way to handle edge exceptions when solving {extracted_topic} problems?",
                    "options": [
                        "Ignore special cases unless explicitly graded.",
                        "Test limiting behavior and edge conditions separately from the general case.",
                        "Assume every exception follows the inverse of the standard rule.",
                        "Discard outlier terms before evaluating."
                    ],
                    "correctOptionIndex": 1,
                    "explanation": f"Separately checking limiting and boundary cases confirms whether the general {extracted_topic} formulation applies.",
                    "hints": {
                        "layer1": "Think about what differentiates a general rule from a special edge case.",
                        "layer2": "Reliable problem solving inspects boundary behavior directly.",
                        "layer3": f"Testing limiting conditions independently reveals where general {extracted_topic} rules apply or need adjustment."
                    }
                },
                {
                    "topic": extracted_topic,
                    "sourceReference": f"Section 4 Synthesis: {extracted_topic} ({extracted_subj})",
                    "omittedDetail": f"Connecting definitions in {extracted_topic} to real evidence from the source.",
                    "quizQuestion": f"Which conclusion is best supported when connecting concepts in {extracted_topic} to source evidence?",
                    "options": [
                        "Memorized labels outweigh causal mechanisms.",
                        "A valid claim links an observable property directly to its underlying mechanism.",
                        "Correlation in a single example guarantees universal truth.",
                        "Source references are optional once key terms are listed."
                    ],
                    "correctOptionIndex": 1,
                    "explanation": f"Source-grounded reasoning pairs observable evidence with the underlying mechanism in {extracted_topic}.",
                    "hints": {
                        "layer1": "Focus on what makes an explanation scientifically or logically complete.",
                        "layer2": "Compare claims that cite evidence versus those based on single examples or rote labels.",
                        "layer3": "Connecting observable evidence directly to the underlying mechanism is the hallmark of mastery."
                    }
                },
            ]
            return {
                'text': json.dumps({
                    "topic": extracted_topic,
                    "questionCountReasoning": f"Selected {target_count} distinct questions matching the breadth of {extracted_topic} concepts covered.",
                    "questions": pool[:target_count],
                }),
                'provider': 'simulator',
                'model': 'simulated-v1'
            }
        return {'text': json.dumps({"explanation": "I am here to guide your learning and explain foundational concepts step-by-step."}), 'provider': 'simulator', 'model': 'simulated-v1'}

    if 'intervention' in system_prompt.lower() or 'coaching_question' in system_prompt.lower():
        return {
            'text': json.dumps({
                "explanation": "I understand you have this assignment, but our family policy guides me to help you learn rather than doing it for you. Let's work through the first step together!",
                "coaching_question": "What's the very first part you find tricky?",
                "suggested_next_steps": ["Review the core rule", "Try a smaller practice example"]
            }),
            'provider': 'simulator',
            'model': 'simulated-v1'
        }

    sys_lower = system_prompt.lower()
    if 'you are nova' in sys_lower:
        return {
            'text': (
                "Ooh, awesome question—let's look at this puzzle from two angles! 🚀\n\n"
                "**Angle 1 (Big-Picture Intuition):** Picture how the quantities shift together when one piece changes.\n"
                "**Angle 2 (Underlying Mechanism):** Underneath that intuition is the rule connecting each input to its outcome.\n\n"
                "**Thought Experiment:** What happens if we push one variable to an extreme right here—which part breaks first?"
            ),
            'provider': 'simulator',
            'model': 'simulated-v1'
        }
    if 'you are pip' in sys_lower:
        return {
            'text': (
                "Pip systems online—zero fluff, clean blueprint coming up! 🤖\n\n"
                "1. **Step 1 (Isolate Inputs):** Pin down exactly what quantities and definitions we have.\n"
                "2. **Step 2 (Apply the Core Rule):** Run the core relationship systematically.\n"
                "3. **Step 3 (Trap Check):** Watch out for signs, units, or boundary assumptions.\n\n"
                "Quick micro-check: Which value belongs in Step 1 first?"
            ),
            'provider': 'simulator',
            'model': 'simulated-v1'
        }
    if 'you are moss' in sys_lower:
        return {
            'text': (
                "Let's take a calm breath and grow this idea step by step together. 🌿\n\n"
                "At its heart, every concept connects naturally back to what you already know, like roots feeding a branch. "
                "Before we jump into formulas, pause for a moment: what part feels most intuitive to you right now, and what feels fuzzy?"
            ),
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

    last_err: Optional[Exception] = None
    for attempt in range(3):
        try:
            res = requests.post(url, json=payload, timeout=60)
            if res.status_code in (429, 500, 502, 503, 504) and attempt < 2:
                time.sleep(1.5 * (attempt + 1))
                continue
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
        except (requests.Timeout, requests.ConnectionError) as exc:
            last_err = exc
            if attempt < 2:
                time.sleep(1.5 * (attempt + 1))
                continue
            raise RuntimeError(f"Gemini request failed after retries: {exc}") from exc
    raise RuntimeError(f"Gemini request failed: {last_err}")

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

    last_err: Optional[Exception] = None
    for attempt in range(3):
        try:
            res = requests.post(url, json=payload, headers=headers, timeout=60)
            if res.status_code in (429, 500, 502, 503, 504) and attempt < 2:
                time.sleep(1.5 * (attempt + 1))
                continue
            if not res.ok:
                raise RuntimeError(f"OpenAI API error ({res.status_code}): {res.text}")

            data = res.json()
            choices = data.get('choices', [])
            if not choices:
                raise RuntimeError(f"OpenAI API returned no choices: {data}")

            text = choices[0].get('message', {}).get('content', '')
            return {'text': text, 'provider': 'openai', 'model': model}
        except (requests.Timeout, requests.ConnectionError) as exc:
            last_err = exc
            if attempt < 2:
                time.sleep(1.5 * (attempt + 1))
                continue
            raise RuntimeError(f"OpenAI request failed after retries: {exc}") from exc
    raise RuntimeError(f"OpenAI request failed: {last_err}")
