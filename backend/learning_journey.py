import json
import uuid
import random
from typing import Dict, Any, List, Optional
from datetime import datetime
from backend.database import SessionLocal
from backend.models_orm import (
    GamificationProfile, LearningQuest, LearningAchievement,
    ProgressionTopic, TopicMastery, SourceQuiz, PromptImpression, User,
    Chapter
)
from backend.llm.provider import call_llm
from backend.utils import now_iso

# Unified 5-chapter progression curriculum across all 6 core subjects
DEFAULT_SUBJECT_CHAPTERS = {
    "Mathematics": [
        {"chapterOrder": 1, "chapterName": "Linear Equations", "description": "Single-variable linear equations and slope-intercept form.", "threshold": 0.80},
        {"chapterOrder": 2, "chapterName": "Systems of Linear Equations", "description": "Substitution and elimination methods for dual-variable systems.", "threshold": 0.80},
        {"chapterOrder": 3, "chapterName": "Quadratic Equations", "description": "Factoring, vertex form, and quadratic formula application.", "threshold": 0.80},
        {"chapterOrder": 4, "chapterName": "Polynomial Operations", "description": "Factoring higher-degree polynomials and synthetic division.", "threshold": 0.80},
        {"chapterOrder": 5, "chapterName": "Rational & Exponential Functions", "description": "Asymptotes, rational expressions, and exponential growth/decay.", "threshold": 0.80},
    ],
    "Science & Physics": [
        {"chapterOrder": 1, "chapterName": "Kinematics & Motion Vectors", "description": "1D and 2D kinematics, position-time graphs, and vector resolution.", "threshold": 0.80},
        {"chapterOrder": 2, "chapterName": "Newton's Laws & Dynamics", "description": "Free-body diagrams, friction forces, and circular motion.", "threshold": 0.80},
        {"chapterOrder": 3, "chapterName": "Work, Energy & Power", "description": "Work-energy theorem, conservation of mechanical energy, and spring force.", "threshold": 0.80},
        {"chapterOrder": 4, "chapterName": "Momentum & Collisions", "description": "Elastic and inelastic collisions, impulse, and center of mass.", "threshold": 0.80},
        {"chapterOrder": 5, "chapterName": "Direct Current Circuits", "description": "Ohm's law, series/parallel resistor combinations, and Kirchhoff's loop rules.", "threshold": 0.80},
    ],
    "History & Social Studies": [
        {"chapterOrder": 1, "chapterName": "Primary Source Analysis", "description": "Evaluating historical bias, context, audience, and source intent.", "threshold": 0.80},
        {"chapterOrder": 2, "chapterName": "The Age of Democratic Revolutions", "description": "Enlightenment ideals and the American and French Revolutions.", "threshold": 0.80},
        {"chapterOrder": 3, "chapterName": "Industrialization & Urban Society", "description": "Technological innovation, labor movements, and migration patterns.", "threshold": 0.80},
        {"chapterOrder": 4, "chapterName": "Civil Rights & Constitutional Equality", "description": "Grassroots activism, landmark legislation, and social justice movements.", "threshold": 0.80},
        {"chapterOrder": 5, "chapterName": "Modern Geopolitics & Global Institutions", "description": "Post-war alliances, international diplomacy, and global economic interdependence.", "threshold": 0.80},
    ],
    "English Literature": [
        {"chapterOrder": 1, "chapterName": "Narrative Arc & Point of View", "description": "Character motives, inciting incidents, and perspective shifts.", "threshold": 0.80},
        {"chapterOrder": 2, "chapterName": "Poetic Meter & Figurative Imagery", "description": "Metaphor, iambic pentameter, symbolism, and sonic devices.", "threshold": 0.80},
        {"chapterOrder": 3, "chapterName": "Rhetorical Devices & Persuasion", "description": "Ethos, pathos, logos, irony, and oratorical structure.", "threshold": 0.80},
        {"chapterOrder": 4, "chapterName": "Thesis Crafting & Evidence Integration", "description": "Formulating defensible claims with synthesized textual citation.", "threshold": 0.80},
        {"chapterOrder": 5, "chapterName": "Comparative Literary Synthesis", "description": "Thematic cross-text synthesis and critical literary theory lenses.", "threshold": 0.80},
    ],
    "Biology & Life Sciences": [
        {"chapterOrder": 1, "chapterName": "Cell Structure & Organelle Transport", "description": "Membrane dynamics, active vs passive transport, and osmolarity.", "threshold": 0.80},
        {"chapterOrder": 2, "chapterName": "Cellular Respiration & Energy Cycles", "description": "Glycolysis, Krebs cycle, and electron transport chain ATP yield.", "threshold": 0.80},
        {"chapterOrder": 3, "chapterName": "Molecular Genetics & DNA Replication", "description": "Transcription, translation, codon reading, and mutation types.", "threshold": 0.80},
        {"chapterOrder": 4, "chapterName": "Evolutionary Selection & Adaptation", "description": "Hardy-Weinberg equilibrium, phylogenetic trees, and speciation.", "threshold": 0.80},
        {"chapterOrder": 5, "chapterName": "Ecosystem Dynamics & Trophic Flow", "description": "Biogeochemical cycles, ecological niches, and trophic cascades.", "threshold": 0.80},
    ],
    "Computer Science": [
        {"chapterOrder": 1, "chapterName": "Variables, Types & Memory Scope", "description": "Primitive types, reference semantics, and variable scoping.", "threshold": 0.80},
        {"chapterOrder": 2, "chapterName": "Control Flow & Conditional Logic", "description": "Boolean expressions, guarded branches, and nested loops.", "threshold": 0.80},
        {"chapterOrder": 3, "chapterName": "Functions, Parameters & Recursion", "description": "Call stacks, pure functions, and base-case termination.", "threshold": 0.80},
        {"chapterOrder": 4, "chapterName": "Data Structures & Hash Tables", "description": "Arrays, linked chains, hash key distribution, and collision handling.", "threshold": 0.80},
        {"chapterOrder": 5, "chapterName": "Algorithmic Efficiency & Big-O", "description": "Time/space complexity analysis, divide-and-conquer, and memoization.", "threshold": 0.80},
    ]
}

