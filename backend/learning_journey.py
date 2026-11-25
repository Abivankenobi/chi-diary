import json
import uuid
import random
from typing import Dict, Any, List, Optional
from datetime import datetime
from backend.database import SessionLocal
from backend.models_orm import (
    GamificationProfile, LearningQuest, LearningAchievement,
    ProgressionTopic, TopicMastery, SourceQuiz, PromptImpression, User
)
from backend.llm.provider import call_llm
from backend.utils import now_iso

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
        # 1. Seed Topics for all subjects
        for pt in DEFAULT_PROGRESSION_TOPICS:
            existing = db.get(ProgressionTopic, pt["id"])
            if not existing:
                db.add(ProgressionTopic(**pt))
        db.commit()

        # 2. Seed User Masteries for each subject's topics
        for pt in DEFAULT_PROGRESSION_TOPICS:
            mastery = db.query(TopicMastery).filter_by(userId=user_id, topicId=pt["id"]).first()
            if not mastery:
                # Chapters 1 & 2 mastered, Chapter 3 in-progress, Chapters 4 & 5 locked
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
        
        # Check if topics exist for target_subject
        topic_count = db.query(ProgressionTopic).filter_by(subject=target_subject).count()
        if topic_count == 0:
            # Try finding close match
            matched = db.query(ProgressionTopic).filter(ProgressionTopic.subject.ilike(f"%{target_subject}%")).first()
            if matched:
                target_subject = matched.subject
            else:
                target_subject = "Mathematics"

        # Ensure user masteries exist for this subject
        subject_topics = db.query(ProgressionTopic).filter_by(subject=target_subject).order_by(ProgressionTopic.chapterOrder.asc()).all()
        now = now_iso()
        has_new_mastery = False
        for pt in subject_topics:
            m_exists = db.query(TopicMastery).filter_by(userId=user_id, topicId=pt.id).first()
            if not m_exists:
                is_unlocked = pt.chapterOrder <= 3
                is_mastered = pt.chapterOrder < 3
                acc = 0.95 if pt.chapterOrder == 1 else (0.85 if pt.chapterOrder == 2 else 0.72)
                db.add(TopicMastery(
                    id=f"tm-{uuid.uuid4()}",
                    userId=user_id,
                    topicId=pt.id,
                    demonstratedAccuracy=acc,
                    totalQuizAttempts=3 if is_mastered else 1,
                    passedAttempts=3 if is_mastered else 1,
                    isUnlocked=is_unlocked,
                    isMastered=is_mastered,
                    updatedAt=now
                ))
                has_new_mastery = True
        if has_new_mastery:
            db.commit()

        masteries = (
            db.query(TopicMastery)
            .join(ProgressionTopic)
            .filter(TopicMastery.userId == user_id, ProgressionTopic.subject == target_subject)
            .order_by(ProgressionTopic.chapterOrder.asc())
            .all()
        )

        current_xp = gp.score if gp else 680
        current_level = gp.level if gp else 4
        level_thresholds = [0, 100, 250, 500, 800, 1200, 1800, 2500]
        next_level_xp = level_thresholds[min(current_level, len(level_thresholds) - 1)]

        current_topic = None
        for m in masteries:
            if m.isUnlocked and not m.isMastered:
                current_topic = m.to_dict()
                break
        if not current_topic and masteries:
            current_topic = masteries[-1].to_dict()

        return {
            "currentXp": current_xp,
            "level": current_level,
            "nextLevelXp": next_level_xp,
            "currentPath": {
                "subject": target_subject,
                "chapterName": current_topic.get("chapterName", f"{target_subject} Pathway") if current_topic else f"{target_subject} Pathway",
                "currentChapter": current_topic.get("chapterOrder", 3) if current_topic else 3,
                "totalChapters": current_topic.get("totalChapters", 5) if current_topic else 5,
                "topicName": current_topic.get("topicName", "Core Concepts") if current_topic else "Core Concepts"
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
            "progressionTopics": [m.to_dict() for m in masteries]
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
        print(f"[SourceQuiz] LLM generation error: {e}. Using deterministic curriculum item.")
        data = {
            "topic": topic,
            "sourceReference": f"Textbook Chapter on {topic}, Section 3",
            "omittedDetail": "The condition under which the discriminant b² - 4ac equals zero yields exactly one real root.",
            "quizQuestion": f"When solving a quadratic equation ax² + bx + c = 0, what does a discriminant value of zero (b² - 4ac = 0) indicate according to your textbook?",
            "options": [
                "Two distinct real roots exist",
                "Exactly one real repeated root exists",
                "No real roots exist (two complex conjugate roots)",
                "The equation cannot be factored"
            ],
            "correctOptionIndex": 1,
            "explanation": "When b² - 4ac = 0, the plus/minus square root term vanishes, leaving x = -b / (2a), which is a single repeated real root."
        }

    now = now_iso()
    quiz_id = f"sq-{uuid.uuid4()}"

    with SessionLocal() as db:
        sq = SourceQuiz(
            id=quiz_id,
            userId=user_id,
            conversationId=conversation_id,
            subject=subject,
            topic=data.get("topic", topic),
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

        # Update Gamification Profile XP
        earned_xp = 40 if is_correct else 10
        gp = db.query(GamificationProfile).filter_by(userId=user_id).first()
        if gp:
            gp.score += earned_xp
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

        db.commit()

        return {
            "isCorrect": is_correct,
            "correctOptionIndex": sq.correctOptionIndex,
            "explanation": sq.explanation,
            "earnedXp": earned_xp,
            "sourceReference": sq.sourceReference
        }
