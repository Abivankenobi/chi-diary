import pytest
from fastapi.testclient import TestClient
from backend.database import init_db
from backend.main import app

@pytest.fixture(autouse=True)
def setup_db():
    init_db()

client = TestClient(app)

def test_list_seeded_subjects():
    resp = client.get("/api/subjects", headers={"x-user-id": "teen-1", "x-user-role": "teen"})
    assert resp.status_code == 200
    data = resp.json()
    assert "subjects" in data
    assert len(data["subjects"]) >= 6
    # Check subjects 1 to 6
    numbers = [s["subjectNumber"] for s in data["subjects"]]
    for n in range(1, 7):
        assert n in numbers

def test_parent_configure_subjects():
    # Parent updates subjects
    update_resp = client.post(
        "/api/subjects?userId=teen-1",
        headers={"x-user-id": "parent-1", "x-user-role": "parent"},
        json={
            "subjects": [
                {"id": "subj-1", "subjectNumber": 1, "name": "AP Calculus BC", "targetGoal": "Derivatives & Integrals", "color": "blue"},
                {"id": "subj-2", "subjectNumber": 2, "name": "AP Chemistry", "targetGoal": "Thermodynamics & Kinetics", "color": "emerald"},
                {"id": "subj-3", "subjectNumber": 3, "name": "AP World History", "targetGoal": "Modern Revolutions", "color": "amber"},
                {"id": "subj-4", "subjectNumber": 4, "name": "English Composition", "targetGoal": "Argumentative Essays", "color": "purple"},
                {"id": "subj-5", "subjectNumber": 5, "name": "AP Biology", "targetGoal": "Genetics & DNA", "color": "rose"},
                {"id": "subj-6", "subjectNumber": 6, "name": "Computer Science Principles", "targetGoal": "Data Structures in Python", "color": "cyan"}
            ]
        }
    )
    assert update_resp.status_code == 200
    subjs = update_resp.json()["subjects"]
    assert len(subjs) == 6
    assert subjs[0]["name"] == "AP Calculus BC"

    # Teen trying to edit subjects should be forbidden (403)
    teen_forbidden = client.post(
        "/api/subjects",
        headers={"x-user-id": "teen-1", "x-user-role": "teen"},
        json={"subjects": []}
    )
    assert teen_forbidden.status_code == 403

    # Restore canonical 6 subjects for teen-1 so other tests and live UI stay clean
    from backend.database import DEFAULT_SUBJECTS
    restore_subjs = [
        {"id": f"sub-teen-1-{num}", "subjectNumber": num, "name": name, "targetGoal": goal, "color": color}
        for num, name, goal, color in DEFAULT_SUBJECTS
    ]
    client.post(
        "/api/subjects?userId=teen-1",
        headers={"x-user-id": "parent-1", "x-user-role": "parent"},
        json={"subjects": restore_subjs}
    )

def test_running_notebook_end_to_end():
    # 1. Add a study session with main pointers to the running notebook
    post_resp = client.post(
        "/api/notebook",
        headers={"x-user-id": "teen-1", "x-user-role": "teen"},
        json={
            "subjectId": "subj-1",
            "subjectNumber": 1,
            "subjectName": "Mathematics",
            "sessionTitle": "Derivatives of Exponential Functions",
            "keyPointers": [
                "d/dx [e^x] = e^x",
                "d/dx [a^x] = a^x * ln(a)",
                "Chain rule application: d/dx [e^(g(x))] = e^(g(x)) * g'(x)"
            ],
            "sessionNotes": "Completed 6 problem sets on chain rule with natural exponential bases. Need to review log rules.",
            "durationMinutes": 30
        }
    )
    assert post_resp.status_code == 200
    entry_data = post_resp.json()
    assert entry_data["success"] is True
    entry = entry_data["entry"]
    assert entry["sessionTitle"] == "Derivatives of Exponential Functions"
    assert len(entry["keyPointers"]) == 3
    assert entry_data["reward"]["starsEarned"] > 0
    assert entry_data["reward"]["currentStreak"] >= 1

    # 2. Retrieve all running notebook entries from the database
    list_resp = client.get("/api/notebook", headers={"x-user-id": "teen-1", "x-user-role": "teen"})
    assert list_resp.status_code == 200
    entries = list_resp.json()["entries"]
    assert len(entries) >= 1
    # Verify latest entry is our math session
    latest = entries[0]
    assert latest["sessionTitle"] == "Derivatives of Exponential Functions"
    assert isinstance(latest["keyPointers"], list)

    # 3. Next session revision: Access previous session pointers for Mathematics
    rev_resp = client.get(
        "/api/notebook/revision?subjectNumber=1",
        headers={"x-user-id": "teen-1", "x-user-role": "teen"}
    )
    assert rev_resp.status_code == 200
    rev_data = rev_resp.json()
    assert rev_data["success"] is True
    assert rev_data["revision"] is not None
    assert rev_data["revision"]["subjectNumber"] == 1
    assert "d/dx [e^x] = e^x" in rev_data["revision"]["keyPointers"][0]

def test_extract_pointers():
    resp = client.post(
        "/api/notebook/extract-pointers",
        headers={"x-user-id": "teen-1", "x-user-role": "teen"},
        json={
            "subjectName": "Physics",
            "notes": "Work is defined as Force times distance times cos theta.\nPower is the rate of doing work P = W/t.\nKinetic energy is 1/2 mv squared."
        }
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "pointers" in data
    assert len(data["pointers"]) > 0
