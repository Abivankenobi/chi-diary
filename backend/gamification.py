import json
import uuid
from datetime import datetime, timedelta
from typing import Dict, Any, Optional, List, Tuple

from sqlalchemy import func
from backend.database import SessionLocal
from backend.models_orm import User, StudySchedule, GamificationProfile, StudyEvent
from backend.utils import now_iso

# Level Thresholds & Titles
LEVEL_THRESHOLDS = [
    (0, 99, 1, 'Sprout Scholar 🌱'),
    (100, 249, 2, 'Focus Explorer 🌿'),
    (250, 499, 3, 'Quest Scholar 🌟'),
    (500, 799, 4, 'Master Learner 🏆'),
    (800, 1199, 5, 'Scholar Adept ⚡'),
    (1200, 1799, 6, 'Concept Master 🎓'),
    (1800, 2499, 7, 'Grandmaster Sage 🔮'),
    (2500, 3299, 8, 'Luminary Polymath 🌌'),
]

def calculate_level(score: int) -> Tuple[int, str, int, int]:
    """Returns (level, title, current_level_base, next_level_target)"""
    if score < 0:
        score = 0
    for low, high, lvl, title in LEVEL_THRESHOLDS:
        if low <= score <= high:
            return lvl, title, low, high + 1
    # Open-ended scaling for Level 9+
    extra = score - 3300
    additional = (extra // 1000) + 1
    lvl = 8 + additional
    base = 3300 + (additional - 1) * 1000
    target = base + 1000
    return lvl, f"Legendary Scholar Lv.{lvl} ⭐", base, target

def ensure_user_exists(db, user_id: str):
    now = now_iso()
    user = db.get(User, user_id)
    if not user:
        user = User(
            id=user_id,
            role='teen',
            displayName='Student',
            createdAt=now,
            updatedAt=now
        )
        db.add(user)
        db.flush()

def get_study_schedule(user_id: str) -> Dict[str, Any]:
    with SessionLocal() as db:
        sched = db.query(StudySchedule).filter_by(userId=user_id).first()
        if not sched:
            return {
                'id': 'sched-default',
                'userId': user_id,
                'enabled': True,
                'startHour': 16,
                'startMinute': 0,
                'endHour': 19,
                'endMinute': 0,
                'activeDays': ['mon', 'tue', 'wed', 'thu', 'fri'],
                'studyGoalMinutes': 45,
                'bonusStarMultiplier': 2,
                'activeNowOverride': True,
                'parentNote': 'Parent Mandated Study Hours: 4:00 PM – 7:00 PM. 2x Stars and Streak Rewards active!',
                'updatedAt': now_iso()
            }

        res = sched.to_dict()
        res['enabled'] = bool(res['enabled'])
        res['activeNowOverride'] = bool(res['activeNowOverride'])
        if isinstance(res['activeDays'], str):
            try:
                res['activeDays'] = json.loads(res['activeDays'])
            except Exception:
                res['activeDays'] = ['mon', 'tue', 'wed', 'thu', 'fri']
        return res

def is_currently_study_hours(user_id: str) -> Tuple[bool, str, Dict[str, Any]]:
    schedule = get_study_schedule(user_id)
    if not schedule['enabled']:
        return False, "Study hours disabled by parent", schedule

    if schedule.get('activeNowOverride'):
        return True, "Mandated study hours actively enforced by parent (Live Demo Active)", schedule

    now = datetime.now()
    day_abbr = now.strftime('%a').lower()[:3]  # 'mon', 'tue', etc.

    if day_abbr not in schedule.get('activeDays', []):
        return False, f"Today ({day_abbr.upper()}) is not a mandated study day", schedule

    current_minutes = now.hour * 60 + now.minute
    start_minutes = schedule['startHour'] * 60 + schedule['startMinute']
    end_minutes = schedule['endHour'] * 60 + schedule['endMinute']

    if start_minutes <= current_minutes <= end_minutes:
        return True, f"Within mandated study hours ({schedule['startHour']:02d}:{schedule['startMinute']:02d} - {schedule['endHour']:02d}:{schedule['endMinute']:02d})", schedule

    return False, f"Outside study hours. Next study window: {schedule['startHour']:02d}:{schedule['startMinute']:02d} - {schedule['endHour']:02d}:{schedule['endMinute']:02d}", schedule

def update_study_schedule(user_id: str, updates: Dict[str, Any]) -> Dict[str, Any]:
    now = now_iso()

    with SessionLocal() as db:
        ensure_user_exists(db, user_id)
        sched = db.query(StudySchedule).filter_by(userId=user_id).first()
        if not sched:
            sched = StudySchedule(
                id=f"sched-{uuid.uuid4()}",
                userId=user_id,
                enabled=int(updates.get('enabled', 1)),
                startHour=int(updates.get('startHour', 16)),
                startMinute=int(updates.get('startMinute', 0)),
                endHour=int(updates.get('endHour', 19)),
                endMinute=int(updates.get('endMinute', 0)),
                activeDays=updates.get('activeDays', ["mon", "tue", "wed", "thu", "fri"]),
                studyGoalMinutes=int(updates.get('studyGoalMinutes', 45)),
                bonusStarMultiplier=int(updates.get('bonusStarMultiplier', 2)),
                activeNowOverride=int(bool(updates.get('activeNowOverride', 1))),
                parentNote=str(updates.get('parentNote', '')),
                updatedAt=now
            )
            db.add(sched)
        else:
            sched.enabled = int(updates.get('enabled', sched.enabled))
            sched.startHour = int(updates.get('startHour', sched.startHour))
            sched.startMinute = int(updates.get('startMinute', sched.startMinute))
            sched.endHour = int(updates.get('endHour', sched.endHour))
            sched.endMinute = int(updates.get('endMinute', sched.endMinute))
            if 'activeDays' in updates:
                sched.activeDays = updates['activeDays']
            sched.studyGoalMinutes = int(updates.get('studyGoalMinutes', sched.studyGoalMinutes))
            sched.bonusStarMultiplier = int(updates.get('bonusStarMultiplier', sched.bonusStarMultiplier))
            sched.activeNowOverride = int(bool(updates.get('activeNowOverride', sched.activeNowOverride)))
            sched.parentNote = str(updates.get('parentNote', sched.parentNote))
            sched.updatedAt = now

        db.commit()

    return get_study_schedule(user_id)

def get_subject_xp(subject_xp_map: Optional[Dict[str, Any]], subject_name: Optional[str]) -> int:
    """Case-insensitive lookup of accumulated XP for a single subject."""
    if not subject_name or not isinstance(subject_xp_map, dict):
        return 0
    target = subject_name.strip().lower()
    for k, v in subject_xp_map.items():
        if str(k).strip().lower() == target:
            try:
                return max(0, int(v or 0))
            except Exception:
                return 0
    return 0


def _resolve_subject_key(db, user_id: str, subject_name: str, xp_map: Dict[str, Any]) -> str:
    """Return canonical subject casing across StudySubject, Chapter, or existing subjectXp keys."""
    clean = " ".join((subject_name or "").split())
    if not clean:
        return "Mathematics"
    target = clean.lower()
    from backend.models_orm import StudySubject, Chapter
    ss = db.query(StudySubject.name).filter(
        StudySubject.userId == user_id,
        func.lower(StudySubject.name) == target,
    ).first()
    if ss and ss[0]:
        return ss[0]
    ch = db.query(Chapter.subject).filter(
        Chapter.userId == user_id,
        func.lower(Chapter.subject) == target,
    ).first()
    if ch and ch[0]:
        return ch[0]
    for existing_k in xp_map.keys():
        if str(existing_k).strip().lower() == target:
            return str(existing_k)
    return clean


def apply_reward_to_profile(
    db,
    user_id: str,
    event_type: str,
    details: str,
    xp_delta: int = 0,
    stars_delta: int = 0,
    subject: Optional[str] = None,
    update_streak: bool = True,
    during_study_hours: Optional[bool] = None,
) -> Dict[str, Any]:
    """Single source of truth for crediting XP (per-subject + total), stars, streaks, and StudyEvent."""
    now = now_iso()
    today_date = datetime.now().strftime('%Y-%m-%d')
    if during_study_hours is None:
        is_active, _, _ = is_currently_study_hours(user_id)
    else:
        is_active = during_study_hours

    ensure_user_exists(db, user_id)
    prof = db.get(GamificationProfile, user_id)
    if not prof:
        prof = GamificationProfile(
            userId=user_id,
            score=140,
            stars=8,
            currentStreak=3,
            longestStreak=4,
            lastStudyDate=None,
            level=2,
            levelTitle='Focus Explorer 🌿',
            subjectXp={},
            updatedAt=now,
        )
        db.add(prof)
        db.flush()

    prev_global_lvl = prof.level or 1
    current_streak = prof.currentStreak or 0
    longest_streak = prof.longestStreak or 0
    streak_incremented = False

    if update_streak:
        grace_days = 1
        if isinstance(prof.adaptivePacing, dict):
            try:
                grace_days = max(0, int(prof.adaptivePacing.get('streakGraceDays', 1)))
            except Exception:
                grace_days = 1

        last_date = prof.lastStudyDate
        if not last_date:
            current_streak = 1
            streak_incremented = True
        elif last_date != today_date:
            try:
                last_dt = datetime.strptime(last_date[:10], '%Y-%m-%d')
                current_dt = datetime.strptime(today_date, '%Y-%m-%d')
                diff_days = (current_dt - last_dt).days
                if 1 <= diff_days <= 1 + grace_days:
                    current_streak += 1
                    streak_incremented = True
                elif diff_days > 1 + grace_days:
                    current_streak = 1
                    streak_incremented = True
            except Exception:
                current_streak = 1
                streak_incremented = True
        longest_streak = max(longest_streak, current_streak)
        prof.lastStudyDate = today_date

    new_score = max(0, (prof.score or 0) + xp_delta)
    new_stars = max(0, (prof.stars or 0) + stars_delta)
    lvl, title, _, _ = calculate_level(new_score)

    subject_key: Optional[str] = None
    subject_xp_val = 0
    subj_lvl = 1
    subj_title = 'Sprout Scholar 🌱'
    subj_leveled_up = False

    xp_map = dict(prof.subjectXp or {})
    if subject and subject.strip() and subject.strip().lower() not in ("all", "general"):
        subject_key = _resolve_subject_key(db, user_id, subject, xp_map)
        prev_subj_xp = get_subject_xp(xp_map, subject_key)
        prev_subj_lvl, _, _, _ = calculate_level(prev_subj_xp)
        subject_xp_val = max(0, prev_subj_xp + xp_delta)
        # Replace any differently-cased key cleanly
        for k in [k for k in xp_map if str(k).strip().lower() == subject_key.lower() and k != subject_key]:
            xp_map.pop(k, None)
        xp_map[subject_key] = subject_xp_val
        prof.subjectXp = xp_map
        subj_lvl, subj_title, _, _ = calculate_level(subject_xp_val)
        subj_leveled_up = subj_lvl > prev_subj_lvl

    prof.score = new_score
    prof.stars = new_stars
    prof.currentStreak = current_streak
    prof.longestStreak = longest_streak
    prof.level = lvl
    prof.levelTitle = title
    prof.updatedAt = now

    if xp_delta != 0 or stars_delta != 0 or streak_incremented:
        db.add(StudyEvent(
            id=f"evt-{uuid.uuid4()}",
            userId=user_id,
            eventType=event_type,
            subject=subject_key,
            duringStudyHours=1 if is_active else 0,
            starsEarned=stars_delta,
            scoreEarned=xp_delta,
            streakIncremented=1 if streak_incremented else 0,
            details=details,
            createdAt=now,
        ))

    return {
        "starsEarned": stars_delta,
        "scoreEarned": xp_delta,
        "subject": subject_key,
        "subjectXp": subject_xp_val,
        "subjectLevel": subj_lvl,
        "subjectLevelTitle": subj_title,
        "subjectLeveledUp": subj_leveled_up,
        "currentStreak": current_streak,
        "longestStreak": longest_streak,
        "streakIncremented": streak_incremented,
        "level": lvl,
        "levelTitle": title,
        "leveledUp": subj_leveled_up if subject_key else (lvl > prev_global_lvl),
        "totalScore": new_score,
        "totalStars": new_stars,
    }


def complete_matching_quests(
    db,
    user_id: str,
    quest_types: List[str],
    subject: Optional[str] = None,
) -> Dict[str, Any]:
    """Complete eligible daily quests for today and actually award their xpReward."""
    from backend.models_orm import LearningQuest

    today_str = datetime.now().strftime("%Y-%m-%d")
    now = now_iso()
    quests = db.query(LearningQuest).filter(
        LearningQuest.userId == user_id,
        LearningQuest.assignedDate == today_str,
        LearningQuest.questType.in_(quest_types),
        LearningQuest.isCompleted == False,  # noqa: E712
    ).all()

    completed: List[Dict[str, Any]] = []
    quest_xp_earned = 0

    for q in quests:
        q_subj = (q.subject or "").strip()
        # Strict subject isolation: only complete a subject-specific quest when studying that exact subject.
        if q_subj and q_subj.lower() not in ("all", "none", "general"):
            if not subject or q_subj.lower() != subject.strip().lower():
                continue
        q.currentProgress = q.targetCount or 1
        q.isCompleted = True
        q.completedAt = now
        xp_amt = max(0, int(q.xpReward or 0))
        credit_subj = subject if (subject and subject.strip()) else (q_subj if q_subj not in ("All", "") else None)
        if xp_amt > 0:
            apply_reward_to_profile(
                db,
                user_id=user_id,
                event_type="quest_completed",
                details=f"Completed quest: {q.title}",
                xp_delta=xp_amt,
                stars_delta=0,
                subject=credit_subj,
                update_streak=False,
            )
            quest_xp_earned += xp_amt
        completed.append({"id": q.id, "questType": q.questType, "title": q.title, "xpReward": xp_amt})

    return {"completedQuests": completed, "questXpEarned": quest_xp_earned}


def get_gamification_profile(user_id: str) -> Dict[str, Any]:
    now = now_iso()

    with SessionLocal() as db:
        ensure_user_exists(db, user_id)
        prof = db.get(GamificationProfile, user_id)
        if not prof:
            today_date = datetime.now().strftime('%Y-%m-%d')
            prof = GamificationProfile(
                userId=user_id,
                score=140,
                stars=8,
                currentStreak=3,
                longestStreak=4,
                lastStudyDate=today_date,
                level=2,
                levelTitle='Focus Explorer 🌿',
                subjectXp={},
                updatedAt=now
            )
            db.add(prof)
            db.commit()

        profile = prof.to_dict()

        # Calculate Level and Progress
        lvl, title, base_xp, target_xp = calculate_level(profile['score'])
        profile['level'] = lvl
        profile['levelTitle'] = title
        profile['levelBaseXp'] = base_xp
        profile['levelTargetXp'] = target_xp
        profile['levelProgressPercent'] = min(100, max(0, int(((profile['score'] - base_xp) / max(1, target_xp - base_xp)) * 100)))

        # Study Hours Status
        is_active, reason, schedule = is_currently_study_hours(user_id)
        profile['studyHoursActive'] = is_active
        profile['studyHoursStatus'] = reason
        profile['studySchedule'] = schedule

        # Recent Study Events
        recent = db.query(StudyEvent).filter_by(userId=user_id).order_by(StudyEvent.createdAt.desc()).limit(10).all()
        profile['recentEvents'] = [e.to_dict() for e in recent]

        # Subject-by-Subject Mastery & Per-Subject XP Breakdown
        from backend.models_orm import Chapter, StudySubject
        from backend.learning_journey import DEFAULT_SUBJECT_CHAPTERS, init_learning_journey_for_user

        init_learning_journey_for_user(user_id)

        SUBJECT_COLORS = {
            "Mathematics": "emerald",
            "Science & Physics": "blue",
            "History & Social Studies": "amber",
            "English Literature": "purple",
            "Biology & Life Sciences": "teal",
            "Computer Science": "indigo",
        }

        configured_subjects = (
            db.query(StudySubject)
            .filter_by(userId=user_id)
            .order_by(StudySubject.subjectNumber.asc())
            .all()
        )
        subject_entries: List[Tuple[str, str]] = (
            [(s.name, s.color or SUBJECT_COLORS.get(s.name, "emerald")) for s in configured_subjects if s.name]
            if configured_subjects
            else [(name, SUBJECT_COLORS.get(name, "emerald")) for name in DEFAULT_SUBJECT_CHAPTERS.keys()]
        )

        # Include any extra subjects that already have Chapter rows
        seen_lower = {name.strip().lower() for name, _ in subject_entries}
        extra_subjects = db.query(Chapter.subject).filter_by(userId=user_id).distinct().all()
        for (extra_name,) in extra_subjects:
            if extra_name and extra_name.strip().lower() not in seen_lower:
                subject_entries.append((extra_name, SUBJECT_COLORS.get(extra_name, "emerald")))
                seen_lower.add(extra_name.strip().lower())

        xp_map = profile.get('subjectXp') or {}
        subject_breakdown = []
        for subj_name, subj_color in subject_entries:
            chaps = (
                db.query(Chapter)
                .filter(Chapter.userId == user_id, func.lower(Chapter.subject) == subj_name.strip().lower())
                .order_by(Chapter.chapterOrder.asc())
                .all()
            )
            total = len(chaps) or 5
            mastered_count = sum(1 for c in chaps if c.isMastered)
            active_c = next((c for c in chaps if c.isUnlocked and not c.isMastered), None)
            if not active_c and chaps:
                active_c = chaps[-1]

            accuracies = [c.demonstratedAccuracy for c in chaps if c.isUnlocked or c.isMastered]
            avg_acc = round(sum(accuracies) / max(1, len(accuracies)) * 100) if accuracies else 0

            subj_xp = get_subject_xp(xp_map, subj_name)
            s_lvl, s_title, s_base, s_target = calculate_level(subj_xp)
            s_progress = min(100, max(0, int(((subj_xp - s_base) / max(1, s_target - s_base)) * 100)))

            subject_breakdown.append({
                "subject": subj_name,
                "color": subj_color,
                "totalChapters": total,
                "masteredChapters": mastered_count,
                "progressPercent": min(100, round((mastered_count / total) * 100)),
                "activeChapterName": active_c.chapterName if active_c else "Chapter 1",
                "activeChapterOrder": active_c.chapterOrder if active_c else 1,
                "averageAccuracy": avg_acc,
                "subjectXp": subj_xp,
                "subjectLevel": s_lvl,
                "subjectLevelTitle": s_title,
                "subjectBaseXp": s_base,
                "subjectTargetXp": s_target,
                "subjectProgressPercent": s_progress,
            })

        profile['subjectBreakdown'] = subject_breakdown

        return profile

def record_study_activity(
    user_id: str,
    event_type: str,
    details: str,
    minutes_spent: int = 15,
    subject: Optional[str] = None,
) -> Dict[str, Any]:
    """Awards stars, per-subject XP, and maintains daily streak based on study hours."""
    is_active, reason, schedule = is_currently_study_hours(user_id)

    multiplier = schedule.get('bonusStarMultiplier', 2) if is_active else 1
    base_stars = 2 if event_type in ['diary_reflection', 'study_focus_block'] else 1
    stars_earned = base_stars * multiplier
    score_earned = (50 if is_active else 20) + (10 if event_type == 'study_focus_block' else 0)

    with SessionLocal() as db:
        reward = apply_reward_to_profile(
            db,
            user_id=user_id,
            event_type=event_type,
            details=details,
            xp_delta=score_earned,
            stars_delta=stars_earned,
            subject=subject,
            update_streak=True,
            during_study_hours=is_active,
        )
        db.commit()

    bonus_str = f" ({multiplier}x Study Hours Bonus!)" if (is_active and multiplier > 1) else "!"
    streak_str = f" Study Streak: {reward['currentStreak']} days 🔥" if reward['streakIncremented'] else ""
    subj_str = f" in {reward['subject']}" if reward.get('subject') else ""
    message = f"You earned {stars_earned} Stars{bonus_str} and +{score_earned} XP{subj_str}!{streak_str}"

    return {
        "success": True,
        "message": message,
        "starsEarned": stars_earned,
        "scoreEarned": score_earned,
        "subject": reward.get("subject"),
        "subjectXp": reward.get("subjectXp", 0),
        "subjectLevel": reward.get("subjectLevel", 1),
        "subjectLevelTitle": reward.get("subjectLevelTitle", "Sprout Scholar 🌱"),
        "bonusMultiplier": multiplier if is_active else 1,
        "duringStudyHours": is_active,
        "studyHoursStatus": reason,
        "currentStreak": reward["currentStreak"],
        "longestStreak": reward["longestStreak"],
        "streakIncremented": reward["streakIncremented"],
        "level": reward["level"],
        "levelTitle": reward["levelTitle"],
        "leveledUp": reward["leveledUp"],
        "totalScore": reward["totalScore"],
        "totalStars": reward["totalStars"],
    }