DEFAULT_SUBJECT_QUIZZES = [
    {
        "id": "sq-demo-1",
        "subject": "Mathematics",
        "topic": "Quadratic Equations",
        "sourceReference": "Chapter 5, Section 4 of Algebra II: Foundations and Applications",
        "omittedDetail": "The specific nature of the roots when the discriminant is a positive integer that is not a perfect square.",
        "quizQuestion": "Given a quadratic equation with rational coefficients, if the discriminant (b² - 4ac) is a positive integer that is NOT a perfect square, what can be concluded about the roots?",
        "options": [
            "The roots are rational and equal.",
            "The roots are irrational and conjugate pairs.",
            "The roots are complex numbers with non-zero imaginary parts.",
            "The roots are rational and distinct."
        ],
        "correctOptionIndex": 1,
        "explanation": "When the discriminant is positive and not a perfect square, the square root yields an irrational number, resulting in two distinct irrational conjugate roots (-b ± √D) / (2a)."
    },
    {
        "id": "sq-demo-phys",
        "subject": "Science & Physics",
        "topic": "Work, Energy & Power",
        "sourceReference": "Chapter 6, Section 2 of Physics Principles and Problems",
        "omittedDetail": "The distinction between conservative and non-conservative forces in the work-kinetic energy theorem.",
        "quizQuestion": "When a non-conservative force such as kinetic friction does work on an object, how does it alter the mechanical energy of the system?",
        "options": [
            "Mechanical energy is completely conserved and remains constant.",
            "Total mechanical energy decreases, being transformed into internal thermal energy.",
            "Potential energy increases while kinetic energy remains unchanged.",
            "The work done depends solely on initial and final positions, regardless of path."
        ],
        "correctOptionIndex": 1,
        "explanation": "Non-conservative forces dissipate mechanical energy from the macro-system into thermal energy (heat), so ΔE_mechanical = W_nc < 0."
    },
    {
        "id": "sq-demo-hist",
        "subject": "History & Social Studies",
        "topic": "Primary Source Analysis",
        "sourceReference": "Document Reader: 1789 Declaration of the Rights of Man & Citizen, Article 6",
        "omittedDetail": "Rousseau's concept of the 'General Will' as the sole legitimate basis for statutory law.",
        "quizQuestion": "According to Article 6 of the 1789 Declaration of the Rights of Man, what is defined as the foundational source and expression of the Law?",
        "options": [
            "The divine decree and hereditary mandate of the Crown.",
            "The expression of the General Will (la volonté générale).",
            "The unanimous consensus of the First and Second Estates.",
            "The economic treaties established with European allies."
        ],
        "correctOptionIndex": 1,
        "explanation": "Article 6 explicitly states: 'Law is the expression of the general will. Every citizen has a right to participate personally, or through his representative, in its foundation.'"
    },
    {
        "id": "sq-demo-lit",
        "subject": "English Literature",
        "topic": "Rhetorical Devices & Persuasion",
        "sourceReference": "Elements of Style & Classical Rhetoric, Chapter 4: The Aristotelian Appeals",
        "omittedDetail": "How rhetorical questions invert the burden of proof to reinforce logos.",
        "quizQuestion": "Why is a rhetorical question considered a structural logical tool (logos) rather than merely an emotional flourish?",
        "options": [
            "It distracts the reader from logical fallacies in the author's premise.",
            "It forces the audience to supply the implied, logically inevitable conclusion themselves.",
            "It eliminates the need for textual evidence or supporting statistics.",
            "It changes the grammatical perspective from first person to omniscient third person."
        ],
        "correctOptionIndex": 1,
        "explanation": "A rhetorical question guides the audience to reason through the implied syllogism themselves, making the logical conclusion feel self-evident."
    },
    {
        "id": "sq-demo-bio",
        "subject": "Biology & Life Sciences",
        "topic": "Molecular Genetics & DNA Replication",
        "sourceReference": "Campbell Biology, Chapter 16: The Molecular Basis of Inheritance",
        "omittedDetail": "The antiparallel nature of DNA polymerase III requiring discontinuous Okazaki fragments on the lagging strand.",
        "quizQuestion": "During DNA replication, why must DNA Polymerase III synthesize the lagging strand discontinuously in Okazaki fragments?",
        "options": [
            "The lagging strand template lacks adenine-thymine base pairs.",
            "DNA Polymerase can only add free nucleotides to the 3' end of a growing strand (5' to 3' synthesis).",
            "RNA primase is unable to bind to the leading strand template.",
            "Helicase only unwinds one nucleotide every cycle."
        ],
        "correctOptionIndex": 1,
        "explanation": "Because DNA polymerases can only elongate in the 5' to 3' direction, the lagging strand moving away from the replication fork must be synthesized in short segments."
    },
    {
        "id": "sq-demo-cs",
        "subject": "Computer Science",
        "topic": "Functions, Parameters & Recursion",
        "sourceReference": "Structure and Interpretation of Computer Programs, Section 1.2: Procedures and Processes",
        "omittedDetail": "The consumption of call stack frames in linear recursion versus constant space in tail-call optimization.",
        "quizQuestion": "What causes a naive recursive Fibonacci function without tail recursion or memoization to encounter a 'Stack Overflow' on large inputs?",
        "options": [
            "The CPU instruction pipeline halts waiting for cache invalidation.",
            "Each recursive call allocates a new activation frame on the call stack, exhausting memory.",
            "Integer variables in Python overflow beyond 32 bits.",
            "The compiler replaces recursive calls with an infinite while-loop."
        ],
        "correctOptionIndex": 1,
        "explanation": "Every nested function invocation pushes a return address and local scope variables onto the execution call stack; without base-case returns or tail-call elimination, deep recursion exhausts stack memory."
    }
]

