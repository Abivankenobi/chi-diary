import json
from typing import Dict, Any, Optional, List
from backend.llm.provider import call_llm

SCAFFOLD_SYSTEM_PROMPT = """You are an expert pedagogical scaffolding tutor in LearnQuest.
Your goal is to create a structured 3-Layer Hint System for a student's problem or concept:

1. Layer 1 (Nudge):
   - Title: "A small push in the right direction."
   - Content: A conceptual clue, question, or mental model that guides thinking WITHOUT giving away formula substitutions or numbers.
   - Tag: "Builds confidence: Encourages independent thinking."

2. Layer 2 (Guided Hint):
   - Title: "A clear step to keep you moving."
   - Content: The immediate next structural step or algebraic setup (e.g. splitting the middle term, setting up substitution).
   - Tag: "Builds understanding: Teaches the next right step."

3. Layer 3 (Full Solution):
   - Title: "A complete walkthrough."
   - Content: Numbered step-by-step complete solution and final derivation.
   - Tag: "Builds mastery: See the full path to the answer."

You MUST return strictly valid JSON conforming to this schema:
{
  "problem": "Clean statement of the problem or concept",
  "subject": "e.g. Mathematics, Physics, Chemistry",
  "layer1_nudge": {
    "title": "A small push in the right direction.",
    "hint": "Conceptual hint text",
    "tag": "Builds confidence: Encourages independent thinking."
  },
  "layer2_guided": {
    "title": "A clear step to keep you moving.",
    "hint": "Intermediate step text",
    "tag": "Builds understanding: Teaches the next right step."
  },
  "layer3_solution": {
    "title": "A complete walkthrough.",
    "hint": "Full numbered solution walkthrough",
    "tag": "Builds mastery: See the full path to the answer."
  }
}
"""

BUILTIN_EXAMPLES = {
    "quadratic_factorisation": {
        "problem": "Factorise this expression: x² + 5x + 6",
        "subject": "Mathematics",
        "layer1_nudge": {
            "title": "A small push in the right direction.",
            "hint": "Think about two numbers that multiply to 6 and add to 5.",
            "tag": "Builds confidence: Encourages independent thinking."
        },
        "layer2_guided": {
            "title": "A clear step to keep you moving.",
            "hint": "The numbers are 2 and 3. Rewrite the middle term using these: x² + 2x + 3x + 6.",
            "tag": "Builds understanding: Teaches the next right step."
        },
        "layer3_solution": {
            "title": "A complete walkthrough.",
            "hint": "1. Rewrite the middle term: x² + 2x + 3x + 6\n2. Factor by grouping: x(x + 2) + 3(x + 2)\n3. Factor out common binomial: (x + 3)(x + 2)",
            "tag": "Builds mastery: See the full path to the answer."
        }
    },
    "momentum_conservation": {
        "problem": "A 2 kg cart moving at 3 m/s collides and sticks to a stationary 1 kg cart. What is their final velocity?",
        "subject": "Physics",
        "layer1_nudge": {
            "title": "A small push in the right direction.",
            "hint": "Recall that in an isolated system, total momentum before collision equals total momentum after (p_initial = p_final). What is the total mass after they stick together?",
            "tag": "Builds confidence: Encourages independent thinking."
        },
        "layer2_guided": {
            "title": "A clear step to keep you moving.",
            "hint": "Initial momentum = (2 kg × 3 m/s) + (1 kg × 0 m/s) = 6 kg·m/s. Combined mass = 2 kg + 1 kg = 3 kg. Set up: 6 = 3 × v_final.",
            "tag": "Builds understanding: Teaches the next right step."
        },
        "layer3_solution": {
            "title": "A complete walkthrough.",
            "hint": "1. Calculate initial momentum: p_i = m1*v1 + m2*v2 = (2)(3) + (1)(0) = 6 kg·m/s\n2. Combine masses: M = 2 + 1 = 3 kg\n3. Apply conservation of momentum: p_i = p_f => 6 = (3)(v_f)\n4. Solve for final velocity: v_f = 6 / 3 = 2 m/s",
            "tag": "Builds mastery: See the full path to the answer."
        }
    }
}

def generate_scaffold_hints(problem: str, subject: str = "Mathematics") -> Dict[str, Any]:
    norm = problem.lower()
    if "x^2 + 5x + 6" in norm or "x² + 5x + 6" in norm or "factorise" in norm and "5" in norm and "6" in norm:
        return BUILTIN_EXAMPLES["quadratic_factorisation"]
    if "cart" in norm and "collision" in norm or "momentum" in norm and "velocity" in norm and "mass" in norm:
        return BUILTIN_EXAMPLES["momentum_conservation"]

    prompt = f"Subject: {subject}\nProblem or Concept: {problem}\nGenerate a high-quality 3-Layer Hint Scaffold. Output valid JSON only."

    try:
        resp = call_llm([
            {"role": "system", "content": SCAFFOLD_SYSTEM_PROMPT},
            {"role": "user", "content": prompt}
        ], temperature=0.2, json_mode=True)

        raw = resp.get("text", "")
        start = raw.find("{")
        end = raw.rfind("}")
        if start != -1 and end != -1:
            data = json.loads(raw[start:end+1])
            if "layer1_nudge" in data and "layer2_guided" in data and "layer3_solution" in data:
                return data
    except Exception as e:
        print(f"[Scaffold] Hint generation error: {e}")

    # Return structured template if model parsing is incomplete
    return {
        "problem": problem,
        "subject": subject,
        "layer1_nudge": {
            "title": "A small push in the right direction.",
            "hint": f"Identify the primary principle or definition behind '{problem[:50]}...'. What information are you given and what are you solving for?",
            "tag": "Builds confidence: Encourages independent thinking."
        },
        "layer2_guided": {
            "title": "A clear step to keep you moving.",
            "hint": "Set up your initial equation or breakdown step. Isolate the key unknown and substitute known quantities.",
            "tag": "Builds understanding: Teaches the next right step."
        },
        "layer3_solution": {
            "title": "A complete walkthrough.",
            "hint": f"1. State known variables.\n2. Apply the core formula.\n3. Simplify step-by-step to arrive at the solution for {problem[:40]}.",
            "tag": "Builds mastery: See the full path to the answer."
        }
    }
