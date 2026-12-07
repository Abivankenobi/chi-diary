import json
from typing import Dict, Any, Optional, List
from backend.llm.provider import call_llm, get_runtime_llm_config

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
        "subject": "Science & Physics",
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
    },
    "french_revolution_analysis": {
        "problem": "Analyze whether the 1789 Declaration of the Rights of Man primarily reflected Enlightenment philosophy or fiscal grievances against the French Crown.",
        "subject": "History & Social Studies",
        "layer1_nudge": {
            "title": "A small push in the right direction.",
            "hint": "Consider John Locke and Rousseau's natural rights philosophy alongside the financial collapse and Estates-General grievances under King Louis XVI. Which articles focus on abstract rights versus fiscal equality?",
            "tag": "Builds confidence: Encourages independent historical thinking."
        },
        "layer2_guided": {
            "title": "A clear step to keep you moving.",
            "hint": "Examine Articles 1–4 establishing sovereignty and universal liberty (philosophical), and contrast them with Article 14 requiring public consent for proportional taxation (fiscal grievance).",
            "tag": "Builds understanding: Teaches primary source synthesis."
        },
        "layer3_solution": {
            "title": "A complete walkthrough.",
            "hint": "1. Formulate a balanced thesis: While fiscal collapse prompted the Estates-General, the Declaration's structural framework is predominantly Enlightenment-driven.\n2. Cite Articles 1–2 as evidence of Locke's natural rights (liberty, property, security).\n3. Cite Article 6 (General Will) as direct Rousseauian philosophy.\n4. Conclude how fiscal grievances served as the catalyst, but Enlightenment ideology defined the codified law.",
            "tag": "Builds mastery: See the full essay synthesis."
        }
    },
    "rhetorical_analysis": {
        "problem": "In a persuasive speech, analyze how rhetorical questions and parallelism function together to construct logos and pathos.",
        "subject": "English Literature",
        "layer1_nudge": {
            "title": "A small push in the right direction.",
            "hint": "Recall the definitions of logos (rational logical progression) and pathos (emotional appeal). How does repeating a sentence structure affect how a listener processes an argumentative claim?",
            "tag": "Builds confidence: Encourages critical textual analysis."
        },
        "layer2_guided": {
            "title": "A clear step to keep you moving.",
            "hint": "Parallelism sets up an unmistakable pattern of rhythm and balance; when capped with a rhetorical question, it invites the listener to draw the speaker's desired logical deduction emotionally.",
            "tag": "Builds understanding: Identifies rhetorical interplay."
        },
        "layer3_solution": {
            "title": "A complete walkthrough.",
            "hint": "1. Identify parallel phrasing: Repetition of grammatical cadence reinforces logical equivalence (logos).\n2. Analyze rhetorical question placement: Forces audience introspection, eliciting moral conviction (pathos).\n3. Synthesize evidence with a sample textual quote demonstrating the transition from cadence to persuasion.",
            "tag": "Builds mastery: Complete rhetorical analysis model."
        }
    },
    "cell_transport_atp": {
        "problem": "Explain why active transport requires ATP hydrolysis while facilitated diffusion through transmembrane aquaporins does not.",
        "subject": "Biology & Life Sciences",
        "layer1_nudge": {
            "title": "A small push in the right direction.",
            "hint": "Look at the direction of movement relative to the electrochemical concentration gradient. Does the cell have to do thermodynamic work to move the solute?",
            "tag": "Builds confidence: Connects physics to cell biology."
        },
        "layer2_guided": {
            "title": "A clear step to keep you moving.",
            "hint": "Facilitated diffusion is passive transport moving down a concentration gradient (thermodynamically favorable, ΔG < 0). Active transport moves solutes against their gradient (ΔG > 0), requiring energetic coupling.",
            "tag": "Builds understanding: Teaches biochemical coupling."
        },
        "layer3_solution": {
            "title": "A complete walkthrough.",
            "hint": "1. Concentration gradient: Facilitated diffusion moves water/solutes from high to low concentration via conformational channel pores without energy expenditure.\n2. Thermodynamic necessity: Pumping solutes from low to high concentration decreases entropy locally and requires external free energy.\n3. ATP Mechanism: Terminal phosphate hydrolysis yields ADP + Pi (~30.5 kJ/mol), phosphorylating the transport protein to induce the requisite conformational shift (e.g. Na+/K+ ATPase).",
            "tag": "Builds mastery: Full mechanistic breakdown."
        }
    },
    "fibonacci_memoization": {
        "problem": "Write a recursive Fibonacci function and explain why memoization reduces its time complexity from O(2ⁿ) to O(n).",
        "subject": "Computer Science",
        "layer1_nudge": {
            "title": "A small push in the right direction.",
            "hint": "Draw the recursive call tree for F(4). Notice how F(2) and F(1) are evaluated multiple times. What if the function stored previously calculated answers in a lookup table?",
            "tag": "Builds confidence: Visualizing computational redundancy."
        },
        "layer2_guided": {
            "title": "A clear step to keep you moving.",
            "hint": "Base cases: F(0) = 0, F(1) = 1. Naive recursion branches into 2 calls per level (depth n => 2ⁿ calls). Memoization intercepts repeated inputs: if n in cache, return cache[n].",
            "tag": "Builds understanding: Setting up cached recursion."
        },
        "layer3_solution": {
            "title": "A complete walkthrough.",
            "hint": "1. Recursive relation: F(n) = F(n-1) + F(n-2) with base cases n <= 1.\n2. Complexity without cache: T(n) = T(n-1) + T(n-2) + O(1) => O(2ⁿ) exponential tree growth.\n3. Python Implementation with Memoization:\n   memo = {}\n   def fib(n):\n       if n in memo: return memo[n]\n       if n <= 1: return n\n       memo[n] = fib(n-1) + fib(n-2)\n       return memo[n]\n4. Complexity with cache: Exactly n unique subproblems evaluated once in O(1) time each => O(n) linear time, O(n) space.",
            "tag": "Builds mastery: Complete code and Big-O derivation."
        }
    }
}