# Default Progression Topics for all 6 core subjects
DEFAULT_PROGRESSION_TOPICS = [
    # 1. Mathematics
    {"id": "top-math-1", "subject": "Mathematics", "chapterName": "Algebra Explorer", "topicName": "Linear Equations", "chapterOrder": 1, "totalChapters": 5, "prerequisiteTopicId": None, "masteryThreshold": 0.80, "description": "Single-variable linear equations and slope-intercept form."},
    {"id": "top-math-2", "subject": "Mathematics", "chapterName": "Algebra Explorer", "topicName": "Systems of Linear Equations", "chapterOrder": 2, "totalChapters": 5, "prerequisiteTopicId": "top-math-1", "masteryThreshold": 0.80, "description": "Substitution and elimination methods for dual-variable systems."},
    {"id": "top-math-3", "subject": "Mathematics", "chapterName": "Algebra Explorer", "topicName": "Quadratic Equations", "chapterOrder": 3, "totalChapters": 5, "prerequisiteTopicId": "top-math-2", "masteryThreshold": 0.80, "description": "Factoring, vertex form, and quadratic formula application."},
    {"id": "top-math-4", "subject": "Mathematics", "chapterName": "Algebra Explorer", "topicName": "Polynomial Operations", "chapterOrder": 4, "totalChapters": 5, "prerequisiteTopicId": "top-math-3", "masteryThreshold": 0.80, "description": "Factoring higher-degree polynomials and synthetic division."},
    {"id": "top-math-5", "subject": "Mathematics", "chapterName": "Algebra Explorer", "topicName": "Rational & Exponential Functions", "chapterOrder": 5, "totalChapters": 5, "prerequisiteTopicId": "top-math-4", "masteryThreshold": 0.80, "description": "Asymptotes, rational expressions, and exponential growth/decay."},

    # 2. Science & Physics
    {"id": "top-phys-1", "subject": "Science & Physics", "chapterName": "Mechanics & Energy Pathway", "topicName": "Kinematics & Motion Vectors", "chapterOrder": 1, "totalChapters": 5, "prerequisiteTopicId": None, "masteryThreshold": 0.80, "description": "1D and 2D kinematics, position-time graphs, and vector resolution."},
    {"id": "top-phys-2", "subject": "Science & Physics", "chapterName": "Mechanics & Energy Pathway", "topicName": "Newton's Laws & Dynamics", "chapterOrder": 2, "totalChapters": 5, "prerequisiteTopicId": "top-phys-1", "masteryThreshold": 0.80, "description": "Free-body diagrams, friction forces, and circular motion."},
    {"id": "top-phys-3", "subject": "Science & Physics", "chapterName": "Mechanics & Energy Pathway", "topicName": "Work, Energy & Power", "chapterOrder": 3, "totalChapters": 5, "prerequisiteTopicId": "top-phys-2", "masteryThreshold": 0.80, "description": "Work-energy theorem, conservation of mechanical energy, and spring force."},
    {"id": "top-phys-4", "subject": "Science & Physics", "chapterName": "Mechanics & Energy Pathway", "topicName": "Momentum & Collisions", "chapterOrder": 4, "totalChapters": 5, "prerequisiteTopicId": "top-phys-3", "masteryThreshold": 0.80, "description": "Elastic and inelastic collisions, impulse, and center of mass."},
    {"id": "top-phys-5", "subject": "Science & Physics", "chapterName": "Mechanics & Energy Pathway", "topicName": "Direct Current Circuits", "chapterOrder": 5, "totalChapters": 5, "prerequisiteTopicId": "top-phys-4", "masteryThreshold": 0.80, "description": "Ohm's law, series/parallel resistor combinations, and Kirchhoff's loop rules."},

    # 3. History & Social Studies
    {"id": "top-hist-1", "subject": "History & Social Studies", "chapterName": "World Revolutions & Society", "topicName": "Primary Source Analysis", "chapterOrder": 1, "totalChapters": 5, "prerequisiteTopicId": None, "masteryThreshold": 0.80, "description": "Evaluating historical bias, context, audience, and source intent."},
    {"id": "top-hist-2", "subject": "History & Social Studies", "chapterName": "World Revolutions & Society", "topicName": "The Age of Democratic Revolutions", "chapterOrder": 2, "totalChapters": 5, "prerequisiteTopicId": "top-hist-1", "masteryThreshold": 0.80, "description": "Enlightenment ideals and the American and French Revolutions."},
    {"id": "top-hist-3", "subject": "History & Social Studies", "chapterName": "World Revolutions & Society", "topicName": "Industrialization & Urban Society", "chapterOrder": 3, "totalChapters": 5, "prerequisiteTopicId": "top-hist-2", "masteryThreshold": 0.80, "description": "Technological innovation, labor movements, and migration patterns."},
    {"id": "top-hist-4", "subject": "History & Social Studies", "chapterName": "World Revolutions & Society", "topicName": "Civil Rights & Constitutional Equality", "chapterOrder": 4, "totalChapters": 5, "prerequisiteTopicId": "top-hist-3", "masteryThreshold": 0.80, "description": "Grassroots activism, landmark legislation, and social justice movements."},
    {"id": "top-hist-5", "subject": "History & Social Studies", "chapterName": "World Revolutions & Society", "topicName": "Modern Geopolitics & Global Institutions", "chapterOrder": 5, "totalChapters": 5, "prerequisiteTopicId": "top-hist-4", "masteryThreshold": 0.80, "description": "Post-war alliances, international diplomacy, and global economic interdependence."},

    # 4. English Literature
    {"id": "top-lit-1", "subject": "English Literature", "chapterName": "Literary Craft & Critical Analysis", "topicName": "Narrative Arc & Point of View", "chapterOrder": 1, "totalChapters": 5, "prerequisiteTopicId": None, "masteryThreshold": 0.80, "description": "Character motives, inciting incidents, and perspective shifts."},
    {"id": "top-lit-2", "subject": "English Literature", "chapterName": "Literary Craft & Critical Analysis", "topicName": "Poetic Meter & Figurative Imagery", "chapterOrder": 2, "totalChapters": 5, "prerequisiteTopicId": "top-lit-1", "masteryThreshold": 0.80, "description": "Metaphor, iambic pentameter, symbolism, and sonic devices."},
    {"id": "top-lit-3", "subject": "English Literature", "chapterName": "Literary Craft & Critical Analysis", "topicName": "Rhetorical Devices & Persuasion", "chapterOrder": 3, "totalChapters": 5, "prerequisiteTopicId": "top-lit-2", "masteryThreshold": 0.80, "description": "Ethos, pathos, logos, irony, and oratorical structure."},
    {"id": "top-lit-4", "subject": "English Literature", "chapterName": "Literary Craft & Critical Analysis", "topicName": "Thesis Crafting & Evidence Integration", "chapterOrder": 4, "totalChapters": 5, "prerequisiteTopicId": "top-lit-3", "masteryThreshold": 0.80, "description": "Formulating defensible claims with synthesized textual citation."},
    {"id": "top-lit-5", "subject": "English Literature", "chapterName": "Literary Craft & Critical Analysis", "topicName": "Comparative Literary Synthesis", "chapterOrder": 5, "totalChapters": 5, "prerequisiteTopicId": "top-lit-4", "masteryThreshold": 0.80, "description": "Thematic cross-text synthesis and critical literary theory lenses."},

    # 5. Biology & Life Sciences
    {"id": "top-bio-1", "subject": "Biology & Life Sciences", "chapterName": "Living Systems & Genetics", "topicName": "Cell Structure & Organelle Transport", "chapterOrder": 1, "totalChapters": 5, "prerequisiteTopicId": None, "masteryThreshold": 0.80, "description": "Membrane dynamics, active vs passive transport, and osmolarity."},
    {"id": "top-bio-2", "subject": "Biology & Life Sciences", "chapterName": "Living Systems & Genetics", "topicName": "Cellular Respiration & Energy Cycles", "chapterOrder": 2, "totalChapters": 5, "prerequisiteTopicId": "top-bio-1", "masteryThreshold": 0.80, "description": "Glycolysis, Krebs cycle, and electron transport chain ATP yield."},
    {"id": "top-bio-3", "subject": "Biology & Life Sciences", "chapterName": "Living Systems & Genetics", "topicName": "Molecular Genetics & DNA Replication", "chapterOrder": 3, "totalChapters": 5, "prerequisiteTopicId": "top-bio-2", "masteryThreshold": 0.80, "description": "Transcription, translation, codon reading, and mutation types."},
    {"id": "top-bio-4", "subject": "Biology & Life Sciences", "chapterName": "Living Systems & Genetics", "topicName": "Evolutionary Selection & Adaptation", "chapterOrder": 4, "totalChapters": 5, "prerequisiteTopicId": "top-bio-3", "masteryThreshold": 0.80, "description": "Hardy-Weinberg equilibrium, phylogenetic trees, and speciation."},
    {"id": "top-bio-5", "subject": "Biology & Life Sciences", "chapterName": "Living Systems & Genetics", "topicName": "Ecosystem Dynamics & Tropic Flow", "chapterOrder": 5, "totalChapters": 5, "prerequisiteTopicId": "top-bio-4", "masteryThreshold": 0.80, "description": "Biogeochemical cycles, ecological niches, and trophic cascades."},

    # 6. Computer Science
    {"id": "top-cs-1", "subject": "Computer Science", "chapterName": "Algorithms & Computational Code", "topicName": "Variables, Types & Memory Scope", "chapterOrder": 1, "totalChapters": 5, "prerequisiteTopicId": None, "masteryThreshold": 0.80, "description": "Primitive types, reference semantics, and variable scoping."},
    {"id": "top-cs-2", "subject": "Computer Science", "chapterName": "Algorithms & Computational Code", "topicName": "Control Flow & Conditional Logic", "chapterOrder": 2, "totalChapters": 5, "prerequisiteTopicId": "top-cs-1", "masteryThreshold": 0.80, "description": "Boolean expressions, guarded branches, and nested loops."},
    {"id": "top-cs-3", "subject": "Computer Science", "chapterName": "Algorithms & Computational Code", "topicName": "Functions, Parameters & Recursion", "chapterOrder": 3, "totalChapters": 5, "prerequisiteTopicId": "top-cs-2", "masteryThreshold": 0.80, "description": "Call stacks, pure functions, and base-case termination."},
    {"id": "top-cs-4", "subject": "Computer Science", "chapterName": "Algorithms & Computational Code", "topicName": "Data Structures & Hash Tables", "chapterOrder": 4, "totalChapters": 5, "prerequisiteTopicId": "top-cs-3", "masteryThreshold": 0.80, "description": "Arrays, linked chains, hash key distribution, and collision handling."},
    {"id": "top-cs-5", "subject": "Computer Science", "chapterName": "Algorithms & Computational Code", "topicName": "Algorithmic Efficiency & Big-O", "chapterOrder": 5, "totalChapters": 5, "prerequisiteTopicId": "top-cs-4", "masteryThreshold": 0.80, "description": "Time/space complexity analysis, divide-and-conquer, and memoization."},
]

