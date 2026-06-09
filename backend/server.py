from fastapi import FastAPI, APIRouter, HTTPException, Query
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
from pathlib import Path
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, date as date_t
from pydantic import BaseModel, Field, ConfigDict

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI(title="GATE ME 2027 Tracker")
api = APIRouter(prefix="/api")


# ---------- Helpers ----------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def gen_id() -> str:
    return str(uuid.uuid4())


def clean(doc: Optional[dict]) -> Optional[dict]:
    if not doc:
        return None
    doc.pop("_id", None)
    return doc


# ---------- Models ----------
PHASES = ["foundation", "pyq", "revision", "mock"]


class Subject(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=gen_id)
    name: str
    weightage: float = 0
    priority: str = "Medium"  # High, Medium, Low
    planned_hours: float = 0
    planned_classes: int = 0
    hours_completed: float = 0
    classes_completed: int = 0
    start_date: Optional[str] = None
    target_date: Optional[str] = None
    notes: str = ""
    phase: str = "foundation"
    foundation_complete: bool = False
    created_at: str = Field(default_factory=now_iso)


class SubjectUpdate(BaseModel):
    name: Optional[str] = None
    weightage: Optional[float] = None
    priority: Optional[str] = None
    planned_hours: Optional[float] = None
    planned_classes: Optional[int] = None
    hours_completed: Optional[float] = None
    classes_completed: Optional[int] = None
    start_date: Optional[str] = None
    target_date: Optional[str] = None
    notes: Optional[str] = None
    phase: Optional[str] = None
    foundation_complete: Optional[bool] = None


class StudyLog(BaseModel):
    id: str = Field(default_factory=gen_id)
    date: str  # YYYY-MM-DD
    subject_id: str
    hours: float = 0
    classes: int = 0
    topics: str = ""
    questions_solved: int = 0
    notes: str = ""
    created_at: str = Field(default_factory=now_iso)


class StudyLogIn(BaseModel):
    date: str
    subject_id: str
    hours: float = 0
    classes: int = 0
    topics: str = ""
    questions_solved: int = 0
    notes: str = ""


class PYQTopic(BaseModel):
    name: str
    attempted: int = 0
    correct: int = 0
    confidence: int = 5  # 1-10


class PYQRecord(BaseModel):
    id: str = Field(default_factory=gen_id)
    subject_id: str
    planned: int = 0
    solved: int = 0
    correct: int = 0
    incorrect: int = 0
    skipped: int = 0
    topics: List[PYQTopic] = []
    updated_at: str = Field(default_factory=now_iso)


class PYQRecordIn(BaseModel):
    planned: Optional[int] = None
    solved: Optional[int] = None
    correct: Optional[int] = None
    incorrect: Optional[int] = None
    skipped: Optional[int] = None
    topics: Optional[List[PYQTopic]] = None


class Revision(BaseModel):
    id: str = Field(default_factory=gen_id)
    subject_id: str
    revision_number: int  # 1..4
    date: str
    time_spent: float = 0  # hours
    coverage: float = 0  # percent
    confidence: int = 5  # 1..10
    notes: str = ""
    created_at: str = Field(default_factory=now_iso)


class RevisionIn(BaseModel):
    subject_id: str
    revision_number: int
    date: str
    time_spent: float = 0
    coverage: float = 0
    confidence: int = 5
    notes: str = ""


class MockTest(BaseModel):
    id: str = Field(default_factory=gen_id)
    name: str
    date: str
    score: float = 0
    total_marks: float = 100
    rank: Optional[int] = None
    attempted: int = 0
    unattempted: int = 0
    correct: int = 0
    incorrect: int = 0
    notes: str = ""
    created_at: str = Field(default_factory=now_iso)


class MockTestIn(BaseModel):
    name: str
    date: str
    score: float = 0
    total_marks: float = 100
    rank: Optional[int] = None
    attempted: int = 0
    unattempted: int = 0
    correct: int = 0
    incorrect: int = 0
    notes: str = ""


