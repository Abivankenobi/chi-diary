import pytest
from fastapi.testclient import TestClient
from backend.database import init_db, get_db_connection
from backend.main import app
from backend.gamification import (
    calculate_level,
    get_gamification_profile,
    get_study_schedule,
    update_study_schedule,
    record_study_activity,
    is_currently_study_hours
)

@pytest.fixture(autouse=True)
def setup_db():
    init_db()

client = TestClient(app)

def test_calculate_level():
    lvl, title, base, target = calculate_level(50)
    assert lvl == 1
    assert "Sprout Scholar" in title
    assert base == 0
    assert target == 100

    lvl2, title2, base2, target2 = calculate_level(150)
    assert lvl2 == 2
    assert "Focus Explorer" in title2

    lvl4, title4, _, _ = calculate_level(600)
    assert lvl4 == 4
    assert "Master Learner" in title4

def test_get_gamification_profile():
    test_user = "test-teen-user"
    profile = get_gamification_profile(test_user)
    assert profile['userId'] == test_user
    assert 'stars' in profile
    assert 'currentStreak' in profile
    assert 'level' in profile
    assert 'studyHoursActive' in profile
    assert isinstance(profile['recentEvents'], list)

def test_study_schedule_override():
    test_user = "test-sched-user"
    # Ensure activeNowOverride is True
    update_study_schedule(test_user, {
        'enabled': True,
        'bonusStarMultiplier': 3,
        'activeNowOverride': True,
        'parentNote': 'Test note: active now'
    })

    is_active, reason, sched = is_currently_study_hours(test_user)
    assert is_active is True
    assert sched['bonusStarMultiplier'] == 3
    assert sched['parentNote'] == 'Test note: active now'

    # Turn off activeNowOverride and disable
    update_study_schedule(test_user, {
        'enabled': False,
        'activeNowOverride': False
    })
    is_active2, reason2, _ = is_currently_study_hours(test_user)
    assert is_active2 is False
    assert "disabled" in reason2

def test_record_study_activity_in_study_hours():
    test_user = "test-reward-user"
    # Force study hours active with 2x multiplier
    update_study_schedule(test_user, {
        'enabled': True,
        'bonusStarMultiplier': 2,
        'activeNowOverride': True
    })

    reward = record_study_activity(
        user_id=test_user,
        event_type="study_focus_block",
        details="Math study block",
        minutes_spent=25
    )

    assert reward['success'] is True
    assert reward['duringStudyHours'] is True
    # Base stars for study_focus_block is 2, multiplied by 2 -> 4 stars
    assert reward['starsEarned'] == 4
    assert reward['scoreEarned'] >= 50
    assert reward['currentStreak'] >= 1
    assert "2x Study Hours Bonus" in reward['message']

def test_gamification_api_endpoints():
    # Teen profile
    resp = client.get("/api/gamification/profile", headers={"x-user-id": "teen-1", "x-user-role": "teen"})
    assert resp.status_code == 200
    data = resp.json()
    assert "profile" in data
    assert data["profile"]["userId"] == "teen-1"

    # Parent reading teen profile
    resp_parent = client.get("/api/gamification/profile?userId=teen-1", headers={"x-user-id": "parent-1", "x-user-role": "parent"})
    assert resp_parent.status_code == 200
    assert resp_parent.json()["profile"]["userId"] == "teen-1"

    # Parent updating study schedule
    update_resp = client.post(
        "/api/gamification/study-schedule?userId=teen-1",
        headers={"x-user-id": "parent-1", "x-user-role": "parent"},
        json={
            "enabled": True,
            "startHour": 17,
            "startMinute": 0,
            "endHour": 20,
            "endMinute": 0,
            "activeNowOverride": True,
            "bonusStarMultiplier": 2,
            "parentNote": "Study hard for tomorrow's science quiz!"
        }
    )
    assert update_resp.status_code == 200
    sched = update_resp.json()["schedule"]
    assert sched["startHour"] == 17
    assert sched["bonusStarMultiplier"] == 2
    assert sched["activeNowOverride"] is True

    # Teen trying to change schedule should be forbidden 403
    forbidden_resp = client.post(
        "/api/gamification/study-schedule",
        headers={"x-user-id": "teen-1", "x-user-role": "teen"},
        json={"enabled": False}
    )
    assert forbidden_resp.status_code == 403

    # Teen logging study session
    log_resp = client.post(
        "/api/gamification/log-study",
        headers={"x-user-id": "teen-1", "x-user-role": "teen"},
        json={
            "eventType": "study_focus_block",
            "details": "Completed History revision session",
            "minutesSpent": 30
        }
    )
    assert log_resp.status_code == 200
    log_data = log_resp.json()
    assert log_data["success"] is True
    assert log_data["reward"]["starsEarned"] > 0