DEFAULT_ACHIEVEMENTS = [
    {
        "badgeKey": "independent_thinker",
        "title": "Independent Thinker",
        "description": "Successfully solved 5 problems using only guided hints without revealing the full solution.",
        "icon": "🧠",
        "evidence": "Solved quadratic factorisation and momentum conservation with Level 1/2 hints."
    },
    {
        "badgeKey": "concept_master",
        "title": "Concept Master",
        "description": "Demonstrated conceptual understanding across 5 source-linked validation quizzes.",
        "icon": "🎓",
        "evidence": "Achieved ≥80% on Algebra and Biology knowledge checks."
    },
    {
        "badgeKey": "comeback",
        "title": "Comeback",
        "description": "Successfully revisited and mastered a previously difficult topic after review.",
        "icon": "🔥",
        "evidence": "Revisited quadratic equations and raised accuracy from 50% to 100%."
    },
    {
        "badgeKey": "critical_thinker",
        "title": "Critical Thinker",
        "description": "Identified an intentional nuance or omission in an AI tutor explanation.",
        "icon": "⚡",
        "evidence": "Caught the omitted electron acceptor detail in cellular respiration."
    }
]

PROMPT_RAMP_DOWN_CURVE = {
    1: 0.60,
    2: 0.40,
    3: 0.25,
    4: 0.15,
    5: 0.10,
}
PROMPT_PROBABILITY_FLOOR = 0.05