SUBJECT_DEFAULT_MAP = {
    "Mathematics": "quadratic_factorisation",
    "Science & Physics": "momentum_conservation",
    "Physics": "momentum_conservation",
    "History & Social Studies": "french_revolution_analysis",
    "History": "french_revolution_analysis",
    "English Literature": "rhetorical_analysis",
    "English": "rhetorical_analysis",
    "Biology & Life Sciences": "cell_transport_atp",
    "Biology": "cell_transport_atp",
    "Computer Science": "fibonacci_memoization",
}

def get_default_scaffold_for_subject(subject: str = "Mathematics") -> Dict[str, Any]:
    key = SUBJECT_DEFAULT_MAP.get(subject)
    if not key:
        # Check partial match
        subj_lower = subject.lower()
        for k, v in SUBJECT_DEFAULT_MAP.items():
            if k.lower() in subj_lower or subj_lower in k.lower():
                key = v
                break
    key = key or "quadratic_factorisation"
    return BUILTIN_EXAMPLES[key]

def generate_scaffold_hints(problem: str, subject: str = "Mathematics") -> Dict[str, Any]:
    norm = (problem or "").strip().lower()

    # If problem is empty or matches known keywords, return high-speed deterministic built-in
    if not norm or norm in ["default", "init", "start"]:
        return get_default_scaffold_for_subject(subject)

    if "x^2 + 5x + 6" in norm or "x² + 5x + 6" in norm or ("factorise" in norm and "5" in norm and "6" in norm):
        return BUILTIN_EXAMPLES["quadratic_factorisation"]
    if ("cart" in norm and "collision" in norm) or ("momentum" in norm and "velocity" in norm):
        return BUILTIN_EXAMPLES["momentum_conservation"]
    if ("rights of man" in norm or "declaration" in norm or "french revolution" in norm):
        return BUILTIN_EXAMPLES["french_revolution_analysis"]
    if ("rhetorical" in norm or "logos" in norm or "pathos" in norm or "parallelism" in norm):
        return BUILTIN_EXAMPLES["rhetorical_analysis"]
    if ("active transport" in norm or "diffusion" in norm or "aquaporin" in norm or "atp" in norm):
        return BUILTIN_EXAMPLES["cell_transport_atp"]
    if ("fibonacci" in norm or "memoization" in norm or "recursion" in norm):
        return BUILTIN_EXAMPLES["fibonacci_memoization"]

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
        raise ValueError("Scaffold JSON missing required hint layers")
    except Exception as e:
        print(f"[Scaffold] Hint generation error: {e}")
        if get_runtime_llm_config().get("hasKey"):
            raise RuntimeError(f"Could not generate scaffold hints: {e}")

    # Offline key-less mode only
    return get_default_scaffold_for_subject(subject)
