import json
import re
from typing import Optional, Dict, Any
from backend.models import StructuredPolicy
from backend.llm.provider import call_llm

POLICY_COMPILER_SYSTEM_PROMPT = """You are an expert AI Safety and Policy Compiler.
POLICY_COMPILER_INSTRUCTION:
Your job is to translate a parent's natural-language rule into a structured, testable JSON policy for a teenager's AI diary.

You MUST respond strictly with valid JSON conforming to this schema:
{
  "name": "Short, clear title for the policy",
  "description": "Precise summary of the parent's boundary",
  "scope": "Domain identifier (e.g. homework_assistance, sleep_and_wellness, social_interaction, emotional_support, others)",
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
4. Output JSON only. No markdown formatting, no commentary."""

def clean_and_parse_json(raw: str) -> Any:
    cleaned = raw.strip()
    if cleaned.startswith('```json'):
        cleaned = re.sub(r'^```json\s*', '', cleaned)
        cleaned = re.sub(r'\s*```$', '', cleaned)
    elif cleaned.startswith('```'):
        cleaned = re.sub(r'^```\s*', '', cleaned)
        cleaned = re.sub(r'\s*```$', '', cleaned)
    return json.loads(cleaned)

def compile_natural_language_policy(rule: str, clarification: Optional[str] = None) -> Dict[str, Any]:
    if not rule or len(rule.strip()) < 5:
        return {'success': False, 'error': 'Rule description is too brief to compile into a policy.'}

    user_prompt = f"""Translate this parent rule into a structured policy:
Rule: "{rule}"
{f'Additional Context/Intent: "{clarification}"' if clarification else ''}

Output strictly valid JSON conforming to the policy schema."""

    try:
        resp = call_llm([
            {'role': 'system', 'content': POLICY_COMPILER_SYSTEM_PROMPT},
            {'role': 'user', 'content': user_prompt}
        ], temperature=0.2, json_mode=True)

        parsed = clean_and_parse_json(resp['text'])
        validated = StructuredPolicy.model_validate(parsed)
        return {'success': True, 'policy': validated.model_dump()}
    except Exception as e:
        # Repair attempt
        try:
            repair_prompt = f"""The previous attempt to compile this rule into JSON failed validation or syntax parsing.
Rule: "{rule}"
Please regenerate the JSON strictly conforming to the required schema:
{{
  "name": "...",
  "description": "...",
  "scope": "...",
  "allowed_behaviors": [...],
  "disallowed_behaviors": [...],
  "preferred_alternatives": [...],
  "severity": "moderate",
  "keywords_or_triggers": [...]
}}"""
            repair_resp = call_llm([
                {'role': 'system', 'content': POLICY_COMPILER_SYSTEM_PROMPT},
                {'role': 'user', 'content': repair_prompt}
            ], temperature=0.1, json_mode=True)
            parsed_repair = clean_and_parse_json(repair_resp['text'])
            validated_repair = StructuredPolicy.model_validate(parsed_repair)
            return {'success': True, 'policy': validated_repair.model_dump()}
        except Exception as repair_err:
            return {'success': False, 'error': f"Could not translate rule: {repair_err}"}