class Settings(BaseModel):
    id: str = "global"
    gate_date: str = "2027-02-07"
    target_score_min: float = 65
    target_score_max: float = 80
    theme: str = "dark"


# ---------- Default subjects seed ----------
DEFAULT_SUBJECTS = [
    {"name": "Engineering Mathematics", "weightage": 13, "priority": "High", "planned_hours": 100, "planned_classes": 50},
    {"name": "General Aptitude", "weightage": 10, "priority": "High", "planned_hours": 40, "planned_classes": 20},
    {"name": "Verbal Aptitude", "weightage": 5, "priority": "Medium", "planned_hours": 20, "planned_classes": 10},
    {"name": "Engineering Mechanics", "weightage": 5, "priority": "Medium", "planned_hours": 50, "planned_classes": 25},
    {"name": "Strength of Materials", "weightage": 7, "priority": "High", "planned_hours": 70, "planned_classes": 35},
    {"name": "Theory of Machines", "weightage": 7, "priority": "High", "planned_hours": 70, "planned_classes": 35},
    {"name": "Machine Design", "weightage": 5, "priority": "Medium", "planned_hours": 50, "planned_classes": 25},
    {"name": "Material Science", "weightage": 3, "priority": "Low", "planned_hours": 25, "planned_classes": 12},
    {"name": "Manufacturing Processes", "weightage": 10, "priority": "High", "planned_hours": 90, "planned_classes": 45},
    {"name": "Basic Thermodynamics", "weightage": 5, "priority": "Medium", "planned_hours": 50, "planned_classes": 25},
    {"name": "Applied Thermodynamics", "weightage": 5, "priority": "Medium", "planned_hours": 50, "planned_classes": 25},
    {"name": "Heat Transfer", "weightage": 5, "priority": "Medium", "planned_hours": 50, "planned_classes": 25},
    {"name": "Fluid Mechanics & Machinery", "weightage": 8, "priority": "High", "planned_hours": 80, "planned_classes": 40},
    {"name": "Industrial Engineering", "weightage": 7, "priority": "Medium", "planned_hours": 60, "planned_classes": 30},
]


# ---------- Routes: Settings ----------
@api.get("/settings")
async def get_settings():
    doc = await db.settings.find_one({"id": "global"}, {"_id": 0})
    if not doc:
        s = Settings().model_dump()
        await db.settings.insert_one(s)
        doc = s
    return doc


@api.put("/settings")
async def update_settings(payload: Dict[str, Any]):
    existing = await db.settings.find_one({"id": "global"}, {"_id": 0}) or Settings().model_dump()
    existing.update({k: v for k, v in payload.items() if k in {"gate_date", "target_score_min", "target_score_max", "theme"}})
    existing["id"] = "global"
    await db.settings.replace_one({"id": "global"}, existing, upsert=True)
    return existing


# ---------- Routes: Subjects ----------
@api.post("/seed")
async def seed_defaults():
    """Idempotent seed of default subjects if collection is empty."""
    count = await db.subjects.count_documents({})
    if count > 0:
        return {"seeded": False, "existing": count}
    today = datetime.now(timezone.utc).date().isoformat()
    docs = []
    for s in DEFAULT_SUBJECTS:
        subject = Subject(
            **s,
            start_date=today,
            target_date="2026-09-30",
        ).model_dump()
        docs.append(subject)
    await db.subjects.insert_many(docs)
    # ensure settings exist
    if not await db.settings.find_one({"id": "global"}):
        await db.settings.insert_one(Settings().model_dump())
    return {"seeded": True, "count": len(docs)}


@api.get("/subjects")
async def list_subjects():
    items = await db.subjects.find({}, {"_id": 0}).to_list(1000)
    return items


@api.post("/subjects")
async def create_subject(payload: Dict[str, Any]):
    subject = Subject(**payload).model_dump()
    await db.subjects.insert_one(subject)
    return clean(await db.subjects.find_one({"id": subject["id"]}))


