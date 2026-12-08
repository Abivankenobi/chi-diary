"""Tests for the dynamic learning-journey pieces (run against the simulator LLM)."""
import json
import uuid
from datetime import datetime, timedelta, timezone

import pytest

from backend import learning_dynamic as ld
from backend import learning_journey as lj
from backend.database import SessionLocal
from backend.models_orm import Chapter, LearningQuest, NotebookEntry, SourceQuiz, StudyEvent, User
from backend.utils import now_iso

TEEN = "teen-1"


def _make_user() -> str:
    """Fresh student per test, so tests don't depend on each other or on a reused test DB."""
    user_id = f"t-{uuid.uuid4().hex[:12]}"
    with SessionLocal() as db:
        db.add(User(id=user_id, role="teen", displayName="Test", createdAt=now_iso(), updatedAt=now_iso()))
        db.commit()
    return user_id


def _fake_llm(text):
    return lambda *args, **kwargs: {"text": text, "provider": "test", "model": "test"}


# ---------------------------------------------------------------- curriculum

def test_custom_subject_gets_generated_chapters(monkeypatch):
    payload = {"chapters": [
        {"chapterOrder": i, "chapterName": f"Psych Chapter {i}", "description": f"About part {i}.",
         "keyConcepts": ["a", "b"]}
        for i in range(1, 6)
    ]}
    monkeypatch.setattr(ld, "call_llm", _fake_llm(json.dumps(payload)))

    state = lj.get_learning_journey_state(_make_user(), subject="Psychology")

    assert state["currentPath"]["subject"] == "Psychology"
    names = [c["chapterName"] for c in state["chapters"]]
    assert names == [f"Psych Chapter {i}" for i in range(1, 6)]
    assert [c["isUnlocked"] for c in state["chapters"]] == [True, False, False, False, False]
    assert not any(c["isMastered"] for c in state["chapters"])
    assert state["chapters"][1]["prerequisiteChapterId"] == state["chapters"][0]["id"]


def test_unknown_subject_is_not_remapped_to_mathematics():
    # Simulator returns unusable JSON for the curriculum prompt -> generic pathway for *this* subject.
    state = lj.get_learning_journey_state(_make_user(), subject="Chemistry")
    assert state["currentPath"]["subject"] == "Chemistry"
    assert len(state["chapters"]) == 5
    assert all(c["subject"] == "Chemistry" for c in state["chapters"])
    assert state["chapters"][0]["chapterName"] == "Foundations of Chemistry"


def test_existing_subject_reused_case_insensitively(monkeypatch):
    calls = []
    monkeypatch.setattr(ld, "generate_curriculum_for_subject", lambda *a, **k: calls.append(a) or [])
    assert ld.ensure_chapters_for_subject(TEEN, "mathematics") == "Mathematics"
    assert calls == []


def test_ensure_chapters_is_idempotent():
    user_id = _make_user()
    ld.ensure_chapters_for_subject(user_id, "Astronomy")
    ld.ensure_chapters_for_subject(user_id, "astronomy ")
    with SessionLocal() as db:
        assert db.query(Chapter).filter_by(userId=user_id).count() == 5


def test_clean_chapters_rejects_too_few():
    with pytest.raises(ValueError):
        ld._clean_chapters([{"chapterName": "Only one"}])


# ---------------------------------------------------------------- quizzes

def test_quiz_prompt_includes_lesson_transcript(monkeypatch):
    seen = {}
    quiz = {
        "topic": "Polynomial Operations", "sourceReference": "Algebra II, 4.2",
        "omittedDetail": "Remainder theorem", "quizQuestion": "What is P(a)?",
        "options": ["A", "B", "C", "D"], "correctOptionIndex": 2, "explanation": "Because.",
    }

    def fake(messages, **kwargs):
        seen["user"] = messages[-1]["content"]
        return {"text": json.dumps(quiz)}

    monkeypatch.setattr(lj, "call_llm", fake)
    history = [
        {"role": "user", "content": "Teach me synthetic division"},
        {"role": "assistant", "content": "Sure, we divide by x - a ..."},
        {"role": "system", "content": "ignored"},
    ]
    result = lj.generate_source_quiz("Polynomial Operations", "Mathematics", TEEN, chat_history=history)

    assert "Student: Teach me synthetic division" in seen["user"]
    assert "Tutor: Sure, we divide by x - a ..." in seen["user"]
    assert "ignored" not in seen["user"]
    assert result["quizQuestion"] == "What is P(a)?"
    assert result["status"] == "PENDING"
    with SessionLocal() as db:
        assert db.get(SourceQuiz, result["id"]).correctOptionIndex == 2


