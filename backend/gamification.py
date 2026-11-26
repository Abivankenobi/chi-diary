import json
import uuid
from datetime import datetime, timedelta
from typing import Dict, Any, Optional, List, Tuple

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

        # Subject-by-Subject Mastery Breakdown
        from backend.models_orm import Chapter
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

        subject_breakdown = []
        for subj_name in DEFAULT_SUBJECT_CHAPTERS.keys():
            chaps = (
                db.query(Chapter)
                .filter_by(userId=user_id, subject=subj_name)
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

            subject_breakdown.append({
                "subject": subj_name,
                "color": SUBJECT_COLORS.get(subj_name, "emerald"),
                "totalChapters": total,
                "masteredChapters": mastered_count,
                "progressPercent": min(100, round((mastered_count / total) * 100)),
                "activeChapterName": active_c.chapterName if active_c else "Chapter 1",
                "activeChapterOrder": active_c.chapterOrder if active_c else 1,
                "averageAccuracy": avg_acc,
            })

        profile['subjectBreakdown'] = subject_breakdown

        return profile

def record_study_activity(
    user_id: str,
    event_type: str,
    details: str,
    minutes_spent: int = 15
) -> Dict[str, Any]:
    """Awards stars, score, and maintains daily streak based on whether activity occurred during study hours."""
    now = now_iso()
    today_date = datetime.now().strftime('%Y-%m-%d')
    is_active, reason, schedule = is_currently_study_hours(user_id)

    multiplier = schedule.get('bonusStarMultiplier', 2) if is_active else 1
    base_stars = 2 if event_type in ['diary_reflection', 'study_focus_block'] else 1
    stars_earned = base_stars * multiplier
    score_earned = (50 if is_active else 20) + (10 if event_type == 'study_focus_block' else 0)

    with SessionLocal() as db:
        ensure_user_exists(db, user_id)
        prof = db.get(GamificationProfile, user_id)
        if not prof:
            prof = GamificationProfile(
                userId=user_id,
                score=100,
                stars=5,
                currentStreak=1,
                longestStreak=1,
                lastStudyDate=None,
                level=1,
                levelTitle='Focus Explorer',
                updatedAt=now
            )
            db.add(prof)
            db.flush()

        last_date = prof.lastStudyDate
        current_streak = prof.currentStreak
        longest_streak = prof.longestStreak
        streak_incremented = False

        if not last_date:
            current_streak = 1
            streak_incremented = True
        elif last_date != today_date:
            try:
                last_dt = datetime.strptime(last_date, '%Y-%m-%d')
                current_dt = datetime.strptime(today_date, '%Y-%m-%d')
                diff_days = (current_dt - last_dt).days
                if diff_days == 1:
                    current_streak += 1
                    streak_incremented = True
                elif diff_days > 1:
                    current_streak = 1
                    streak_incremented = True
            except Exception:
                current_streak = 1
                streak_incremented = True

        longest_streak = max(longest_streak, current_streak)

        new_score = prof.score + score_earned
        new_stars = prof.stars + stars_earned
        lvl, title, _, _ = calculate_level(new_score)

        prof.score = new_score
        prof.stars = new_stars
        prof.currentStreak = current_streak
        prof.longestStreak = longest_streak
        prof.lastStudyDate = today_date
        prof.level = lvl
        prof.levelTitle = title
        prof.updatedAt = now

        # Record event
        event = StudyEvent(
            id=f"evt-{uuid.uuid4()}",
            userId=user_id,
            eventType=event_type,
            duringStudyHours=1 if is_active else 0,
            starsEarned=stars_earned,
            scoreEarned=score_earned,
            streakIncremented=1 if streak_incremented else 0,
            details=details,
            createdAt=now
        )
        db.add(event)
        db.commit()

    bonus_str = f" ({multiplier}x Study Hours Bonus!)" if (is_active and multiplier > 1) else "!"
    streak_str = f" Study Streak: {current_streak} days 🔥" if streak_incremented else ""
    message = f"You earned {stars_earned} Stars{bonus_str} and +{score_earned} XP!{streak_str}"

    return {
        "success": True,
        "message": message,
        "starsEarned": stars_earned,
        "scoreEarned": score_earned,
        "bonusMultiplier": multiplier if is_active else 1,
        "duringStudyHours": is_active,
        "studyHoursStatus": reason,
        "currentStreak": current_streak,
        "streakIncremented": streak_incremented,
        "level": lvl,
        "levelTitle": title,
        "totalScore": new_score,
        "totalStars": new_stars
    }