def init_learning_journey_for_user(user_id: str):
    """Seed topics, masteries, daily quests, and achievements if not already present."""
    now = now_iso()
    today_str = datetime.now().strftime("%Y-%m-%d")

    with SessionLocal() as db:
        # 1. Seed Unified Chapters for all 6 subjects
        for subj, ch_list in DEFAULT_SUBJECT_CHAPTERS.items():
            slug = "".join([c for c in subj[:6].lower() if c.isalnum()])
            prev_id = None
            for ch in ch_list:
                ch_id = f"chap-{user_id}-{slug}-{ch['chapterOrder']}"
                existing_chap = db.query(Chapter).filter_by(userId=user_id, subject=subj, chapterOrder=ch['chapterOrder']).first()
                if not existing_chap:
                    is_unlocked = ch["chapterOrder"] <= 3
                    is_mastered = ch["chapterOrder"] < 3
                    if is_mastered:
                        total_att = 3
                        passed_att = 3 if ch["chapterOrder"] == 1 else 2
                        acc = 1.0 if ch["chapterOrder"] == 1 else 0.85
                    elif is_unlocked:
                        total_att = 1
                        passed_att = 1
                        acc = 0.70
                    else:
                        total_att = 0
                        passed_att = 0
                        acc = 0.0

                    new_ch = Chapter(
                        id=ch_id,
                        userId=user_id,
                        subject=subj,
                        chapterName=ch["chapterName"],
                        chapterOrder=ch["chapterOrder"],
                        prerequisiteChapterId=prev_id,
                        masteryThreshold=ch.get("threshold", 0.80),
                        description=ch.get("description", ""),
                        demonstratedAccuracy=acc,
                        totalQuizAttempts=total_att,
                        passedAttempts=passed_att,
                        isUnlocked=is_unlocked,
                        isMastered=is_mastered,
                        updatedAt=now
                    )
                    db.add(new_ch)
                    prev_id = ch_id
                else:
                    prev_id = existing_chap.id
        db.commit()

        # Seed demo source quizzes for all 6 subjects if not present
        for q_def in DEFAULT_SUBJECT_QUIZZES:
            existing_q = db.get(SourceQuiz, q_def["id"])
            if not existing_q:
                db.add(SourceQuiz(
                    id=q_def["id"],
                    userId=user_id,
                    subject=q_def["subject"],
                    topic=q_def["topic"],
                    sourceReference=q_def["sourceReference"],
                    omittedDetail=q_def["omittedDetail"],
                    quizQuestion=q_def["quizQuestion"],
                    options=q_def["options"],
                    correctOptionIndex=q_def["correctOptionIndex"],
                    explanation=q_def["explanation"],
                    status="PENDING",
                    createdAt=now
                ))
        db.commit()

        # 2. Backward compatibility: Seed legacy Topics and Masteries
        for pt in DEFAULT_PROGRESSION_TOPICS:
            existing = db.get(ProgressionTopic, pt["id"])
            if not existing:
                db.add(ProgressionTopic(**pt))
        db.commit()

        for pt in DEFAULT_PROGRESSION_TOPICS:
            mastery = db.query(TopicMastery).filter_by(userId=user_id, topicId=pt["id"]).first()
            if not mastery:
                is_unlocked = pt["chapterOrder"] <= 3
                is_mastered = pt["chapterOrder"] < 3
                acc = 0.95 if pt["chapterOrder"] == 1 else (0.85 if pt["chapterOrder"] == 2 else 0.70)
                db.add(TopicMastery(
                    id=f"tm-{uuid.uuid4()}",
                    userId=user_id,
                    topicId=pt["id"],
                    demonstratedAccuracy=acc,
                    totalQuizAttempts=3 if is_mastered else 1,
                    passedAttempts=3 if is_mastered else 1,
                    isUnlocked=is_unlocked,
                    isMastered=is_mastered,
                    updatedAt=now
                ))
        db.commit()

        # 3. Seed Today's Quests
        existing_quests = db.query(LearningQuest).filter_by(userId=user_id, assignedDate=today_str).all()
        if not existing_quests:
            quests_to_add = [
                {
                    "id": f"q-{uuid.uuid4()}",
                    "userId": user_id,
                    "title": "Master active chapter core concept",
                    "questType": "solve_problems",
                    "xpReward": 30,
                    "targetCount": 3,
                    "currentProgress": 3,
                    "isCompleted": True,
                    "subject": "All",
                    "assignedDate": today_str,
                    "createdAt": now,
                    "completedAt": now
                },
                {
                    "id": f"q-{uuid.uuid4()}",
                    "userId": user_id,
                    "title": "Revise yesterday's mistakes",
                    "questType": "revise_concepts",
                    "xpReward": 20,
                    "targetCount": 1,
                    "currentProgress": 0,
                    "isCompleted": False,
                    "subject": "All",
                    "assignedDate": today_str,
                    "createdAt": now,
                    "completedAt": None
                },
                {
                    "id": f"q-{uuid.uuid4()}",
                    "userId": user_id,
                    "title": "Explain one concept in your own words",
                    "questType": "explain_concept",
                    "xpReward": 25,
                    "targetCount": 1,
                    "currentProgress": 0,
                    "isCompleted": False,
                    "subject": "All",
                    "assignedDate": today_str,
                    "createdAt": now,
                    "completedAt": None
                },
                {
                    "id": f"q-{uuid.uuid4()}",
                    "userId": user_id,
                    "title": "Complete source-linked knowledge check",
                    "questType": "source_knowledge_check",
                    "xpReward": 40,
                    "targetCount": 1,
                    "currentProgress": 0,
                    "isCompleted": False,
                    "subject": "All",
                    "assignedDate": today_str,
                    "createdAt": now,
                    "completedAt": None
                }
            ]
            for q in quests_to_add:
                db.add(LearningQuest(**q))
            db.commit()

        # 4. Seed Initial Achievement
        existing_ach = db.query(LearningAchievement).filter_by(userId=user_id, badgeKey="independent_thinker").first()
        if not existing_ach:
            db.add(LearningAchievement(
                id=f"ach-{uuid.uuid4()}",
                userId=user_id,
                badgeKey="independent_thinker",
                title="Independent Thinker",
                description="Successfully solved 5 problems using guided hints without revealing the full solution.",
                icon="🧠",
                demonstratedEvidence="Solved quadratic factorisation and momentum conservation with Level 1/2 hints.",
                unlockedAt=now
            ))

        # 5. Check Gamification Profile XP and Pacing
        gp = db.query(GamificationProfile).filter_by(userId=user_id).first()
        if gp:
            if gp.score < 680:
                gp.score = 680
            if gp.level < 4:
                gp.level = 4
                gp.levelTitle = "Algebra Explorer"
            if not gp.weeklyConsistency:
                gp.weeklyConsistency = {
                    "mon": True, "tue": True, "wed": True, "thu": True, "fri": False, "sat": False, "sun": False,
                    "studyDaysThisWeek": 4, "restDaysAllowed": True
                }
            if not gp.adaptivePacing:
                gp.adaptivePacing = {
                    "learningSpeed": "moderate",
                    "streakGraceDays": 1,
                    "reminderFrequencyHours": 12,
                    "scaffoldDepth": "nudge_first",
                    "dailyTargetMinutes": 35
                }
        db.commit()

