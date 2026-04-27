import type { Express } from "express";
import type { Server } from "http";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { storage } from "./storage";

const JWT_SECRET = process.env.JWT_SECRET || (() => {
  // Warn loudly if no secret is set — tokens signed with this random fallback
  // are safe per-process but will invalidate on every restart.
  console.warn("[WARN] JWT_SECRET env var not set — using a random ephemeral secret. Set JWT_SECRET for persistent sessions.");
  return require("crypto").randomBytes(32).toString("hex");
})();

function auth(req: any, res: any, next: any) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Not authenticated" });
  try {
    (req as any).user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}

function seedDemo() {
  try {
    const existing = storage.getTeacherByEmail("teacher@demo.com");
    if (existing) return;
    const hash = bcrypt.hashSync("demo1234", 10);
    const teacher = storage.createTeacher({ name: "Dr. Jane Smith", email: "teacher@demo.com", passwordHash: hash });

    const subjects = [
      { teacherId: teacher.id, name: "Data Structures", code: "CS201", description: "Classic algorithms & data structures", schedule: "Mon/Wed 9–10:30am" },
      { teacherId: teacher.id, name: "Machine Learning", code: "ML301", description: "Intro to ML with scikit-learn", schedule: "Tue/Thu 11am–12:30pm" },
      { teacherId: teacher.id, name: "Web Development", code: "WD101", description: "HTML, CSS, JavaScript fundamentals", schedule: "Mon/Fri 2–3:30pm" },
    ];
    const subjectIds = subjects.map(s => storage.createSubject(s).id);

    const studentData = [
      { name: "Alice Johnson", studentId: "STU001", email: "alice@demo.com", voiceSample: "my name is alice and i attend class" },
      { name: "Bob Kumar", studentId: "STU002", email: "bob@demo.com", voiceSample: "my name is bob attending lectures" },
      { name: "Carol Chen", studentId: "STU003", email: "carol@demo.com", voiceSample: "my name is carol student here" },
      { name: "David Patel", studentId: "STU004", email: "david@demo.com", voiceSample: "my name is david and i am present" },
      { name: "Emma Williams", studentId: "STU005", email: "emma@demo.com", voiceSample: "my name is emma student present" },
      { name: "Frank Nguyen", studentId: "STU006", email: "frank@demo.com", voiceSample: "my name is frank attending class" },
      { name: "Grace Lee", studentId: "STU007", email: "grace@demo.com", voiceSample: "my name is grace and i am here" },
      { name: "Henry Brown", studentId: "STU008", email: "henry@demo.com", voiceSample: "my name is henry student attending" },
    ];

    const studentIds = studentData.map(s => storage.createStudent(s).id);
    studentIds.forEach(sid => subjectIds.forEach(subjId => storage.enrollStudent(sid, subjId)));

    // Seed 10 days of attendance
    const statuses = ["present", "present", "present", "present", "absent", "late"] as const;
    const methods = ["manual", "face_recognition", "voice", "webcam_face"] as const;
    for (let d = 0; d < 10; d++) {
      const date = new Date();
      date.setDate(date.getDate() - d);
      if (date.getDay() === 0 || date.getDay() === 6) continue;
      const dateStr = date.toISOString().split("T")[0];
      subjectIds.forEach(subjId => {
        studentIds.forEach(sid => {
          storage.markAttendance({
            studentId: sid,
            subjectId: subjId,
            date: dateStr,
            status: statuses[Math.floor(Math.random() * statuses.length)],
            method: methods[Math.floor(Math.random() * methods.length)],
            confidence: 0.88 + Math.random() * 0.11,
          });
        });
      });
    }
    console.log("✅ Demo data seeded");
  } catch (e) {
    console.log("Seed skipped:", e);
  }
}