@api.patch("/subjects/{subject_id}")
async def update_subject(subject_id: str, payload: SubjectUpdate):
    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items()}
    if not updates:
        existing = await db.subjects.find_one({"id": subject_id}, {"_id": 0})
        if not existing:
            raise HTTPException(404, "Subject not found")
        return existing
    res = await db.subjects.update_one({"id": subject_id}, {"$set": updates})
    if res.matched_count == 0:
        raise HTTPException(404, "Subject not found")
    return await db.subjects.find_one({"id": subject_id}, {"_id": 0})


@api.delete("/subjects/{subject_id}")
async def delete_subject(subject_id: str):
    await db.subjects.delete_one({"id": subject_id})
    await db.study_logs.delete_many({"subject_id": subject_id})
    await db.pyq_records.delete_many({"subject_id": subject_id})
    await db.revisions.delete_many({"subject_id": subject_id})
    return {"deleted": True}


# ---------- Routes: Study Logs ----------
@api.get("/study-logs")
async def list_logs(
    subject_id: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    limit: int = 1000,
):
    q: Dict[str, Any] = {}
    if subject_id:
        q["subject_id"] = subject_id
    if date_from or date_to:
        q["date"] = {}
        if date_from:
            q["date"]["$gte"] = date_from
        if date_to:
            q["date"]["$lte"] = date_to
    items = await db.study_logs.find(q, {"_id": 0}).sort("date", -1).to_list(limit)
    return items


@api.post("/study-logs")
async def create_log(payload: StudyLogIn):
    log = StudyLog(**payload.model_dump()).model_dump()
    await db.study_logs.insert_one(log)
    # Increment subject totals
    await db.subjects.update_one(
        {"id": payload.subject_id},
        {"$inc": {"hours_completed": payload.hours, "classes_completed": payload.classes}},
    )
    return clean(await db.study_logs.find_one({"id": log["id"]}))