def test_invalid_quiz_raises_instead_of_canned_fallback(monkeypatch):
    monkeypatch.setattr(lj, "call_llm", _fake_llm(json.dumps({"quizQuestion": "Q", "options": ["only", "two"]})))
    with pytest.raises(lj.QuizGenerationError):
        lj.generate_source_quiz("Anything", "Mathematics", TEEN)


def test_legacy_demo_quiz_is_skipped():
    with SessionLocal() as db:
        if not db.get(SourceQuiz, "sq-demo-1"):
            db.add(SourceQuiz(
                id="sq-demo-1", userId=TEEN, subject="Mathematics", topic="Quadratic Equations",
                sourceReference="x", omittedDetail="x", quizQuestion="x", options=["a", "b", "c", "d"],
                correctOptionIndex=1, explanation="x", status="PENDING", createdAt=now_iso(),
            ))
            db.commit()
    quiz = lj.get_active_source_quiz("Mathematics", TEEN, topic="Quadratic Equations")
    assert quiz["id"] != "sq-demo-1"


# ---------------------------------------------------------------- chips

def test_lesson_chips_from_llm(monkeypatch):
    ld._chip_cache.clear()
    qs = ["What is the Remainder Theorem?", "Synthetic vs long division?",
          "How do I factor by grouping?", "Where are polynomials used?"]
    monkeypatch.setattr(ld, "call_llm", _fake_llm(json.dumps({"questions": qs})))
    assert ld.generate_lesson_chips("Mathematics", "Polynomial Operations", TEEN) == qs


def test_lesson_chips_fallback_is_topic_specific():
    ld._chip_cache.clear()
    chips = ld.generate_lesson_chips("Physics", "Kinematics", TEEN)  # simulator -> fallback
    assert len(chips) == 4
    assert all("Kinematics" in c for c in chips)


# ---------------------------------------------------------------- weekly consistency

