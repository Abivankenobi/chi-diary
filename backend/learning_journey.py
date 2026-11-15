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

# Default Progression Topics for Mathematics & Physics
DEFAULT_PROGRESSION_TOPICS = [
    {"id": "top-math-1", "subject": "Mathematics", "chapterName": "Algebra Explorer", "topicName": "Linear Equations", "chapterOrder": 1, "totalChapters": 5, "prerequisiteTopicId": None, "masteryThreshold": 0.80, "description": "Single-variable linear equations and slope-intercept form."},
    {"id": "top-math-2", "subject": "Mathematics", "chapterName": "Algebra Explorer", "topicName": "Systems of Linear Equations", "chapterOrder": 2, "totalChapters": 5, "prerequisiteTopicId": "top-math-1", "masteryThreshold": 0.80, "description": "Substitution and elimination methods for dual-variable systems."},
    {"id": "top-math-3", "subject": "Mathematics", "chapterName": "Algebra Explorer", "topicName": "Quadratic Equations", "chapterOrder": 3, "totalChapters": 5, "prerequisiteTopicId": "top-math-2", "masteryThreshold": 0.80, "description": "Factoring, vertex form, and quadratic formula application."},
    {"id": "top-math-4", "subject": "Mathematics", "chapterName": "Algebra Explorer", "topicName": "Polynomial Operations", "chapterOrder": 4, "totalChapters": 5, "prerequisiteTopicId": "top-math-3", "masteryThreshold": 0.80, "description": "Factoring higher-degree polynomials and synthetic division."},
    {"id": "top-math-5", "subject": "Mathematics", "chapterName": "Algebra Explorer", "topicName": "Rational & Exponential Functions", "chapterOrder": 5, "totalChapters": 5, "prerequisiteTopicId": "top-math-4", "masteryThreshold": 0.80, "description": "Asymptotes, rational expressions, and exponential growth/decay."},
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
        # 1. Seed Topics
        for pt in DEFAULT_PROGRESSION_TOPICS:
            existing = db.get(ProgressionTopic, pt["id"])
            if not existing:
                db.add(ProgressionTopic(**pt))
        db.commit()

        # 2. Seed User Masteries
        for pt in DEFAULT_PROGRESSION_TOPICS:
            mastery = db.query(TopicMastery).filter_by(userId=user_id, topicId=pt["id"]).first()
            if not mastery:
                # Chapter 1 and 2 unlocked, Chapter 3 current, Chapter 4-5 locked
                is_unlocked = pt["chapterOrder"] <= 3
                is_mastered = pt["chapterOrder"] < 3
                acc = 0.95 if pt["chapterOrder"] == 1 else (0.85 if pt["chapterOrder"] == 2 else 0.65)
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

        # 3. Seed Today's Quests
        existing_quests = db.query(LearningQuest).filter_by(userId=user_id, assignedDate=today_str).all()
        if not existing_quests:
            quests_to_add = [
                {
                    "id": f"q-{uuid.uuid4()}",
                    "userId": user_id,
                    "title": "Solve 3 quadratic equations",
                    "questType": "solve_problems",
                    "xpReward": 30,
                    "targetCount": 3,
                    "currentProgress": 3,
                    "isCompleted": True,
                    "subject": "Mathematics",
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
                    "subject": "Mathematics",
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
                    "subject": "Mathematics",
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
                    "subject": "Biology",
                    "assignedDate": today_str,
                    "createdAt": now,
                    "completedAt": None
                }
            ]
            for q in quests_to_add:
                db.add(LearningQuest(**q))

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

def get_learning_journey_state(user_id: str) -> Dict[str, Any]:
    init_learning_journey_for_user(user_id)
    today_str = datetime.now().strftime("%Y-%m-%d")

    with SessionLocal() as db:
        gp = db.query(GamificationProfile).filter_by(userId=user_id).first()
        quests = db.query(LearningQuest).filter_by(userId=user_id, assignedDate=today_str).order_by(LearningQuest.createdAt.asc()).all()
        achievements = db.query(LearningAchievement).filter_by(userId=user_id).order_by(LearningAchievement.unlockedAt.desc()).all()
        masteries = db.query(TopicMastery).filter_by(userId=user_id).join(ProgressionTopic).order_by(ProgressionTopic.chapterOrder.asc()).all()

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
                "chapterName": "Algebra Explorer",
                "currentChapter": current_topic.get("chapterOrder", 3) if current_topic else 3,
                "totalChapters": 5,
                "topicName": current_topic.get("topicName", "Quadratic Equations") if current_topic else "Quadratic Equations"
            },
            "todayQuests": [q.to_dict() for q in quests],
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