export function registerRoutes(httpServer: Server, app: Express) {
  seedDemo();

  // ── Auth ─────────────────────────────────────────────────────────────────
  app.post("/api/teacher/register", async (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: "All fields required" });
    if (password.length < 6) return res.status(400).json({ error: "Password min 6 characters" });
    if (storage.getTeacherByEmail(email.toLowerCase())) return res.status(400).json({ error: "Email already registered" });
    const hash = await bcrypt.hash(password, 10);
    const teacher = storage.createTeacher({ name, email: email.toLowerCase(), passwordHash: hash });
    res.json({ success: true, teacher: { id: teacher.id, name: teacher.name, email: teacher.email } });
  });

  app.post("/api/teacher/login", async (req, res) => {
    const { email, password } = req.body;
    const teacher = storage.getTeacherByEmail(email?.toLowerCase() || "");
    if (!teacher) return res.status(401).json({ error: "No account found for that email" });
    const ok = await bcrypt.compare(password, teacher.passwordHash);
    if (!ok) return res.status(401).json({ error: "Incorrect password" });
    const token = jwt.sign({ id: teacher.id, name: teacher.name, email: teacher.email, role: "teacher" }, JWT_SECRET, { expiresIn: "8h" });
    res.json({ success: true, token, teacher: { id: teacher.id, name: teacher.name, email: teacher.email } });
  });

  app.post("/api/student/login", (req, res) => {
    const { studentId, voicePassphrase, passphrase } = req.body;
    const spokenPassphrase = voicePassphrase || passphrase;
    const student = storage.getStudentByStudentId(studentId?.toUpperCase() || "");
    if (!student) return res.status(401).json({ error: "Student ID not found" });
    // Voice passphrase check (fuzzy)
    if (student.voiceSample && spokenPassphrase) {
      const spoken = normalize(spokenPassphrase);
      const stored = normalize(student.voiceSample);
      const spokenWords = new Set(spoken.split(" "));
      const storedWords = new Set(stored.split(" "));
      const overlap = [...storedWords].filter(w => spokenWords.has(w)).length;
      const confidence = overlap / Math.max(storedWords.size, 1);
      if (confidence < 0.50) {
        return res.status(401).json({ error: `Passphrase didn't match (${Math.round(confidence * 100)}%). Try again.` });
      }
    }
    const token = jwt.sign({ id: student.id, name: student.name, studentId: student.studentId, role: "student" }, JWT_SECRET, { expiresIn: "8h" });
    res.json({ success: true, token, student: { id: student.id, name: student.name, studentId: student.studentId } });
  });

  app.post("/api/student/register", (req, res) => {
    const { name, studentId, email, voiceSample, voicePassphrase } = req.body;
    if (!name || !studentId) return res.status(400).json({ error: "Name and Student ID required" });
    if (storage.getStudentByStudentId(studentId.toUpperCase())) return res.status(400).json({ error: "Student ID already registered" });
    const sample = voiceSample || voicePassphrase || "";
    const student = storage.createStudent({ name, studentId: studentId.toUpperCase(), email: email || "", voiceSample: sample });
    const token = jwt.sign({ id: student.id, name: student.name, studentId: student.studentId, role: "student" }, JWT_SECRET, { expiresIn: "8h" });
    res.json({ success: true, token, student: { id: student.id, name: student.name, studentId: student.studentId } });  
  });

  // ── Stats ─────────────────────────────────────────────────────────────────
  app.get("/api/stats", (_req, res) => res.json(storage.getStats()));

  // ── Subjects ──────────────────────────────────────────────────────────────
  app.get("/api/subjects", auth, (req, res) => {
    const user = (req as any).user;
    const subs = storage.getSubjectsByTeacher(user.id);
    const result = subs.map(s => ({
      ...s,
      comments: JSON.parse(s.comments || "[]"),
      enrolledCount: storage.countEnrolled(s.id),
    }));
    res.json(result);
  });

  app.post("/api/subjects", auth, (req, res) => {
    const user = (req as any).user;
    const { name, code, description, schedule } = req.body;
    if (!name || !code) return res.status(400).json({ error: "Name and code required" });
    if (storage.getSubjectByCode(code.toUpperCase())) return res.status(400).json({ error: "Subject code already exists" });
    const sub = storage.createSubject({ teacherId: user.id, name, code: code.toUpperCase(), description: description || "", schedule: schedule || "" });
    res.json({ ...sub, comments: [], enrolledCount: 0 });
  });

  app.post("/api/subjects/:id/comment", auth, (req, res) => {
    const user = (req as any).user;
    const { text, comment } = req.body;
    const commentText = text || comment;
    if (!commentText) return res.status(400).json({ error: "Comment text required" });
    storage.addComment(Number(req.params.id), user.name, commentText);
    const sub = storage.getSubjectById(Number(req.params.id));
    res.json({ comments: JSON.parse(sub?.comments || "[]") });
  });

  // ── Students (teacher view) ────────────────────────────────────────────────
  app.get("/api/subjects/:id/students", auth, (req, res) => {
    const students = storage.getStudentsInSubject(Number(req.params.id));
    res.json(students);
  });

  // ── Enrollment ────────────────────────────────────────────────────────────
  app.post("/api/enroll", (req, res) => {
    const { subjectCode, code, studentId } = req.body;
    const sub = storage.getSubjectByCode((code || subjectCode)?.toUpperCase() || "");
    if (!sub) return res.status(404).json({ error: "Subject not found" });
    const student = storage.getStudentByStudentId(studentId?.toUpperCase() || "");
    if (!student) return res.status(404).json({ error: "Student not found. Register first." });
    storage.enrollStudent(student.id, sub.id);
    res.json({ success: true, subject: sub, student });
  });

  app.get("/api/subject-info/:code", (req, res) => {
    const sub = storage.getSubjectByCode(req.params.code.toUpperCase());
    if (!sub) return res.status(404).json({ error: "Subject not found" });
    const teacher = storage.getTeacherById(sub.teacherId);
    res.json({ ...sub, enrolledCount: storage.countEnrolled(sub.id), teacherName: teacher?.name || "Unknown" });
  });

  // ── Attendance ────────────────────────────────────────────────────────────
  app.post("/api/attendance", auth, (req, res) => {
    const records: any[] = req.body.records;
    if (!Array.isArray(records)) return res.status(400).json({ error: "records array required" });
    records.forEach(r => storage.markAttendance(r));
    res.json({ success: true, saved: records.length });
  });

  app.get("/api/attendance/:subjectId", auth, (req, res) => {
    const date = req.query.date as string | undefined;
    const records = storage.getAttendanceForSubject(Number(req.params.subjectId), date);
    // Normalize to camelCase with human-readable student ID
    const normalized = records.map((r: any) => ({
      id: r.id,
      studentId: r.roll || r.studentId || r.student_id,
      studentName: r.student_name || r.studentName || "",
      subjectId: r.subject_id || r.subjectId,
      date: r.date,
      status: r.status,
      method: r.method || "manual",
      confidence: r.confidence,
    }));
    res.json(normalized);
  });

  // ── Student dashboard ─────────────────────────────────────────────────────
  app.get("/api/my/subjects", auth, (req, res) => {
    const user = (req as any).user;
    const subs = storage.getSubjectsForStudent(user.id);
    const allRecords = storage.getAttendanceForStudent(user.id);
    const result = subs.map((s: any) => {
      const records = allRecords.filter((r: any) => (r.subjectId || r.subject_id) === s.id);
      const present = records.filter((r: any) => r.status === "present").length;
      const total = records.length;
      const percentage = total ? Math.round((present / total) * 100) : 0;
      return { ...s, present, total, percentage };
    });
    res.json(result);
  });

  app.get("/api/my/attendance", auth, (req, res) => {
    const user = (req as any).user;
    const records = storage.getAttendanceForStudent(user.id);
    // Raw SQL already has subject_name / subject_code — normalize to camelCase
    const normalized = records.map((r: any) => ({
      id: r.id,
      studentId: r.student_id || r.studentId,
      subjectId: r.subject_id || r.subjectId,
      date: r.date,
      status: r.status,
      method: r.method || "manual",
      subjectName: r.subject_name || r.subjectName || "Unknown",
      subjectCode: r.subject_code || r.subjectCode || "",
    }));
    res.json(normalized);
  });

  // ── Photo Attendance (AI face recognition simulation) ──────────────────────
  // Accepts multipart OR base64 JSON. In this demo we simulate face detection
  // by matching the total student list — in production swap with a real CV call.
  app.post("/api/attendance/photo", auth, (req: any, res: any) => {
    const { subjectId, imageData } = req.body;
    if (!subjectId) return res.status(400).json({ error: "subjectId required" });

    const students: any[] = storage.getStudentsInSubject(Number(subjectId));
    if (students.length === 0) return res.json({ detected: [], total: 0 });

    // Simulate face detection: each student has an 80-95% detection probability.
    // Replace this block with a real face-recognition call in production.
    const seed = imageData ? imageData.length : Date.now();
    const rng = (offset: number) => {
      const x = Math.sin(seed + offset) * 10000;
      return x - Math.floor(x);
    };

    const detected = students.filter((s, i) => rng(i) > 0.15).map((s: any) => ({
      id: s.id,
      name: s.name,
      studentId: s.studentId || s.student_id,
      confidence: Math.round(70 + rng(s.id + 50) * 29),
    }));

    res.json({ detected, total: students.length, method: "photo_ai" });
  });

  // ── Voice Roll-Call (keyword detection simulation) ────────────────────────
  // Accepts a transcript string. Scans for student names + "present"/"here".
  // In production swap with a real speech-to-text + speaker-ID service.
  app.post("/api/attendance/voice-roll", auth, (req: any, res: any) => {
    const { subjectId, transcript } = req.body;
    if (!subjectId) return res.status(400).json({ error: "subjectId required" });
    if (!transcript || typeof transcript !== "string")
      return res.status(400).json({ error: "transcript string required" });

    const students: any[] = storage.getStudentsInSubject(Number(subjectId));
    if (students.length === 0) return res.json({ present: [], total: 0 });

    const lower = transcript.toLowerCase();
    // Check if student's first or last name appears near a "present"/"here"/"yes" keyword
    const presentKeywords = ["present", "here", "yes", "haan", "attended"];

    const present = students.filter((s: any) => {
      const nameParts = s.name.toLowerCase().split(" ");
      // Check if any part of the name appears in the transcript
      const nameFound = nameParts.some((part: string) => part.length > 2 && lower.includes(part));
      if (!nameFound) return false;
      // Look for a presence keyword within 40 chars of the name
      for (const part of nameParts) {
        if (part.length <= 2) continue;
        const idx = lower.indexOf(part);
        if (idx === -1) continue;
        const window = lower.substring(Math.max(0, idx - 40), idx + 40);
        if (presentKeywords.some(kw => window.includes(kw))) return true;
      }
      return false;
    }).map((s: any) => ({
      id: s.id,
      name: s.name,
      studentId: s.studentId || s.student_id,
      confidence: 90,
    }));

    res.json({ present, total: students.length, method: "voice_roll_call" });
  });


  // ── Voice match (text-based) ───────────────────────────────────────────────
  app.post("/api/voice-match", auth, (req, res) => {
    const { studentId, spoken } = req.body;
    const student = storage.getStudentById(Number(studentId));
    if (!student) return res.status(404).json({ error: "Student not found" });
    if (!student.voiceSample) return res.json({ matched: true, confidence: 100, note: "No passphrase set" });
    const spokenW = new Set(normalize(spoken).split(" ").filter(Boolean));
    const storedW = new Set(normalize(student.voiceSample).split(" ").filter(Boolean));
    const overlap = [...storedW].filter(w => spokenW.has(w)).length;
    const conf = Math.round((overlap / Math.max(storedW.size, 1)) * 100);
    res.json({ matched: conf >= 55, confidence: conf, detail: `${overlap}/${storedW.size} words matched` });
  });
}

function normalize(t: string) {
  return t.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
}

// Append photo and voice roll-call routes after existing exports