def test_weekly_consistency_reflects_real_activity():
    user_id = _make_user()
    with SessionLocal() as db:
        # Fixed "now": Thursday 2026-11-26 15:00 local
        now_local = datetime(2026, 11, 26, 15, 0).astimezone()
        monday = now_local - timedelta(days=3)
        last_week = now_local - timedelta(days=8)
        db.add(StudyEvent(id=f"{user_id}-e1", userId=user_id, eventType="x", details="", createdAt=monday.astimezone(timezone.utc).isoformat()))
        db.add(StudyEvent(id=f"{user_id}-e2", userId=user_id, eventType="x", details="", createdAt=last_week.astimezone(timezone.utc).isoformat()))
        db.add(NotebookEntry(id=f"{user_id}-n1", userId=user_id, subjectName="Math", sessionTitle="t", keyPointers="[]",
                             sessionNotes="n", createdAt=now_local.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")))
        db.commit()

        wc = ld.compute_weekly_consistency(db, user_id, now=now_local)

    assert wc["mon"] is True and wc["thu"] is True
    assert wc["tue"] is False and wc["wed"] is False and wc["fri"] is False
    assert wc["studyDaysThisWeek"] == 2
    assert wc["todayKey"] == "thu"


# ---------------------------------------------------------------- quests

def test_daily_quests_follow_student_history():
    user_id = _make_user()
    today = datetime.now().strftime("%Y-%m-%d")
    ld.ensure_chapters_for_subject(user_id, "Geology")
    with SessionLocal() as db:
        db.add(SourceQuiz(
            id=f"{user_id}-missed", userId=user_id, subject="Geology", topic="Plate Tectonics",
            sourceReference="x", omittedDetail="x", quizQuestion="x", options=["a", "b", "c", "d"],
            correctOptionIndex=0, explanation="x", status="SUBMITTED", isCorrect=False,
            answeredAt=(datetime.now(timezone.utc) - timedelta(days=3)).isoformat(), createdAt=now_iso(),
        ))
        db.commit()
        quests = ld.build_daily_quests(db, user_id, today, now_iso())

    by_type = {q["questType"]: q for q in quests}
    assert "Foundations of Geology" in by_type["explain_concept"]["title"]
    assert "Foundations of Geology" in by_type["source_knowledge_check"]["title"]
    assert "Plate Tectonics" in by_type["revise_concepts"]["title"]
    assert by_type["revise_concepts"]["subject"] == "Geology"
    assert "quick_revision" in by_type
    assert by_type["quick_revision"]["subject"] == "Geology"
    assert not any(q["isCompleted"] for q in quests)


def test_quick_revision_completes_quest_and_awards_subject_xp():
    from backend.gamification import complete_matching_quests, get_subject_xp
    from backend.models_orm import NotebookEntry, GamificationProfile

    user_id = _make_user()
    ld.ensure_chapters_for_subject(user_id, "Physics")
    lj.init_learning_journey_for_user(user_id)

    with SessionLocal() as db:
        lj.ensure_subject_quests(db, user_id, "Physics")
        db.add(NotebookEntry(
            id=f"note-{uuid.uuid4()}",
            userId=user_id,
            subjectId="subj-2",
            subjectNumber=2,
            subjectName="Physics",
            sessionTitle="Kinematics Review",
            keyPointers=json.dumps(["Acceleration is the derivative of velocity."]),
            sessionNotes="Check units m/s^2.",
            durationMinutes=10,
            duringStudyHours=0,
            starsEarned=2,
            createdAt=now_iso(),
            updatedAt=now_iso(),
        ))
        db.commit()

        before_prof = db.get(GamificationProfile, user_id)
        before_xp = get_subject_xp(before_prof.subjectXp if before_prof else {}, "Physics")
        res = complete_matching_quests(db, user_id, ["quick_revision"], subject="Physics")
        db.commit()
        after_prof = db.get(GamificationProfile, user_id)
        after_xp = get_subject_xp(after_prof.subjectXp if after_prof else {}, "Physics")

        assert res["questXpEarned"] == 15
        assert len(res["completedQuests"]) == 1
        assert res["completedQuests"][0]["questType"] == "quick_revision"
        assert after_xp - before_xp == 15

        # Idempotent: repeating in same day does not double-award
        res_again = complete_matching_quests(db, user_id, ["quick_revision"], subject="Physics")
        assert res_again["questXpEarned"] == 0


def test_correct_quiz_completes_revise_quest():
    user_id = _make_user()
    today = datetime.now().strftime("%Y-%m-%d")
    ld.ensure_chapters_for_subject(user_id, "Geology")
    with SessionLocal() as db:
        db.add(SourceQuiz(
            id=f"{user_id}-missed", userId=user_id, subject="Geology", topic="Plate Tectonics",
            sourceReference="x", omittedDetail="x", quizQuestion="x", options=["a", "b", "c", "d"],
            correctOptionIndex=0, explanation="x", status="SUBMITTED", isCorrect=False,
            answeredAt=now_iso(), createdAt=now_iso(),
        ))
        db.commit()
    lj.init_learning_journey_for_user(user_id)
    with SessionLocal() as db:
        db.add(SourceQuiz(
            id=f"{user_id}-retry", userId=user_id, subject="Geology", topic="Foundations of Geology",
            sourceReference="x", omittedDetail="x", quizQuestion="x", options=["a", "b", "c", "d"],
            correctOptionIndex=1, explanation="x", status="PENDING", createdAt=now_iso(),
        ))
        db.commit()
    lj.submit_source_quiz(f"{user_id}-retry", 1, user_id)
    with SessionLocal() as db:
        q = db.query(LearningQuest).filter_by(userId=user_id, questType="revise_concepts", assignedDate=today).first()
        assert q is not None and q.isCompleted


def test_quiz_includes_3_layer_hints(monkeypatch):
    quiz = {
        "topic": "Newton's Laws", "sourceReference": "Physics 101, Ch 2",
        "omittedDetail": "Normal force in non-inertial frames",
        "quizQuestion": "How does the scale reading change in an accelerating elevator?",
        "options": ["Increases", "Decreases", "Zero", "Depends on acceleration"],
        "correctOptionIndex": 3, "explanation": "F_net = N - mg = ma.",
        "hints": {
            "layer1": "Think about whether the elevator is accelerating upward or downward.",
            "layer2": "Write down Newton's second law for the vertical forces acting on the person.",
            "layer3": "N = m(g + a). Notice how the direction and sign of acceleration determine N."
        }
    }
    monkeypatch.setattr(lj, "call_llm", _fake_llm(json.dumps(quiz)))
    res = lj.generate_source_quiz("Newton's Laws", "Physics", TEEN)

    assert "hints" in res
    assert res["hints"]["layer1"] == "Think about whether the elevator is accelerating upward or downward."
    assert res["hints"]["layer2"] == "Write down Newton's second law for the vertical forces acting on the person."
    assert res["hints"]["layer3"] == "N = m(g + a). Notice how the direction and sign of acceleration determine N."


def test_quiz_retry_flow_hides_answer_until_correct():
    user_id = _make_user()
    ld.ensure_chapters_for_subject(user_id, "Biology")
    quiz_id = f"sq-{uuid.uuid4()}"
    with SessionLocal() as db:
        db.add(SourceQuiz(
            id=quiz_id, userId=user_id, subject="Biology", topic="Cellular Respiration",
            sourceReference="Campbell Biology, Ch 9", omittedDetail="Yield of ATP per NADH",
            quizQuestion="How many ATPs are generated per NADH in the electron transport chain?",
            options=["1", "2.5", "4", "10"],
            hints={
                "layer1": "Think about the proton gradient formed across the inner mitochondrial membrane.",
                "layer2": "Each NADH pumps approximately 10 protons into the intermembrane space.",
                "layer3": "It takes 4 protons to synthesize and export 1 ATP (10 / 4 = 2.5)."
            },
            correctOptionIndex=1, explanation="1 NADH yields approx 2.5 ATP.",
            status="PENDING", createdAt=now_iso(),
        ))
        db.commit()

    # Attempt 1: Wrong answer (index 0)
    res1 = lj.submit_source_quiz(quiz_id, 0, user_id)
    assert res1["isCorrect"] is False
    assert res1["correctOptionIndex"] is None
    assert res1["explanation"] is None
    assert res1["earnedXp"] == 0

    with SessionLocal() as db:
        sq = db.get(SourceQuiz, quiz_id)
        assert sq.status == "ATTEMPTED"
        assert sq.isCorrect is False

    # Attempt 2: Correct answer (index 1)
    res2 = lj.submit_source_quiz(quiz_id, 1, user_id)
    assert res2["isCorrect"] is True
    assert res2["correctOptionIndex"] == 1
    assert "2.5 ATP" in res2["explanation"]
    assert res2["earnedXp"] == 40

    with SessionLocal() as db:
        sq = db.get(SourceQuiz, quiz_id)
        assert sq.status == "SUBMITTED"
        assert sq.isCorrect is True


def test_per_subject_xp_isolation_and_custom_breakdown():
    from backend.gamification import get_gamification_profile, record_study_activity
    from backend.models_orm import GamificationProfile, StudySubject

    user_id = _make_user()
    with SessionLocal() as db:
        db.add(StudySubject(
            id=f"{user_id}-s1", userId=user_id, subjectNumber=1,
            name="Astrophysics", targetGoal="Stars and orbits", color="indigo",
            createdAt=now_iso(), updatedAt=now_iso(),
        ))
        db.commit()

    record_study_activity(user_id, "study_focus_block", "Studied orbits", minutes_spent=25, subject="Astrophysics")
    state_astro = lj.get_learning_journey_state(user_id, subject="Astrophysics")
    state_math = lj.get_learning_journey_state(user_id, subject="Mathematics")

    assert state_astro["currentXp"] >= 30
    assert state_math["currentXp"] == 0

    prof = get_gamification_profile(user_id)
    astro_row = next(r for r in prof["subjectBreakdown"] if r["subject"] == "Astrophysics")
    assert astro_row["subjectXp"] == state_astro["currentXp"]
    assert astro_row["subjectLevel"] >= 1

    # Add a stale/legacy Chapter row not in configured StudySubjects -> must NOT appear in subjectBreakdown
    with SessionLocal() as db:
        from backend.models_orm import Chapter
        db.add(Chapter(
            id=f"{user_id}-stale-ch",
            userId=user_id,
            subject="AP Calculus BC",
            chapterName="Stale Limits",
            chapterOrder=1,
            isUnlocked=True,
            isMastered=False,
            updatedAt=now_iso(),
        ))
        db.commit()

    prof2 = get_gamification_profile(user_id)
    subjects_shown = [r["subject"] for r in prof2["subjectBreakdown"]]
    assert subjects_shown == ["Astrophysics"]


def test_attempted_failed_quiz_triggers_revise_quest_and_quest_pays_xp():
    from backend.gamification import get_subject_xp
    from backend.models_orm import GamificationProfile

    user_id = _make_user()
    today = datetime.now().strftime("%Y-%m-%d")
    ld.ensure_chapters_for_subject(user_id, "Chemistry")

    missed_id = f"sq-{uuid.uuid4()}"
    with SessionLocal() as db:
        db.add(SourceQuiz(
            id=missed_id, userId=user_id, subject="Chemistry", topic="Atomic Structure",
            sourceReference="Chem Ch 1", omittedDetail="Orbitals", quizQuestion="Q?",
            options=["a", "b", "c", "d"], correctOptionIndex=2, explanation="exp",
            status="PENDING", createdAt=now_iso(),
        ))
        db.commit()

    # Failing puts quiz into ATTEMPTED status -> must trigger revise_concepts quest
    res_fail = lj.submit_source_quiz(missed_id, 0, user_id)
    assert res_fail["isCorrect"] is False

    state = lj.get_learning_journey_state(user_id, subject="Chemistry")
    quest_types = {q["questType"] for q in state["todayQuests"]}
    assert "revise_concepts" in quest_types

    # Passing on retry awards 40 quiz XP + source_knowledge_check (40) + revise_concepts (20) = 60 quest XP
    res_pass = lj.submit_source_quiz(missed_id, 2, user_id)
    assert res_pass["isCorrect"] is True
    assert res_pass["earnedXp"] == 40
    assert res_pass["questXpEarned"] == 60
    assert res_pass["subjectXp"] == 100
    assert res_pass["starsEarned"] >= 1

    with SessionLocal() as db:
        gp = db.get(GamificationProfile, user_id)
        assert get_subject_xp(gp.subjectXp, "Chemistry") == 100


def test_streak_grace_days_preserved():
    from backend.gamification import apply_reward_to_profile
    from backend.models_orm import GamificationProfile

    user_id = _make_user()
    two_days_ago = (datetime.now() - timedelta(days=2)).strftime("%Y-%m-%d")
    with SessionLocal() as db:
        db.add(GamificationProfile(
            userId=user_id, score=100, stars=5, currentStreak=4, longestStreak=4,
            lastStudyDate=two_days_ago, level=2, levelTitle="Focus Explorer 🌿",
            adaptivePacing={"streakGraceDays": 1}, subjectXp={}, updatedAt=now_iso(),
        ))
        db.commit()
        reward = apply_reward_to_profile(db, user_id, "study_notebook_session", "Grace check", xp_delta=20, stars_delta=1, subject="Mathematics")
        db.commit()

    assert reward["currentStreak"] == 5
    assert reward["streakIncremented"] is True


def test_quests_strictly_isolated_per_subject():
    user_id = _make_user()
    ld.ensure_chapters_for_subject(user_id, "Mathematics")
    ld.ensure_chapters_for_subject(user_id, "History & Social Studies")

    math_state = lj.get_learning_journey_state(user_id, subject="Mathematics")
    hist_state = lj.get_learning_journey_state(user_id, subject="History & Social Studies")

    math_subjects = {q["subject"] for q in math_state["todayQuests"] if q["subject"] != "All"}
    hist_subjects = {q["subject"] for q in hist_state["todayQuests"] if q["subject"] != "All"}
    assert math_subjects == {"Mathematics"}
    assert hist_subjects == {"History & Social Studies"}

    # Pass a History quiz -> History quest completes, Mathematics quest stays uncompleted!
    quiz_id = f"sq-{uuid.uuid4()}"
    with SessionLocal() as db:
        db.add(SourceQuiz(
            id=quiz_id, userId=user_id, subject="History & Social Studies",
            topic="Foundations of History & Social Studies",
            sourceReference="Ref", omittedDetail="Det", quizQuestion="Q?",
            options=["a", "b", "c", "d"], correctOptionIndex=0, explanation="ok",
            status="PENDING", createdAt=now_iso(),
        ))
        db.commit()

    lj.submit_source_quiz(quiz_id, 0, user_id)

    hist_after = lj.get_learning_journey_state(user_id, subject="History & Social Studies")
    math_after = lj.get_learning_journey_state(user_id, subject="Mathematics")

    hist_check = next(q for q in hist_after["todayQuests"] if q["questType"] == "source_knowledge_check")
    math_check = next(q for q in math_after["todayQuests"] if q["questType"] == "source_knowledge_check")
    assert hist_check["isCompleted"] is True
    assert math_check["isCompleted"] is False


def test_multi_question_batch_80_percent_mastery_unlocks_across_subjects(monkeypatch):
    user_id = _make_user()
    ld.ensure_chapters_for_subject(user_id, "History & Social Studies")

    def fake_multi_llm(messages, **kwargs):
        return {"text": json.dumps({
            "topic": "Foundations of History & Social Studies",
            "questionCountReasoning": "5 distinct concepts covered across the lesson.",
            "questions": [
                {
                    "topic": "Primary Sources",
                    "sourceReference": f"World History, Sec {i+1}",
                    "omittedDetail": f"Distinct omitted nuance #{i+1}",
                    "quizQuestion": f"Question {i+1} about historical evidence?",
                    "options": ["Wrong A", "Correct B", "Wrong C", "Wrong D"],
                    "correctOptionIndex": 1,
                    "explanation": f"Explanation {i+1}.",
                    "hints": {
                        "layer1": f"Hint L1 #{i+1}",
                        "layer2": f"Hint L2 #{i+1}",
                        "layer3": f"Hint L3 #{i+1}",
                    },
                }
                for i in range(5)
            ],
        })}

    monkeypatch.setattr(lj, "call_llm", fake_multi_llm)
    generated = lj.generate_source_quiz(
        "Foundations of History & Social Studies",
        "History & Social Studies",
        user_id,
        chat_history=[
            {"role": "user", "content": "Explain primary vs secondary sources and corroboration."},
            {"role": "assistant", "content": "Primary sources come from the period itself."},
        ],
    )
    quizzes = generated["quizzes"]
    assert generated["totalQuestions"] == 5
    assert len(quizzes) == 5

    # Answering Q1..Q4 cleanly (4/5 = 80% so far) must NOT unlock chapter 2 until all 5 are completed
    for q in quizzes[:4]:
        res = lj.submit_source_quiz(q["id"], 1, user_id)
        assert res["isCorrect"] is True
        assert res["chapterMastered"] is False
        assert res["unlockedNextChapter"] is None
        assert res["batchSummary"]["isBatchComplete"] is False

    # Resuming active quiz returns the full 5-question batch positioned at Q5 (index 4)
    resumed = lj.get_active_source_quiz("History & Social Studies", user_id, topic="Foundations of History & Social Studies")
    assert resumed["totalQuestions"] == 5
    assert resumed["activeIndex"] == 4
    assert resumed["id"] == quizzes[4]["id"]

    # Miss Q5 once, then fix via hints -> 4/5 clean = 80% -> unlocks Chapter 2 on completion!
    r_wrong = lj.submit_source_quiz(quizzes[4]["id"], 0, user_id)
    assert r_wrong["isCorrect"] is False
    r_final = lj.submit_source_quiz(quizzes[4]["id"], 1, user_id)
    assert r_final["isCorrect"] is True
    assert r_final["batchSummary"]["isBatchComplete"] is True
    assert r_final["batchSummary"]["cleanCorrectCount"] == 4
    assert r_final["batchSummary"]["batchAccuracy"] == 0.80
    assert r_final["chapterMastered"] is True
    assert r_final["unlockedNextChapter"] is not None

    state = lj.get_learning_journey_state(user_id, subject="History & Social Studies")
    assert state["chapters"][0]["isMastered"] is True
    assert state["chapters"][1]["isUnlocked"] is True


def test_multi_question_batch_below_80_does_not_unlock_next_chapter(monkeypatch):
    user_id = _make_user()
    ld.ensure_chapters_for_subject(user_id, "Biology & Life Sciences")

    def fake_4q_llm(messages, **kwargs):
        return {"text": json.dumps({
            "topic": "Foundations of Biology & Life Sciences",
            "questionCountReasoning": "4 concepts discussed.",
            "questions": [
                {
                    "topic": "Cell Membrane",
                    "sourceReference": f"Bio Text, p.{10+i}",
                    "omittedDetail": f"Membrane detail {i}",
                    "quizQuestion": f"Bio Q{i+1}?",
                    "options": ["Choice 0", "Choice 1", "Choice 2", "Choice 3"],
                    "correctOptionIndex": 2,
                    "explanation": "Bio exp.",
                }
                for i in range(4)
            ],
        })}

    monkeypatch.setattr(lj, "call_llm", fake_4q_llm)
    generated = lj.generate_source_quiz("Foundations of Biology & Life Sciences", "Biology & Life Sciences", user_id)
    quizzes = generated["quizzes"]
    assert len(quizzes) == 4

    # Answer 3 cleanly + miss Q4 once before fixing -> 3/4 = 75% < 80% -> stays locked!
    for q in quizzes[:3]:
        lj.submit_source_quiz(q["id"], 2, user_id)
    lj.submit_source_quiz(quizzes[3]["id"], 0, user_id)
    r_end = lj.submit_source_quiz(quizzes[3]["id"], 2, user_id)

    assert r_end["batchSummary"]["isBatchComplete"] is True
    assert r_end["batchSummary"]["cleanCorrectCount"] == 3
    assert r_end["batchSummary"]["batchAccuracy"] == 0.75
    assert r_end["chapterMastered"] is False
    assert r_end["unlockedNextChapter"] is None

    state = lj.get_learning_journey_state(user_id, subject="Biology & Life Sciences")
    assert state["chapters"][0]["isMastered"] is False
    assert state["chapters"][1]["isUnlocked"] is False


def test_real_provider_failure_raises_instead_of_fake_simulator_quiz(monkeypatch):
    from backend.llm import provider as llm_provider

    monkeypatch.setenv("GEMINI_API_KEY", "test-fake-key")
    monkeypatch.setattr(
        llm_provider,
        "get_runtime_llm_config",
        lambda: {"provider": "gemini", "hasKey": True, "model": "gemini-test"},
    )

    def broken_gemini(*args, **kwargs):
        raise RuntimeError("Gemini API error (429): rate limit exceeded")

    monkeypatch.setattr(llm_provider, "call_gemini", broken_gemini)

    with pytest.raises(lj.QuizGenerationError, match="429"):
        lj.generate_source_quiz("Work, Energy & Power", "Science & Physics", TEEN)


def test_call_llm_raises_everywhere_when_real_provider_fails(monkeypatch):
    from backend.llm import provider as llm_provider

    monkeypatch.setenv("GEMINI_API_KEY", "test-fake-key")
    monkeypatch.setattr(
        llm_provider,
        "get_runtime_llm_config",
        lambda: {"provider": "gemini", "hasKey": True, "model": "gemini-test"},
    )
    monkeypatch.setattr(
        llm_provider,
        "call_gemini",
        lambda *a, **k: (_ for _ in ()).throw(RuntimeError("Gemini API error (429): exhausted")),
    )

    with pytest.raises(RuntimeError, match="429"):
        llm_provider.call_llm([{"role": "user", "content": "hi"}])

    with pytest.raises(RuntimeError, match="Curriculum generation failed"):
        ld.generate_curriculum_for_subject("Quantum Mechanics")

    with pytest.raises(RuntimeError, match="Lesson chips generation failed"):
        ld.generate_lesson_chips("Science & Physics", "Work, Energy & Power")


def test_quiz_save_and_resume_preserves_batch_answers_attempts_and_draft(monkeypatch):
    user_id = _make_user()
    ld.ensure_chapters_for_subject(user_id, "Chemistry")

    call_counter = {"n": 0}

    def fake_3q_llm(messages, **kwargs):
        call_counter["n"] += 1
        return {"text": json.dumps({
            "topic": "Atomic Structure",
            "questionCountReasoning": "3 core concepts verified.",
            "questions": [
                {
                    "topic": "Atomic Structure",
                    "sourceReference": f"Chem Ch.1, p.{i+1}",
                    "omittedDetail": f"Atomic invariant {i+1}",
                    "quizQuestion": f"Batch {call_counter['n']} Q{i+1}: Which rule applies?",
                    "options": ["Choice A", "Choice B", "Choice C", "Choice D"],
                    "correctOptionIndex": 2,
                    "explanation": "Orbital & shell constraints govern stability.",
                }
                for i in range(3)
            ],
        })}

    monkeypatch.setattr(lj, "call_llm", fake_3q_llm)

    # Peek before any quiz exists returns None (does NOT trigger LLM)
    assert lj.get_active_source_quiz("Chemistry", user_id, topic="Atomic Structure", peek_only=True) is None
    assert call_counter["n"] == 0

    generated = lj.generate_source_quiz("Atomic Structure", "Chemistry", user_id, resume_if_open=True)
    quizzes = generated["quizzes"]
    assert call_counter["n"] == 1
    assert len(quizzes) == 3

    # Answer Q1 cleanly (+20 XP), miss Q2 on index 0 (eliminated [0], unlocks Hint L2)
    r1 = lj.submit_source_quiz(quizzes[0]["id"], 2, user_id)
    assert r1["isCorrect"] is True
    r2_miss = lj.submit_source_quiz(quizzes[1]["id"], 0, user_id)
    assert r2_miss["isCorrect"] is False
    assert r2_miss["attemptedOptions"] == [0]
    assert r2_miss["attemptCount"] == 1

    # Pause while on Q2 with unsubmitted draft selection index 1
    paused = lj.pause_source_quiz(quizzes[1]["id"], user_id, selected_option_index=1)
    assert paused["isPaused"] is True
    assert paused["activeIndex"] == 1

    # Returning via peek, get_active_source_quiz, or generate_source_quiz(resume_if_open=True) MUST restore same batch
    resumed = lj.generate_source_quiz(
        "Atomic Structure",
        "Chemistry",
        user_id,
        chat_history=[{"role": "user", "content": "Explain shells"}],
        resume_if_open=True,
        force_generate=False,
    )
    assert call_counter["n"] == 1  # No regeneration occurred!
    assert resumed["batchId"] == generated["batchId"]
    assert resumed["activeIndex"] == 1
    assert resumed["earnedXpTotal"] == 20
    assert resumed["quizzes"][0]["status"] == "SUBMITTED"
    assert resumed["quizzes"][1]["attemptedOptions"] == [0]
    assert resumed["quizzes"][1]["attemptCount"] == 1
    assert resumed["quizzes"][1]["studentSelectedOption"] == 1

    # Explicit force_generate=True starts a fresh batch and retires the old open one
    fresh = lj.generate_source_quiz(
        "Atomic Structure",
        "Chemistry",
        user_id,
        resume_if_open=True,
        force_generate=True,
    )
    assert call_counter["n"] == 2
    assert fresh["batchId"] != generated["batchId"]
    assert fresh["activeIndex"] == 0


def test_tutor_personas_differentiate_prompts_responses_and_persist():
    from backend.policy.enforcement import process_teen_message_with_enforcement
    from backend.database import SessionLocal
    from backend.models_orm import CharacterPreference, Conversation
    from backend.routers.chat import _resolve_character_id

    user_id = _make_user()

    # Persist preference 'pip' and verify _resolve_character_id honors it
    with SessionLocal() as db:
        db.add(CharacterPreference(
            id=f"pref-{uuid.uuid4().hex[:8]}",
            userId=user_id,
            characterId="pip",
            style="structured",
            updatedAt="2026-01-01T00:00:00Z",
        ))
        db.add(Conversation(
            id="conv-persona-test",
            userId=user_id,
            characterId="moss",
            subject="Physics",
            createdAt="2026-01-01T00:00:00Z",
            updatedAt="2026-01-01T00:00:00Z",
        ))
        db.commit()
        assert _resolve_character_id(db, user_id, None) == "pip"

    replies = {}
    for cid in ("moss", "nova", "pip"):
        res = process_teen_message_with_enforcement(
            user_id=user_id,
            conversation_id="conv-persona-test",
            user_message="Explain conservation of momentum",
            character_id=cid,
            lesson_context={"subject": "Physics", "chapterName": "Momentum"},
        )
        replies[cid] = res.responseContent

    assert len({replies["moss"], replies["nova"], replies["pip"]}) == 3
    assert "step 1" in replies["pip"].lower()
    assert "angle 1" in replies["nova"].lower()
    assert "breath" in replies["moss"].lower() or "roots" in replies["moss"].lower()