def get_learning_journey_state(user_id: str, subject: Optional[str] = None) -> Dict[str, Any]:
    init_learning_journey_for_user(user_id)
    today_str = datetime.now().strftime("%Y-%m-%d")

    with SessionLocal() as db:
        gp = db.query(GamificationProfile).filter_by(userId=user_id).first()
        quests = db.query(LearningQuest).filter_by(userId=user_id, assignedDate=today_str).order_by(LearningQuest.createdAt.asc()).all()
        achievements = db.query(LearningAchievement).filter_by(userId=user_id).order_by(LearningAchievement.unlockedAt.desc()).all()

        # Determine target subject
        target_subject = subject or "Mathematics"

        # Check if chapters exist for target_subject
        chap_count = db.query(Chapter).filter_by(userId=user_id, subject=target_subject).count()
        if chap_count == 0:
            matched = db.query(Chapter).filter(Chapter.userId == user_id, Chapter.subject.ilike(f"%{target_subject}%")).first()
            if matched:
                target_subject = matched.subject
            else:
                s_lower = target_subject.lower()
                if any(k in s_lower for k in ["calc", "math", "algeb", "geom", "stat"]):
                    target_subject = "Mathematics"
                elif any(k in s_lower for k in ["phys", "chem", "sci", "mechanic"]):
                    target_subject = "Science & Physics"
                elif any(k in s_lower for k in ["bio", "life", "eco", "anat"]):
                    target_subject = "Biology & Life Sciences"
                elif any(k in s_lower for k in ["hist", "social", "civic", "gov", "revolut"]):
                    target_subject = "History & Social Studies"
                elif any(k in s_lower for k in ["eng", "lit", "writ", "read", "essay"]):
                    target_subject = "English Literature"
                elif any(k in s_lower for k in ["comp", "cs", "code", "prog", "algo", "data struct"]):
                    target_subject = "Computer Science"
                else:
                    target_subject = "Mathematics"

        chapters = (
            db.query(Chapter)
            .filter_by(userId=user_id, subject=target_subject)
            .order_by(Chapter.chapterOrder.asc())
            .all()
        )

        from backend.gamification import calculate_level
        current_xp = gp.score if gp else 0
        current_level, level_title, base_xp, next_level_xp = calculate_level(current_xp)
        if gp and (gp.level != current_level or gp.levelTitle != level_title):
            gp.level = current_level
            gp.levelTitle = level_title
            db.commit()

        current_chapter = None
        for c in chapters:
            if c.isUnlocked and not c.isMastered:
                current_chapter = c
                break
        if not current_chapter and chapters:
            current_chapter = chapters[-1]

        chapter_dicts = [c.to_dict() for c in chapters]

        return {
            "currentXp": current_xp,
            "level": current_level,
            "levelTitle": level_title,
            "levelBaseXp": base_xp,
            "nextLevelXp": next_level_xp,
            "currentPath": {
                "subject": target_subject,
                "chapterName": f"{target_subject} Pathway",
                "currentChapter": current_chapter.chapterOrder if current_chapter else 3,
                "totalChapters": len(chapters) or 5,
                "topicName": current_chapter.chapterName if current_chapter else "Core Concepts"
            },
            "todayQuests": [q.to_dict() for q in quests if q.subject in (target_subject, "All", None)] or [q.to_dict() for q in quests],
            "recentAchievements": [a.to_dict() for a in achievements],
            "weeklyConsistency": gp.weeklyConsistency if (gp and gp.weeklyConsistency) else {
                "mon": True, "tue": True, "wed": True, "thu": True, "fri": False, "sat": False, "sun": False,
                "studyDaysThisWeek": 4, "restDaysAllowed": True
            },
            "adaptivePacing": gp.adaptivePacing if (gp and gp.adaptivePacing) else {
                "learningSpeed": gp.learningSpeed if gp else "moderate",
                "streakGraceDays": 1,
                "reminderFrequencyHours": 12,
                "scaffoldDepth": "nudge_first",
                "dailyTargetMinutes": 35
            },
            "chapters": chapter_dicts,
            "progressionTopics": chapter_dicts
        }

