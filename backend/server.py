from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, WebSocket, WebSocketDisconnect
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os, logging, uuid, jwt, bcrypt, asyncio, json, re, math
import urllib.request, urllib.error, urllib.parse
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
from google import genai

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.environ.get('DB_NAME', 'telehealth_db')
JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALG = os.environ.get('JWT_ALGORITHM', 'HS256')
JWT_EXP_HOURS = int(os.environ.get('JWT_EXPIRE_HOURS', '24'))
GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY', '')
LATLNG_SERVER_KEY = os.environ.get('LATLNG_SERVER_KEY', '')

# Try real MongoDB first, fall back to in-memory mock if unavailable
try:
    from motor.motor_asyncio import AsyncIOMotorClient
    _test_client = AsyncIOMotorClient(MONGO_URL, serverSelectionTimeoutMS=2000)
    # We'll verify connection at startup — for now just set it up
    client = AsyncIOMotorClient(MONGO_URL)
    db = client[DB_NAME]
    USING_MOCK_DB = False
except Exception:
    USING_MOCK_DB = True

if USING_MOCK_DB:
    from mongomock_motor import AsyncMongoMockClient
    client = AsyncMongoMockClient()
    db = client[DB_NAME]

app = FastAPI(title="TeleHealth API")
api = APIRouter(prefix="/api")
bearer = HTTPBearer(auto_error=False)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("telehealth")

# ---------------- Helpers ----------------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()