@api.delete("/study-logs/{log_id}")
async def delete_log(log_id: str):
    doc = await db.study_logs.find_one({"id": log_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Log not found")
    await db.study_logs.delete_one({"id": log_id})
    # Decrement subject totals
    await db.subjects.update_one(
        {"id": doc["subject_id"]},
        {"$inc": {"hours_completed": -float(doc.get("hours", 0)), "classes_completed": -int(doc.get("classes", 0))}},
    )
    return {"deleted": True}


# ---------- Routes: PYQ ----------
@api.get("/pyqs")
async def list_pyqs():
    items = await db.pyq_records.find({}, {"_id": 0}).to_list(1000)
    return items


@api.get("/pyqs/{subject_id}")
async def get_pyq(subject_id: str):
    doc = await db.pyq_records.find_one({"subject_id": subject_id}, {"_id": 0})
    if not doc:
        # return empty default
        return PYQRecord(subject_id=subject_id).model_dump()
    return doc


@api.put("/pyqs/{subject_id}")
async def upsert_pyq(subject_id: str, payload: PYQRecordIn):
    existing = await db.pyq_records.find_one({"subject_id": subject_id}, {"_id": 0})
    base = existing or PYQRecord(subject_id=subject_id).model_dump()
    updates = payload.model_dump(exclude_unset=True)
    if "topics" in updates and updates["topics"] is not None:
        updates["topics"] = [t if isinstance(t, dict) else t.model_dump() for t in updates["topics"]]
    base.update(updates)
    base["subject_id"] = subject_id
    base["updated_at"] = now_iso()
    await db.pyq_records.replace_one({"subject_id": subject_id}, base, upsert=True)
    return await db.pyq_records.find_one({"subject_id": subject_id}, {"_id": 0})


# ---------- Routes: Revisions ----------
@api.get("/revisions")
async def list_revisions(subject_id: Optional[str] = None):
    q = {"subject_id": subject_id} if subject_id else {}
    items = await db.revisions.find(q, {"_id": 0}).sort("date", -1).to_list(1000)
    return items


@api.post("/revisions")
async def create_revision(payload: RevisionIn):
    rev = Revision(**payload.model_dump()).model_dump()
    await db.revisions.insert_one(rev)
    return clean(await db.revisions.find_one({"id": rev["id"]}))


@api.delete("/revisions/{rev_id}")
async def delete_revision(rev_id: str):
    await db.revisions.delete_one({"id": rev_id})
    return {"deleted": True}


# ---------- Routes: Mock Tests ----------
@api.get("/mock-tests")
async def list_mocks():
    items = await db.mock_tests.find({}, {"_id": 0}).sort("date", 1).to_list(1000)
    return items


@api.post("/mock-tests")
async def create_mock(payload: MockTestIn):
    m = MockTest(**payload.model_dump()).model_dump()
    await db.mock_tests.insert_one(m)
    return clean(await db.mock_tests.find_one({"id": m["id"]}))


@api.delete("/mock-tests/{mock_id}")
async def delete_mock(mock_id: str):
    await db.mock_tests.delete_one({"id": mock_id})
    return {"deleted": True}


# ---------- Backup / Restore ----------
@api.get("/backup")
async def backup_all():
    return {
        "exported_at": now_iso(),
        "subjects": await db.subjects.find({}, {"_id": 0}).to_list(10000),
        "study_logs": await db.study_logs.find({}, {"_id": 0}).to_list(100000),
        "pyq_records": await db.pyq_records.find({}, {"_id": 0}).to_list(10000),
        "revisions": await db.revisions.find({}, {"_id": 0}).to_list(100000),
        "mock_tests": await db.mock_tests.find({}, {"_id": 0}).to_list(10000),
        "settings": await db.settings.find_one({"id": "global"}, {"_id": 0}),
    }


@api.post("/restore")
async def restore_all(payload: Dict[str, Any]):
    if not isinstance(payload, dict):
        raise HTTPException(400, "Invalid payload")
    for coll in ["subjects", "study_logs", "pyq_records", "revisions", "mock_tests"]:
        if coll in payload and isinstance(payload[coll], list):
            await db[coll].delete_many({})
            if payload[coll]:
                await db[coll].insert_many(payload[coll])
    if "settings" in payload and isinstance(payload["settings"], dict):
        s = payload["settings"]
        s["id"] = "global"
        await db.settings.replace_one({"id": "global"}, s, upsert=True)
    return {"restored": True}


@api.delete("/reset")
async def reset_all():
    for coll in ["subjects", "study_logs", "pyq_records", "revisions", "mock_tests", "settings"]:
        await db[coll].delete_many({})
    return {"reset": True}


# ---------- Dashboard ----------
@api.get("/dashboard")
async def dashboard():
    subjects = await db.subjects.find({}, {"_id": 0}).to_list(1000)
    logs = await db.study_logs.find({}, {"_id": 0}).to_list(100000)
    mocks = await db.mock_tests.find({}, {"_id": 0}).sort("date", 1).to_list(10000)
    settings = await db.settings.find_one({"id": "global"}, {"_id": 0}) or Settings().model_dump()

    today = datetime.now(timezone.utc).date()
    gate_date = datetime.fromisoformat(settings["gate_date"]).date()
    days_to_gate = (gate_date - today).days

    # Per-subject completion
    total_planned = sum(s.get("planned_hours", 0) for s in subjects)
    total_done = sum(s.get("hours_completed", 0) for s in subjects)
    overall_pct = (total_done / total_planned * 100) if total_planned > 0 else 0

    on_track = 0
    behind = 0
    weighted_completion = 0
    total_weightage = sum(s.get("weightage", 0) for s in subjects) or 1
    for s in subjects:
        ph = s.get("planned_hours", 0) or 0
        hc = s.get("hours_completed", 0) or 0
        pct = (hc / ph * 100) if ph > 0 else 0
        weighted_completion += pct * (s.get("weightage", 0) / total_weightage)

        # On-track calc
        target = s.get("target_date")
        start = s.get("start_date")
        if ph > 0 and target and start:
            try:
                td = datetime.fromisoformat(target).date()
                sd = datetime.fromisoformat(start).date()
                total_days = max((td - sd).days, 1)
                elapsed = max((today - sd).days, 0)
                expected_pct = min(elapsed / total_days * 100, 100)
                if pct >= expected_pct - 5:
                    on_track += 1
                else:
                    behind += 1
            except Exception:
                on_track += 1
        else:
            on_track += 1

    # Today / week / month hours
    today_iso = today.isoformat()
    today_hours = sum(l.get("hours", 0) for l in logs if l.get("date") == today_iso)
    week_hours = 0
    month_hours = 0
    for l in logs:
        try:
            d = datetime.fromisoformat(l["date"]).date()
            if (today - d).days <= 6 and d <= today:
                week_hours += l.get("hours", 0)
            if d.year == today.year and d.month == today.month:
                month_hours += l.get("hours", 0)
        except Exception:
            pass

    total_hours = sum(l.get("hours", 0) for l in logs)
    total_classes = sum(l.get("classes", 0) for l in logs)

    # Streak: consecutive days with at least one log ending today (or yesterday)
    log_dates = set()
    for l in logs:
        if l.get("hours", 0) > 0:
            log_dates.add(l["date"])

    current_streak = 0
    d = today
    while d.isoformat() in log_dates:
        current_streak += 1
        d = date_t.fromordinal(d.toordinal() - 1)

    # Longest streak
    sorted_dates = sorted(log_dates)
    longest = 0
    if sorted_dates:
        run = 1
        for i in range(1, len(sorted_dates)):
            prev = datetime.fromisoformat(sorted_dates[i - 1]).date()
            cur = datetime.fromisoformat(sorted_dates[i]).date()
            if (cur - prev).days == 1:
                run += 1
            else:
                longest = max(longest, run)
                run = 1
        longest = max(longest, run)

    # Mocks
    avg_score = sum(m.get("score", 0) for m in mocks) / len(mocks) if mocks else 0
    best_score = max((m.get("score", 0) for m in mocks), default=0)
    worst_score = min((m.get("score", 0) for m in mocks), default=0) if mocks else 0
    last5 = mocks[-5:] if mocks else []
    avg_last5 = sum(m.get("score", 0) for m in last5) / len(last5) if last5 else 0

    # Predicted GATE score: weighted blend of weighted completion and mock average
    predicted = round(0.4 * (weighted_completion * 0.85) + 0.6 * avg_score, 1) if mocks else round(weighted_completion * 0.7, 1)

    # AIR < 250 readiness
    readiness = round(
        (weighted_completion * 0.45)
        + (min(avg_score / settings["target_score_min"] * 100, 100) * 0.45 if mocks else 0)
        + (min(current_streak * 2, 10)),
        1,
    )
    if readiness < 40:
        status = "Needs Significant Improvement"
    elif readiness < 70:
        status = "On Track"
    else:
        status = "Competitive for AIR < 250"

    return {
        "days_to_gate": days_to_gate,
        "gate_date": settings["gate_date"],
        "overall_completion_pct": round(overall_pct, 1),
        "weighted_completion_pct": round(weighted_completion, 1),
        "today_hours": round(today_hours, 2),
        "week_hours": round(week_hours, 2),
        "month_hours": round(month_hours, 2),
        "total_hours": round(total_hours, 2),
        "total_classes": total_classes,
        "subjects_on_track": on_track,
        "subjects_behind": behind,
        "current_streak": current_streak,
        "longest_streak": longest,
        "mocks": {
            "count": len(mocks),
            "average": round(avg_score, 1),
            "best": round(best_score, 1),
            "worst": round(worst_score, 1),
            "avg_last5": round(avg_last5, 1),
            "trend": [{"name": m["name"], "date": m["date"], "score": m.get("score", 0)} for m in mocks],
        },
        "predicted_score": predicted,
        "target_score_min": settings["target_score_min"],
        "target_score_max": settings["target_score_max"],
        "readiness_pct": min(readiness, 100),
        "readiness_status": status,
    }


# ---------- Mount router ----------
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
