import json
import uuid
from datetime import datetime, timedelta
from typing import Dict, Any, Optional, List, Tuple
from backend.database import get_db_connection
from backend.utils import now_iso

LEVEL_THRESHOLDS = [
    (0, 99, 1, 'Sprout Scholar 🌱'),
    (100, 249, 2, 'Focus Explorer 🌿'),
    (250, 499, 3, 'Quest Scholar 🌟'),
    (500, 999999, 4, 'Master Learner 🏆')
]

def calculate_level(score: int) -> Tuple[int, str, int, int]:
    """Returns (level, title, current_level_base, next_level_target)"""
    for low, high, lvl, title in LEVEL_THRESHOLDS:
        if low <= score <= high:
            return lvl, title, low, high + 1
    return 4, 'Master Learner 🏆', 500, 1000

def ensure_user_exists(conn, user_id: str):
    now = now_iso()
    conn.execute(
        "INSERT OR IGNORE INTO users (id, role, displayName, createdAt, updatedAt) VALUES (?, 'teen', 'Student', ?, ?)",
        (user_id, now, now)
    )

def get_study_schedule(user_id: str) -> Dict[str, Any]:
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM study_schedules WHERE userId = ?", (user_id,))
    row = cur.fetchone()
    conn.close()

    if not row:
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

    res = dict(row)
    res['enabled'] = bool(res['enabled'])
    res['activeNowOverride'] = bool(res['activeNowOverride'])
    res['activeDays'] = json.loads(res['activeDays']) if isinstance(res['activeDays'], str) else res['activeDays']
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
    conn = get_db_connection()
    now = now_iso()

    sched = get_study_schedule(user_id)
    enabled = int(updates.get('enabled', sched['enabled']))
    startHour = int(updates.get('startHour', sched['startHour']))
    startMinute = int(updates.get('startMinute', sched['startMinute']))
    endHour = int(updates.get('endHour', sched['endHour']))
    endMinute = int(updates.get('endMinute', sched['endMinute']))
    activeDays = json.dumps(updates.get('activeDays', sched['activeDays']))
    studyGoalMinutes = int(updates.get('studyGoalMinutes', sched['studyGoalMinutes']))
    bonusStarMultiplier = int(updates.get('bonusStarMultiplier', sched['bonusStarMultiplier']))
    activeNowOverride = int(bool(updates.get('activeNowOverride', sched['activeNowOverride'])))
    parentNote = str(updates.get('parentNote', sched['parentNote']))

    with conn:
        ensure_user_exists(conn, user_id)
        conn.execute(
            """INSERT OR REPLACE INTO study_schedules (
                id, userId, enabled, startHour, startMinute, endHour, endMinute,
                activeDays, studyGoalMinutes, bonusStarMultiplier, activeNowOverride, parentNote, updatedAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                sched.get('id', f"sched-{uuid.uuid4()}"),
                user_id,
                enabled,
                startHour,
                startMinute,
                endHour,
                endMinute,
                activeDays,
                studyGoalMinutes,
                bonusStarMultiplier,
                activeNowOverride,
                parentNote,
                now
            )
        )
    conn.close()
    return get_study_schedule(user_id)

def get_gamification_profile(user_id: str) -> Dict[str, Any]:
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM gamification_profiles WHERE userId = ?", (user_id,))
    row = cur.fetchone()

    now = now_iso()
    if not row:
        today_date = datetime.now().strftime('%Y-%m-%d')
        with conn:
            ensure_user_exists(conn, user_id)
            conn.execute(
                "INSERT INTO gamification_profiles (userId, score, stars, currentStreak, longestStreak, lastStudyDate, level, levelTitle, updatedAt) VALUES (?, 140, 8, 3, 4, ?, 2, 'Focus Explorer 🌿', ?)",
                (user_id, today_date, now)
            )
        cur.execute("SELECT * FROM gamification_profiles WHERE userId = ?", (user_id,))
        row = cur.fetchone()

    profile = dict(row)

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
    cur.execute(
        "SELECT * FROM study_events WHERE userId = ? ORDER BY createdAt DESC LIMIT 10",
        (user_id,)
    )
    profile['recentEvents'] = [dict(r) for r in cur.fetchall()]

    conn.close()
    return profile

def record_study_activity(
    user_id: str,
    event_type: str,
    details: str,
    minutes_spent: int = 15
) -> Dict[str, Any]:
    """Awards stars, score, and maintains daily streak based on whether activity occurred during study hours."""
    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("SELECT * FROM gamification_profiles WHERE userId = ?", (user_id,))
    row = cur.fetchone()
    if not row:
        get_gamification_profile(user_id)
        cur.execute("SELECT * FROM gamification_profiles WHERE userId = ?", (user_id,))
        row = cur.fetchone()

    profile = dict(row)
    is_active, reason, schedule = is_currently_study_hours(user_id)

    # Reward calculation
    multiplier = schedule.get('bonusStarMultiplier', 2) if is_active else 1
    base_stars = 2 if event_type in ['diary_reflection', 'study_focus_block'] else 1
    stars_earned = base_stars * multiplier
    score_earned = (50 if is_active else 20) + (10 if event_type == 'study_focus_block' else 0)

    # Streak calculation
    today_date = datetime.now().strftime('%Y-%m-%d')
    last_date = profile.get('lastStudyDate')

    current_streak = profile['currentStreak']
    longest_streak = profile['longestStreak']
    streak_incremented = False

    if not last_date:
        current_streak = 1
        streak_incremented = True
    elif last_date == today_date:
        # Already studied today; maintain streak
        streak_incremented = False
    else:
        yesterday_date = (datetime.now() - timedelta(days=1)).strftime('%Y-%m-%d')
        if last_date == yesterday_date:
            current_streak += 1
            streak_incremented = True
        else:
            # Missed a day; reset to 1
            current_streak = 1
            streak_incremented = True

    if current_streak > longest_streak:
        longest_streak = current_streak

    new_score = profile['score'] + score_earned
    new_stars = profile['stars'] + stars_earned
    new_level, new_title, _, _ = calculate_level(new_score)
    leveled_up = new_level > profile['level']

    now = now_iso()
    with conn:
        conn.execute(
            """UPDATE gamification_profiles
            SET score = ?, stars = ?, currentStreak = ?, longestStreak = ?, lastStudyDate = ?, level = ?, levelTitle = ?, updatedAt = ?
            WHERE userId = ?""",
            (new_score, new_stars, current_streak, longest_streak, today_date, new_level, new_title, now, user_id)
        )

        event_id = f"event-{uuid.uuid4()}"
        conn.execute(
            """INSERT INTO study_events (
                id, userId, eventType, duringStudyHours, starsEarned, scoreEarned, streakIncremented, details, createdAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                event_id,
                user_id,
                event_type,
                1 if is_active else 0,
                stars_earned,
                score_earned,
                1 if streak_incremented else 0,
                details,
                now
            )
        )
    conn.close()

    reward_message = (
        f"⭐ You earned {stars_earned} Stars ({multiplier}x Study Hours Bonus!) and +{score_earned} XP! Study Streak: {current_streak} days 🔥"
        if is_active
        else f"⭐ You earned {stars_earned} Star and +{score_earned} XP! Tip: Study during mandated study hours for 2x Stars!"
    )

    return {
        'success': True,
        'duringStudyHours': is_active,
        'starsEarned': stars_earned,
        'scoreEarned': score_earned,
        'currentStreak': current_streak,
        'longestStreak': longest_streak,
        'totalStars': new_stars,
        'totalScore': new_score,
        'level': new_level,
        'levelTitle': new_title,
        'leveledUp': leveled_up,
        'message': reward_message
    }