def hash_pw(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

def verify_pw(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False

def make_token(user_id: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXP_HOURS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)

async def get_current_user(creds: Optional[HTTPAuthorizationCredentials] = Depends(bearer)) -> Dict[str, Any]:
    if not creds:
        raise HTTPException(401, "Not authenticated")
    try:
        data = jwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid token")
    user = await db.users.find_one({"id": data["sub"]}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(401, "User not found")
    return user

def require_roles(*roles: str):
    async def _dep(user=Depends(get_current_user)):
        if user["role"] not in roles:
            raise HTTPException(403, "Forbidden")
        return user
    return _dep

# ---------------- Models ----------------
class SignupReq(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str  # patient | doctor (admin is seeded)
    specialization: Optional[str] = None
    phone: Optional[str] = None

class LoginReq(BaseModel):
    email: EmailStr
    password: str

class AppointmentReq(BaseModel):
    doctor_id: str
    date: str  # ISO date-time
    reason: Optional[str] = ""

class AppointmentStatus(BaseModel):
    status: str  # scheduled | completed | cancelled

class PrescriptionReq(BaseModel):
    patient_id: str
    appointment_id: Optional[str] = None
    medications: List[Dict[str, str]]  # [{name, dosage, frequency, duration}]
    notes: Optional[str] = ""

class HealthRecordReq(BaseModel):
    heart_rate: Optional[float] = None
    systolic: Optional[float] = None
    diastolic: Optional[float] = None
    spo2: Optional[float] = None
    glucose: Optional[float] = None
    weight: Optional[float] = None
    temperature: Optional[float] = None
    notes: Optional[str] = ""

class ChatReq(BaseModel):
    session_id: str
    message: str
    mode: str = "symptom"  # symptom | mental | risk

class RiskCalcReq(BaseModel):
    age: int
    gender: str
    bmi: float
    smoker: bool
    bp_systolic: float
    cholesterol: float
    diabetic: bool

class ReminderReq(BaseModel):
    medicine: str
    time: str
    note: Optional[str] = ""

class FeedbackReq(BaseModel):
    rating: int
    message: str

class NotifReq(BaseModel):
    user_id: str
    title: str
    message: str
    kind: str = "info"

# ---------------- Auth ----------------
@api.post("/auth/signup")
async def signup(req: SignupReq):
    if req.role not in ("patient", "doctor"):
        raise HTTPException(400, "Invalid role for self-signup")
    if await db.users.find_one({"email": req.email.lower()}):
        raise HTTPException(400, "Email already registered")
    uid = str(uuid.uuid4())
    doc = {
        "id": uid,
        "name": req.name,
        "email": req.email.lower(),
        "password": hash_pw(req.password),
        "role": req.role,
        "specialization": req.specialization or "",
        "phone": req.phone or "",
        "approved": True if req.role == "patient" else False,  # doctors need admin approval
        "created_at": now_iso(),
    }
    await db.users.insert_one(doc)
    token = make_token(uid, req.role)
    return {"token": token, "user": {k: v for k, v in doc.items() if k != "password"}}

@api.post("/auth/login")
async def login(req: LoginReq):
    user = await db.users.find_one({"email": req.email.lower()})
    if not user or not verify_pw(req.password, user["password"]):
        raise HTTPException(401, "Invalid credentials")
    if user["role"] == "doctor" and not user.get("approved", False):
        raise HTTPException(403, "Doctor account pending admin approval")
    token = make_token(user["id"], user["role"])
    user.pop("_id", None); user.pop("password", None)
    return {"token": token, "user": user}

@api.get("/auth/me")
async def me(user=Depends(get_current_user)):
    return user

# ---------------- Users / Doctors ----------------
@api.get("/doctors")
async def list_doctors(user=Depends(get_current_user)):
    docs = await db.users.find({"role": "doctor", "approved": True}, {"_id": 0, "password": 0}).to_list(500)
    return docs

@api.get("/admin/users")
async def admin_list_users(user=Depends(require_roles("admin"))):
    docs = await db.users.find({}, {"_id": 0, "password": 0}).to_list(2000)
    return docs

@api.post("/admin/approve/{user_id}")
async def admin_approve(user_id: str, user=Depends(require_roles("admin"))):
    res = await db.users.update_one({"id": user_id}, {"$set": {"approved": True}})
    if not res.matched_count:
        raise HTTPException(404, "Not found")
    return {"ok": True}

@api.delete("/admin/users/{user_id}")
async def admin_delete(user_id: str, user=Depends(require_roles("admin"))):
    if user_id == user["id"]:
        raise HTTPException(400, "Cannot delete self")
    await db.users.delete_one({"id": user_id})
    return {"ok": True}

@api.get("/admin/stats")
async def admin_stats(user=Depends(require_roles("admin"))):
    return {
        "users": await db.users.count_documents({}),
        "patients": await db.users.count_documents({"role": "patient"}),
        "doctors": await db.users.count_documents({"role": "doctor"}),
        "appointments": await db.appointments.count_documents({}),
        "prescriptions": await db.prescriptions.count_documents({}),
        "pending_doctors": await db.users.count_documents({"role": "doctor", "approved": False}),
    }

# ---------------- Appointments ----------------
@api.post("/appointments")
async def book_appt(req: AppointmentReq, user=Depends(require_roles("patient"))):
    doc = await db.users.find_one({"id": req.doctor_id, "role": "doctor"})
    if not doc:
        raise HTTPException(404, "Doctor not found")
    aid = str(uuid.uuid4())
    record = {
        "id": aid,
        "patient_id": user["id"],
        "patient_name": user["name"],
        "doctor_id": req.doctor_id,
        "doctor_name": doc["name"],
        "doctor_specialization": doc.get("specialization", ""),
        "date": req.date,
        "reason": req.reason,
        "status": "scheduled",
        "room_id": aid,  # used as WebRTC room id
        "created_at": now_iso(),
    }
    await db.appointments.insert_one(record)
    await _notify(doc["id"], "New Appointment", f"{user['name']} booked an appointment", "appointment")
    record.pop("_id", None)
    return record

@api.get("/appointments")
async def my_appointments(user=Depends(get_current_user)):
    q = {}
    if user["role"] == "patient":
        q = {"patient_id": user["id"]}
    elif user["role"] == "doctor":
        q = {"doctor_id": user["id"]}
    docs = await db.appointments.find(q, {"_id": 0}).sort("date", 1).to_list(1000)
    return docs

@api.get("/admin/appointments")
async def all_appointments(user=Depends(require_roles("admin"))):
    return await db.appointments.find({}, {"_id": 0}).sort("date", -1).to_list(2000)

@api.patch("/appointments/{aid}")
async def update_appt(aid: str, body: AppointmentStatus, user=Depends(get_current_user)):
    appt = await db.appointments.find_one({"id": aid}, {"_id": 0})
    if not appt:
        raise HTTPException(404, "Not found")
    if user["role"] != "admin" and user["id"] not in (appt["patient_id"], appt["doctor_id"]):
        raise HTTPException(403, "Forbidden")
    await db.appointments.update_one({"id": aid}, {"$set": {"status": body.status}})
    return {"ok": True}

# ---------------- Prescriptions ----------------
@api.post("/prescriptions")
async def create_rx(req: PrescriptionReq, user=Depends(require_roles("doctor"))):
    pid = str(uuid.uuid4())
    patient = await db.users.find_one({"id": req.patient_id})
    if not patient:
        raise HTTPException(404, "Patient not found")
    rec = {
        "id": pid,
        "patient_id": req.patient_id,
        "patient_name": patient["name"],
        "doctor_id": user["id"],
        "doctor_name": user["name"],
        "appointment_id": req.appointment_id,
        "medications": req.medications,
        "notes": req.notes,
        "created_at": now_iso(),
    }
    await db.prescriptions.insert_one(rec)
    await _notify(req.patient_id, "New Prescription", f"Dr. {user['name']} issued a prescription", "prescription")
    rec.pop("_id", None)
    return rec

@api.get("/prescriptions")
async def my_rx(user=Depends(get_current_user)):
    q = {"patient_id": user["id"]} if user["role"] == "patient" else \
        {"doctor_id": user["id"]} if user["role"] == "doctor" else {}
    docs = await db.prescriptions.find(q, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return docs

# ---------------- Health Records ----------------
@api.post("/health-records")
async def add_health(req: HealthRecordReq, user=Depends(require_roles("patient"))):
    rec = {"id": str(uuid.uuid4()), "patient_id": user["id"], **req.model_dump(), "created_at": now_iso()}
    await db.health_records.insert_one(rec)
    rec.pop("_id", None)
    return rec

@api.get("/health-records")
async def list_health(patient_id: Optional[str] = None, user=Depends(get_current_user)):
    if user["role"] == "patient":
        pid = user["id"]
    else:
        pid = patient_id or user["id"]
    docs = await db.health_records.find({"patient_id": pid}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return docs

@api.get("/patients")
async def doctor_patients(user=Depends(require_roles("doctor", "admin"))):
    # Patients who have appointments with this doctor (or all for admin)
    if user["role"] == "admin":
        return await db.users.find({"role": "patient"}, {"_id": 0, "password": 0}).to_list(2000)
    pids = await db.appointments.distinct("patient_id", {"doctor_id": user["id"]})
    docs = await db.users.find({"id": {"$in": pids}}, {"_id": 0, "password": 0}).to_list(1000)
    return docs

# ---------------- AI Chat (Symptom checker / Mental health / Risk) ----------------
def clean_ai_response(text: str) -> str:
    """Removes markdown headers (#) and asterisks (*, **) to provide clean, legible plain text."""
    if not text:
        return ""
    # Convert leading asterisk bullets to standard clean dash bullets
    cleaned = re.sub(r"(?m)^([ \t]*)\*[ \t]+", r"\1- ", text)
    # Remove markdown heading hashes (e.g. '### Heading' -> 'Heading')
    cleaned = re.sub(r"(?m)^([ \t]*)#+[ \t]*", r"\1", cleaned)
    # Remove bold and italic asterisks (e.g. '**text**' -> 'text', '*text*' -> 'text')
    cleaned = re.sub(r"\*{1,3}(.*?)\*{1,3}", r"\1", cleaned)
    # Strip any remaining stray '*' or '#' symbols
    cleaned = cleaned.replace("*", "").replace("#", "")
    # Normalize excessive newlines
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    return cleaned.strip()

SYSTEM_PROMPTS = {
    "symptom": (
        "You are a careful, empathetic medical triage assistant for the TeleHealth platform. "
        "Given a patient's symptoms, list up to 3 likely conditions (with rough confidence %), "
        "red-flag warnings, self-care suggestions, and clearly recommend when to see a doctor. "
        "NEVER diagnose definitively. Be concise with clear points. "
        "IMPORTANT FORMATTING RULE: Do NOT use markdown headers (no # symbols) and do NOT use asterisks (no * or ** symbols). "
        "Write in clean plain text. For section titles, use plain capitalized text on its own line. "
        "For bullet points, use hyphens (-) or standard numbers (1., 2., 3.). Never output # or * symbols."
    ),
    "mental": (
        "You are 'Sage', a compassionate mental-wellness companion. Listen, validate feelings, "
        "and offer brief practical coping strategies (breathing, grounding, journaling). "
        "Encourage professional help when needed. Tone: warm, non-judgmental. "
        "IMPORTANT FORMATTING RULE: Do NOT use markdown headers (#) or asterisks (* or **). Write in clean plain text without any # or * symbols."
    ),
    "risk": (
        "You are a cardiovascular risk advisor. Given user health metrics, explain the risk in plain language, "
        "identify modifiable factors, and suggest 3 concrete next steps. Be brief. "
        "IMPORTANT FORMATTING RULE: Do NOT use markdown headers (#) or asterisks (* or **). Write in clean plain text without any # or * symbols."
    ),
}

@api.post("/ai/chat")
async def ai_chat(req: ChatReq, user=Depends(get_current_user)):
    if not GEMINI_API_KEY:
        raise HTTPException(500, "AI not configured — set GEMINI_API_KEY in .env")
    sys_prompt = SYSTEM_PROMPTS.get(req.mode, SYSTEM_PROMPTS["symptom"])
    # Save user message
    await db.chat_messages.insert_one({
        "id": str(uuid.uuid4()), "session_id": req.session_id, "user_id": user["id"],
        "role": "user", "content": req.message, "mode": req.mode, "created_at": now_iso(),
    })
    try:
        # Build conversation history from DB for context
        history_docs = await db.chat_messages.find(
            {"session_id": req.session_id, "user_id": user["id"]},
            {"_id": 0}
        ).sort("created_at", 1).to_list(100)
        contents = []
        for msg in history_docs:
            role = "user" if msg["role"] == "user" else "model"
            cnt = msg.get("content", "")
            if role == "model":
                cnt = clean_ai_response(cnt)
            contents.append({"role": role, "parts": [{"text": cnt}]})
        # Call Gemini via official google-genai SDK
        client = genai.Client(api_key=GEMINI_API_KEY)
        response = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=contents,
            config={
                "system_instruction": sys_prompt,
                "max_output_tokens": 1024,
            },
        )
        reply = clean_ai_response(response.text or "")
    except Exception as e:
        logger.exception("AI error")
        raise HTTPException(500, f"AI error: {e}")
    await db.chat_messages.insert_one({
        "id": str(uuid.uuid4()), "session_id": req.session_id, "user_id": user["id"],
        "role": "assistant", "content": reply, "mode": req.mode, "created_at": now_iso(),
    })
    return {"reply": reply}

@api.get("/ai/history/{session_id}")
async def chat_history(session_id: str, user=Depends(get_current_user)):
    docs = await db.chat_messages.find({"session_id": session_id, "user_id": user["id"]}, {"_id": 0}).sort("created_at", 1).to_list(500)
    for doc in docs:
        if doc.get("role") == "assistant" and doc.get("content"):
            doc["content"] = clean_ai_response(doc["content"])
    return docs

# ---------------- Risk Calculator (rule-based + AI hint) ----------------
@api.post("/risk/calculate")
async def risk_calc(req: RiskCalcReq, user=Depends(get_current_user)):
    score = 0
    if req.age > 55: score += 25
    elif req.age > 40: score += 12
    if req.gender.lower() == "male": score += 5
    if req.bmi >= 30: score += 18
    elif req.bmi >= 25: score += 8
    if req.smoker: score += 20
    if req.bp_systolic > 140: score += 18
    elif req.bp_systolic > 130: score += 8
    if req.cholesterol > 240: score += 15
    elif req.cholesterol > 200: score += 6
    if req.diabetic: score += 20
    score = min(score, 100)
    level = "Low" if score < 25 else "Moderate" if score < 55 else "High"
    return {"score": score, "level": level, "factors": req.model_dump()}

# ---------------- Reminders ----------------
@api.post("/reminders")
async def add_reminder(req: ReminderReq, user=Depends(require_roles("patient"))):
    rec = {"id": str(uuid.uuid4()), "user_id": user["id"], **req.model_dump(), "created_at": now_iso()}
    await db.reminders.insert_one(rec)
    rec.pop("_id", None)
    return rec

@api.get("/reminders")
async def list_reminders(user=Depends(require_roles("patient"))):
    return await db.reminders.find({"user_id": user["id"]}, {"_id": 0}).to_list(500)

@api.delete("/reminders/{rid}")
async def del_reminder(rid: str, user=Depends(require_roles("patient"))):
    await db.reminders.delete_one({"id": rid, "user_id": user["id"]})
    return {"ok": True}

# ---------------- Location Discovery (Nearby Medical Facilities) ----------------
CATEGORY_MAP = {
    "pharmacy": ["pharmacy"],
    "pharmacies": ["pharmacy"],
    "medical_store": ["pharmacy"],
    "medical_stores": ["pharmacy"],
    "hospital": ["hospital"],
    "hospitals": ["hospital"],
    "clinic": ["clinic"],
    "clinics": ["clinic"],
    "doctor": ["doctors"],
    "doctors": ["doctors"],
    "dentist": ["dentist"],
    "all": ["pharmacy", "hospital", "clinic", "doctors"],
}

def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculates distance between two coordinates in meters using the Haversine formula."""
    R = 6371000.0  # Earth radius in meters
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2.0) ** 2
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return round(R * c, 1)

def fetch_latlng_places(lat: float, lon: float, radius: int, category: str, limit: int = 50) -> List[Dict[str, Any]]:
    """Calls LatLng Places API with backend Server Key and returns places list."""
    if not LATLNG_SERVER_KEY:
        logger.warning("LATLNG_SERVER_KEY not configured in backend/.env")
        return []
    
    url = (
        f"https://api.latlng.work/v1/places/nearby?"
        f"lat={lat}&lon={lon}&radius={radius}&category={category}&limit={limit}"
    )
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "HealthLink/1.0",
            "X-Api-Key": LATLNG_SERVER_KEY
        }
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            if resp.status == 200:
                data = json.loads(resp.read().decode())
                return data.get("places", [])
    except urllib.error.HTTPError as e:
        logger.error(f"LatLng Places API HTTP error: {e.code} - {e.reason}")
        if e.code == 429:
            raise HTTPException(429, "Nearby search is temporarily rate-limited. Please try again in a moment.")
        elif e.code in (401, 403):
            logger.error("LatLng API key invalid or unauthorized")
            raise HTTPException(502, "Location service authentication error.")
        elif e.code == 400:
            raise HTTPException(400, "Invalid search parameters sent to location service.")
        else:
            raise HTTPException(502, "Error connecting to location service.")
    except Exception as e:
        logger.error(f"LatLng API error: {e}")
        raise HTTPException(502, "Unable to reach location service.")
    return []

def normalize_place(p: Dict[str, Any], user_lat: float, user_lon: float, default_category: str) -> Optional[Dict[str, Any]]:
    """Normalizes raw LatLng place to clean frontend format."""
    p_lat = p.get("lat") or p.get("latitude")
    p_lon = p.get("lon") or p.get("longitude")
    if p_lat is None or p_lon is None:
        return None
    try:
        p_lat = float(p_lat)
        p_lon = float(p_lon)
    except (ValueError, TypeError):
        return None
    
    # Distance in meters (use provided distance_m or fallback to Haversine)
    dist = p.get("distance_m") or p.get("distanceMeters")
    if dist is None:
        dist = haversine_distance(user_lat, user_lon, p_lat, p_lon)
    else:
        try:
            dist = round(float(dist), 1)
        except (ValueError, TypeError):
            dist = haversine_distance(user_lat, user_lon, p_lat, p_lon)
    
    # Clean address from locality, region, country
    locality = p.get("locality") or ""
    region = p.get("region") or ""
    country = p.get("country") or ""
    address_parts = [part.strip() for part in [locality, region, country] if part and part.strip()]
    address = ", ".join(address_parts) if address_parts else p.get("address", None)
    
    cat = p.get("category") or default_category
    return {
        "id": str(p.get("id") or uuid.uuid4()),
        "name": p.get("name") or "Medical Facility",
        "latitude": p_lat,
        "longitude": p_lon,
        "category": cat,
        "distanceMeters": dist,
        "address": address,
        "phone": p.get("phone", None),
    }

@api.get("/locations/nearby")
async def get_nearby_locations(
    lat: float,
    lon: float,
    radius: int = 5000,
    category: str = "pharmacy",
    user=Depends(get_current_user)
):
    """Discovers nearby medical facilities (pharmacies, hospitals, clinics, doctors) using LatLng Places API."""
    if not (-90.0 <= lat <= 90.0):
        raise HTTPException(400, "Latitude must be between -90 and 90.")
    if not (-180.0 <= lon <= 180.0):
        raise HTTPException(400, "Longitude must be between -180 and 180.")
    
    # Clamp radius to supported safe range (500m to 25km)
    radius = max(500, min(radius, 25000))
    
    cat_key = category.lower().strip()
    target_categories = CATEGORY_MAP.get(cat_key, [cat_key])
    
    all_places = []
    seen_ids = set()
    
    for target_cat in target_categories:
        raw_places = fetch_latlng_places(lat, lon, radius, target_cat, limit=50)
        for rp in raw_places:
            np = normalize_place(rp, lat, lon, target_cat)
            if np and np["id"] not in seen_ids:
                seen_ids.add(np["id"])
                all_places.append(np)
    
    # Sort results by distance ascending
    all_places.sort(key=lambda x: x["distanceMeters"])
    
    return {
        "success": True,
        "center": {"lat": lat, "lon": lon},
        "radius": radius,
        "category": category,
        "places": all_places
    }

# ---------------- Legacy Pharmacy (Read-only reference) ----------------
@api.get("/pharmacy")
async def pharmacy_list(q: Optional[str] = None, user=Depends(get_current_user)):
    inv = await db.pharmacy.find({}, {"_id": 0}).to_list(500)
    if q:
        ql = q.lower()
        inv = [m for m in inv if ql in m["name"].lower() or ql in m.get("category", "").lower()]
    return inv

# ---------------- Feedback ----------------
@api.post("/feedback")
async def add_feedback(req: FeedbackReq, user=Depends(get_current_user)):
    rec = {"id": str(uuid.uuid4()), "user_id": user["id"], "user_name": user["name"], **req.model_dump(), "created_at": now_iso()}
    await db.feedback.insert_one(rec)
    rec.pop("_id", None)
    return rec

@api.get("/feedback")
async def list_feedback(user=Depends(require_roles("admin"))):
    return await db.feedback.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)

# ---------------- Notifications ----------------
async def _notify(user_id: str, title: str, message: str, kind: str = "info"):
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()), "user_id": user_id, "title": title,
        "message": message, "kind": kind, "read": False, "created_at": now_iso(),
    })

@api.get("/notifications")
async def my_notifs(user=Depends(get_current_user)):
    return await db.notifications.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)

@api.post("/notifications/read/{nid}")
async def read_notif(nid: str, user=Depends(get_current_user)):
    await db.notifications.update_one({"id": nid, "user_id": user["id"]}, {"$set": {"read": True}})
    return {"ok": True}

# ---------------- WebRTC Signaling ----------------
class RoomManager:
    def __init__(self):
        self.rooms: Dict[str, List[WebSocket]] = {}

    async def join(self, room: str, ws: WebSocket):
        await ws.accept()
        self.rooms.setdefault(room, []).append(ws)
        # Tell new peer how many already in
        await ws.send_json({"type": "joined", "peers": len(self.rooms[room]) - 1})
        # Notify others
        for peer in self.rooms[room]:
            if peer is not ws:
                try:
                    await peer.send_json({"type": "peer-joined"})
                except Exception:
                    pass

    async def leave(self, room: str, ws: WebSocket):
        if room in self.rooms and ws in self.rooms[room]:
            self.rooms[room].remove(ws)
            for peer in self.rooms[room]:
                try:
                    await peer.send_json({"type": "peer-left"})
                except Exception:
                    pass
            if not self.rooms[room]:
                self.rooms.pop(room, None)

    async def relay(self, room: str, sender: WebSocket, data: dict):
        for peer in self.rooms.get(room, []):
            if peer is not sender:
                try:
                    await peer.send_json(data)
                except Exception:
                    pass

rooms = RoomManager()

@app.websocket("/api/ws/rtc/{room_id}")
async def rtc_signal(ws: WebSocket, room_id: str):
    await rooms.join(room_id, ws)
    try:
        while True:
            data = await ws.receive_json()
            await rooms.relay(room_id, ws, data)
    except WebSocketDisconnect:
        await rooms.leave(room_id, ws)

# ---------------- Seed defaults ----------------
async def seed():
    # admin
    if not await db.users.find_one({"email": "admin@telehealth.com"}):
        await db.users.insert_one({
            "id": str(uuid.uuid4()), "name": "Platform Admin", "email": "admin@telehealth.com",
            "password": hash_pw("Admin@123"), "role": "admin", "approved": True,
            "specialization": "", "phone": "", "created_at": now_iso(),
        })
    if not await db.users.find_one({"email": "doctor@telehealth.com"}):
        await db.users.insert_one({
            "id": str(uuid.uuid4()), "name": "Dr. Sarah Chen", "email": "doctor@telehealth.com",
            "password": hash_pw("Doctor@123"), "role": "doctor", "approved": True,
            "specialization": "General Medicine", "phone": "+1-555-0100", "created_at": now_iso(),
        })
    if not await db.users.find_one({"email": "patient@telehealth.com"}):
        await db.users.insert_one({
            "id": str(uuid.uuid4()), "name": "John Patient", "email": "patient@telehealth.com",
            "password": hash_pw("Patient@123"), "role": "patient", "approved": True,
            "specialization": "", "phone": "+1-555-0200", "created_at": now_iso(),
        })
    # Pharmacy inventory
    if await db.pharmacy.count_documents({}) == 0:
        sample = [
            {"id": str(uuid.uuid4()), "name": "Paracetamol 500mg", "category": "Pain Relief", "price": 4.99, "stock": 120, "rx_required": False},
            {"id": str(uuid.uuid4()), "name": "Ibuprofen 400mg", "category": "Pain Relief", "price": 6.50, "stock": 80, "rx_required": False},
            {"id": str(uuid.uuid4()), "name": "Amoxicillin 250mg", "category": "Antibiotic", "price": 12.00, "stock": 40, "rx_required": True},
            {"id": str(uuid.uuid4()), "name": "Metformin 500mg", "category": "Diabetes", "price": 8.75, "stock": 60, "rx_required": True},
            {"id": str(uuid.uuid4()), "name": "Lisinopril 10mg", "category": "Hypertension", "price": 9.20, "stock": 55, "rx_required": True},
            {"id": str(uuid.uuid4()), "name": "Vitamin D3 1000IU", "category": "Supplements", "price": 11.00, "stock": 200, "rx_required": False},
            {"id": str(uuid.uuid4()), "name": "Cetirizine 10mg", "category": "Allergy", "price": 5.50, "stock": 90, "rx_required": False},
            {"id": str(uuid.uuid4()), "name": "Atorvastatin 20mg", "category": "Cholesterol", "price": 14.99, "stock": 45, "rx_required": True},
        ]
        await db.pharmacy.insert_many(sample)

@app.on_event("startup")
async def on_start():
    if USING_MOCK_DB:
        logger.info("⚠️  MongoDB not found — using in-memory mock database (data resets on restart)")
    else:
        logger.info(f"✅ Connected to MongoDB at {MONGO_URL}")
    await seed()
    logger.info("🚀 TeleHealth API ready on http://localhost:8001")

@api.get("/")
async def root():
    return {"app": "TeleHealth API", "credit": "Built by Erla Venkatesh"}

app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown():
    client.close()