def update_adaptive_pacing(user_id: str, learning_speed: str, pacing_overrides: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    speed_configs = {
        "slow": {"streakGraceDays": 2, "reminderFrequencyHours": 24, "scaffoldDepth": "deep_3_layer", "dailyTargetMinutes": 20},
        "moderate": {"streakGraceDays": 1, "reminderFrequencyHours": 12, "scaffoldDepth": "nudge_first", "dailyTargetMinutes": 35},
        "fast": {"streakGraceDays": 0, "reminderFrequencyHours": 8, "scaffoldDepth": "challenge", "dailyTargetMinutes": 50},
    }
    base_cfg = speed_configs.get(learning_speed.lower(), speed_configs["moderate"])
    if pacing_overrides:
        base_cfg.update(pacing_overrides)

    with SessionLocal() as db:
        gp = db.query(GamificationProfile).filter_by(userId=user_id).first()
        if gp:
            gp.learningSpeed = learning_speed
            gp.adaptivePacing = base_cfg
            gp.updatedAt = now_iso()
            db.commit()
            return {"success": True, "learningSpeed": gp.learningSpeed, "adaptivePacing": gp.adaptivePacing}
        return {"success": False, "error": "Profile not found"}

def evaluate_probabilistic_prompt(user_id: str, category: str = "revision_reminder", prompt_title: str = "", prompt_content: str = "") -> Dict[str, Any]:
    now = now_iso()
    with SessionLocal() as db:
        count = db.query(PromptImpression).filter_by(userId=user_id, category=category).count()
        day_index = min(count + 1, 6)
        prob = PROMPT_RAMP_DOWN_CURVE.get(day_index, PROMPT_PROBABILITY_FLOOR)
        roll = random.random()
        was_delivered = roll <= prob

        if not prompt_title:
            if category == "revision_reminder":
                prompt_title = "Quick Revision Nudge"
                prompt_content = "Would you like to revise the concept before attempting another problem?"
            elif category == "proactive_learning":
                prompt_title = "Next Exploration Step"
                prompt_content = "You are mastering Linear Equations! Ready to try factoring quadratics?"
            else:
                prompt_title = "Study Habit Check"
                prompt_content = "Reflect on one strategy that worked well in today's study block."

        imp = PromptImpression(
            id=f"pimp-{uuid.uuid4()}",
            userId=user_id,
            category=category,
            dayIndex=day_index,
            calculatedProbability=prob,
            randomRoll=round(roll, 3),
            wasDelivered=was_delivered,
            promptTitle=prompt_title,
            promptContent=prompt_content,
            interactionStatus="SHOWN" if was_delivered else "SUPPRESSED",
            createdAt=now
        )
        db.add(imp)
        db.commit()

        return {
            "wasDelivered": was_delivered,
            "dayIndex": day_index,
            "deliveryProbability": prob,
            "randomRoll": round(roll, 3),
            "category": category,
            "promptTitle": prompt_title,
            "promptContent": prompt_content if was_delivered else None,
            "impressionId": imp.id
        }

def record_prompt_interaction(impression_id: str, status: str) -> Dict[str, Any]:
    with SessionLocal() as db:
        imp = db.get(PromptImpression, impression_id)
        if imp:
            imp.interactionStatus = status
            db.commit()
            return {"success": True, "status": status}
        return {"success": False, "error": "Impression not found"}

SOURCE_QUIZ_SYSTEM_PROMPT = """You are an expert curriculum designer and educator in LearnQuest.
A student was just given an AI explanation on a topic.
Your mission is to enforce true learning by generating a Source Knowledge Check Quiz:
1. Identify a key nuance, detail, or formula that was intentionally OMITTED from the initial explanation.
2. Specify the exact source reference the student must consult (e.g. "Chapter 4, Section 2 of Physics Notes" or "Biology Textbook Section 7.3").
3. Create a 4-option multiple-choice question testing the student on that exact omitted detail.
4. Provide the correct option index (0 to 3) and a detailed explanation.

Output valid JSON only:
{
  "topic": "Topic Name",
  "sourceReference": "e.g. Chapter 3, Section 2 of Course Textbook",
  "omittedDetail": "The specific fact or detail left out of the explanation",
  "quizQuestion": "Objective question testing the omitted detail",
  "options": [
    "Option A",
    "Option B",
    "Option C",
    "Option D"
  ],
  "correctOptionIndex": 1,
  "explanation": "Why this answer is correct based on the source"
}
"""

def generate_source_quiz(topic: str, subject: str = "Mathematics", user_id: str = "teen-1", conversation_id: Optional[str] = None) -> Dict[str, Any]:
    prompt = f"Subject: {subject}\nTopic: {topic}\nGenerate a source-verification quiz with an omitted detail and textbook reference. Respond with JSON only."

    try:
        resp = call_llm([
            {"role": "system", "content": SOURCE_QUIZ_SYSTEM_PROMPT},
            {"role": "user", "content": prompt}
        ], temperature=0.2, json_mode=True)

        raw = resp.get("text", "")
        start = raw.find("{")
        end = raw.rfind("}")
        if start != -1 and end != -1:
            data = json.loads(raw[start:end+1])
        else:
            raise ValueError("No JSON object found")
    except Exception as e:
        print(f"[SourceQuiz] LLM generation error: {e}. Using deterministic curriculum item for {subject}.")
        data = None
        for d in DEFAULT_SUBJECT_QUIZZES:
            if d["subject"] == subject or subject.lower() in d["subject"].lower():
                data = d.copy()
                break
        if not data:
            data = DEFAULT_SUBJECT_QUIZZES[0].copy()

    now = now_iso()
    quiz_id = f"sq-{uuid.uuid4()}"

    with SessionLocal() as db:
        sq = SourceQuiz(
            id=quiz_id,
            userId=user_id,
            conversationId=conversation_id,
            subject=subject,
            topic=topic if topic else data.get("topic", "Curriculum Topic"),
            sourceReference=data.get("sourceReference", "Chapter Notes"),
            omittedDetail=data.get("omittedDetail", "Key formula condition"),
            quizQuestion=data.get("quizQuestion", "What is the key condition?"),
            options=data.get("options", []),
            correctOptionIndex=data.get("correctOptionIndex", 0),
            explanation=data.get("explanation", ""),
            status="PENDING",
            createdAt=now
        )
        db.add(sq)
        db.commit()
        return sq.to_dict()

def get_active_source_quiz(subject: str = "Mathematics", user_id: str = "teen-1", topic: Optional[str] = None) -> Dict[str, Any]:
    init_learning_journey_for_user(user_id)
    with SessionLocal() as db:
        # 1. If topic specified, look for pending quiz matching this topic
        if topic:
            topic_lower = topic.strip().lower()
            pending_quizzes = db.query(SourceQuiz).filter(
                SourceQuiz.userId == user_id,
                SourceQuiz.subject == subject,
                SourceQuiz.status == "PENDING"
            ).all()
            for q in pending_quizzes:
                q_topic_lower = (q.topic or "").strip().lower()
                if q_topic_lower and (q_topic_lower in topic_lower or topic_lower in q_topic_lower):
                    return q.to_dict()

            # If no pending quiz for this exact topic, generate one dynamically
            return generate_source_quiz(topic.strip(), subject, user_id)

        # 2. Check if there is an active pending quiz for this user and subject
        quiz = db.query(SourceQuiz).filter(
            SourceQuiz.userId == user_id,
            SourceQuiz.subject == subject,
            SourceQuiz.status == "PENDING"
        ).order_by(SourceQuiz.createdAt.desc()).first()

        if quiz:
            return quiz.to_dict()

        # 3. Check if a demo quiz exists for this subject
        for d in DEFAULT_SUBJECT_QUIZZES:
            if d["subject"] == subject or subject.lower() in d["subject"].lower():
                existing = db.get(SourceQuiz, d["id"])
                if existing:
                    return existing.to_dict()

        # 4. If not found, generate one for the active chapter in this subject
        active_ch = db.query(Chapter).filter(
            Chapter.userId == user_id,
            Chapter.subject == subject,
            Chapter.isUnlocked == True,
            Chapter.isMastered == False
        ).order_by(Chapter.chapterOrder.asc()).first()
        ch_topic = active_ch.chapterName if active_ch else "Core Fundamentals"
        return generate_source_quiz(ch_topic, subject, user_id)

def submit_source_quiz(quiz_id: str, selected_option_index: int, user_id: str) -> Dict[str, Any]:
    now = now_iso()
    with SessionLocal() as db:
        sq = db.get(SourceQuiz, quiz_id)
        if not sq:
            raise ValueError(f"Quiz {quiz_id} not found")

        is_correct = selected_option_index == sq.correctOptionIndex
        sq.studentSelectedOption = selected_option_index
        sq.isCorrect = is_correct
        sq.status = "SUBMITTED"
        sq.answeredAt = now

        # Update Gamification Profile XP & Level
        earned_xp = 40 if is_correct else 10
        gp = db.query(GamificationProfile).filter_by(userId=user_id).first()
        if gp:
            gp.score += earned_xp
            from backend.gamification import calculate_level
            lvl, title, _, _ = calculate_level(gp.score)
            gp.level = lvl
            gp.levelTitle = title
            gp.updatedAt = now

        # Update Source Knowledge Check Quest
        today_str = datetime.now().strftime("%Y-%m-%d")
        quest = db.query(LearningQuest).filter_by(userId=user_id, questType="source_knowledge_check", assignedDate=today_str).first()
        if quest and is_correct:
            quest.currentProgress = 1
            quest.isCompleted = True
            quest.completedAt = now

        # Check for Concept Master Achievement
        if is_correct:
            ach = db.query(LearningAchievement).filter_by(userId=user_id, badgeKey="concept_master").first()
            if not ach:
                db.add(LearningAchievement(
                    id=f"ach-{uuid.uuid4()}",
                    userId=user_id,
                    badgeKey="concept_master",
                    title="Concept Master",
                    description="Demonstrated conceptual understanding across source-linked validation quizzes.",
                    icon="🎓",
                    demonstratedEvidence=f"Passed source-linked knowledge check on {sq.topic} ({sq.sourceReference}).",
                    unlockedAt=now
                ))

        # --- UNIFIED CHAPTER PROGRESSION & UPWARD UNLOCKING ENGINE ---
        target_subject = sq.subject or "Mathematics"

        subject_chapters = (
            db.query(Chapter)
            .filter_by(userId=user_id, subject=target_subject)
            .order_by(Chapter.chapterOrder.asc())
            .all()
        )

        chapter = None
        topic_lower = (sq.topic or "").lower()

        # 1. Try matching by topic/chapterName
        for ch in subject_chapters:
            ch_name_lower = ch.chapterName.lower()
            if ch_name_lower in topic_lower or topic_lower in ch_name_lower:
                chapter = ch
                break

        # 2. If no direct name match, pick active in-progress chapter
        if not chapter:
            for ch in subject_chapters:
                if ch.isUnlocked and not ch.isMastered:
                    chapter = ch
                    break

        # 3. Fallback to first chapter
        if not chapter and subject_chapters:
            chapter = subject_chapters[0]

        chapter_mastered_just_now = False
        unlocked_next_chapter_name = None
        unlocked_next_chapter_order = None

        if chapter:
            chapter.totalQuizAttempts += 1
            if is_correct:
                chapter.passedAttempts += 1

            if chapter.totalQuizAttempts > 0:
                chapter.demonstratedAccuracy = round(chapter.passedAttempts / chapter.totalQuizAttempts, 2)
            chapter.updatedAt = now

            # Check mastery condition: accuracy >= threshold (0.80) and at least 1 successful pass
            if not chapter.isMastered and chapter.demonstratedAccuracy >= chapter.masteryThreshold and chapter.passedAttempts >= 1:
                chapter.isMastered = True
                chapter_mastered_just_now = True

                # Bonus XP for mastering a chapter!
                if gp:
                    gp.score += 50
                    earned_xp += 50

                # Unlock the next chapter in order
                next_chap = db.query(Chapter).filter_by(
                    userId=user_id,
                    subject=chapter.subject,
                    chapterOrder=chapter.chapterOrder + 1
                ).first()

                if next_chap:
                    next_chap.isUnlocked = True
                    next_chap.updatedAt = now
                    unlocked_next_chapter_name = next_chap.chapterName
                    unlocked_next_chapter_order = next_chap.chapterOrder

        db.commit()

        return {
            "isCorrect": is_correct,
            "correctOptionIndex": sq.correctOptionIndex,
            "explanation": sq.explanation,
            "earnedXp": earned_xp,
            "sourceReference": sq.sourceReference,
            "chapterMastered": chapter_mastered_just_now,
            "chapterName": chapter.chapterName if chapter else "",
            "newAccuracy": chapter.demonstratedAccuracy if chapter else 0.0,
            "totalAttempts": chapter.totalQuizAttempts if chapter else 0,
            "passedAttempts": chapter.passedAttempts if chapter else 0,
            "unlockedNextChapter": unlocked_next_chapter_name,
            "nextChapterOrder": unlocked_next_chapter_order,
        }
