import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, and, desc } from "drizzle-orm";
import {
  teachers, students, subjects, enrollments, attendanceRecords,
  type Teacher, type Student, type Subject, type Enrollment, type AttendanceRecord,
  type InsertTeacher, type InsertStudent, type InsertSubject,
  type InsertEnrollment, type InsertAttendance,
} from "@shared/schema";

const sqlite = new Database("data.db");
export const db = drizzle(sqlite);

// ── Init tables ───────────────────────────────────────────────────────────────
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS teachers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    student_id TEXT UNIQUE NOT NULL,
    email TEXT DEFAULT '',
    voice_sample TEXT DEFAULT '',
    enrolled_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS subjects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    description TEXT DEFAULT '',
    schedule TEXT DEFAULT '',
    comments TEXT DEFAULT '[]',
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS enrollments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    subject_id INTEGER NOT NULL,
    enrolled_at TEXT DEFAULT (datetime('now')),
    UNIQUE(student_id, subject_id)
  );
  CREATE TABLE IF NOT EXISTS attendance_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    subject_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    status TEXT NOT NULL,
    method TEXT DEFAULT 'manual',
    confidence REAL DEFAULT 1.0,
    marked_at TEXT DEFAULT (datetime('now')),
    UNIQUE(student_id, subject_id, date)
  );
`);

export interface IStorage {
  // Teachers
  createTeacher(data: InsertTeacher): Teacher;
  getTeacherByEmail(email: string): Teacher | undefined;
  getTeacherById(id: number): Teacher | undefined;

  // Students
  createStudent(data: InsertStudent): Student;
  getStudentByStudentId(studentId: string): Student | undefined;
  getStudentById(id: number): Student | undefined;
  getAllStudents(): Student[];
  updateStudentVoice(id: number, voice: string): void;

  // Subjects
  createSubject(data: InsertSubject): Subject;
  getSubjectsByTeacher(teacherId: number): Subject[];
  getSubjectByCode(code: string): Subject | undefined;
  getSubjectById(id: number): Subject | undefined;
  addComment(subjectId: number, author: string, text: string): void;

  // Enrollments
  enrollStudent(studentId: number, subjectId: number): boolean;
  getStudentsInSubject(subjectId: number): Student[];
  getSubjectsForStudent(studentId: number): Subject[];
  countEnrolled(subjectId: number): number;

  // Attendance
  markAttendance(data: InsertAttendance): void;
  getAttendanceForSubject(subjectId: number, date?: string): any[];
  getAttendanceForStudent(studentId: number): any[];
  getStats(): { teachers: number; students: number; subjects: number; records: number };
}

export const storage: IStorage = {
  // ── Teachers ──────────────────────────────────────────────────────────────
  createTeacher(data) {
    return db.insert(teachers).values(data).returning().get()!;
  },
  getTeacherByEmail(email) {
    return db.select().from(teachers).where(eq(teachers.email, email)).get();
  },
  getTeacherById(id) {
    return db.select().from(teachers).where(eq(teachers.id, id)).get();
  },

  // ── Students ──────────────────────────────────────────────────────────────
  createStudent(data) {
    return db.insert(students).values(data).returning().get()!;
  },
  getStudentByStudentId(studentId) {
    return db.select().from(students).where(eq(students.studentId, studentId)).get();
  },
  getStudentById(id) {
    return db.select().from(students).where(eq(students.id, id)).get();
  },
  getAllStudents() {
    return db.select().from(students).all();
  },
  updateStudentVoice(id, voice) {
    sqlite.prepare("UPDATE students SET voice_sample=? WHERE id=?").run(voice, id);
  },

  // ── Subjects ──────────────────────────────────────────────────────────────
  createSubject(data) {
    return db.insert(subjects).values({ ...data, comments: "[]" }).returning().get()!;
  },
  getSubjectsByTeacher(teacherId) {
    return db.select().from(subjects).where(eq(subjects.teacherId, teacherId)).all();
  },
  getSubjectByCode(code) {
    return db.select().from(subjects).where(eq(subjects.code, code)).get();
  },
  getSubjectById(id) {
    return db.select().from(subjects).where(eq(subjects.id, id)).get();
  },
  addComment(subjectId, author, text) {
    const subj = db.select().from(subjects).where(eq(subjects.id, subjectId)).get();
    if (!subj) return;
    const existing = JSON.parse(subj.comments || "[]");
    existing.push({ author, text, ts: new Date().toLocaleString() });
    sqlite.prepare("UPDATE subjects SET comments=? WHERE id=?").run(JSON.stringify(existing), subjectId);
  },

  // ── Enrollments ───────────────────────────────────────────────────────────
  enrollStudent(studentId, subjectId) {
    try {
      sqlite.prepare("INSERT OR IGNORE INTO enrollments (student_id, subject_id) VALUES (?,?)").run(studentId, subjectId);
      return true;
    } catch { return false; }
  },
  getStudentsInSubject(subjectId) {
    return sqlite.prepare(`
      SELECT s.* FROM students s
      JOIN enrollments e ON e.student_id = s.id
      WHERE e.subject_id = ?
      ORDER BY s.name
    `).all(subjectId) as Student[];
  },
  getSubjectsForStudent(studentId) {
    return sqlite.prepare(`
      SELECT sub.* FROM subjects sub
      JOIN enrollments e ON e.subject_id = sub.id
      WHERE e.student_id = ?
      ORDER BY sub.name
    `).all(studentId) as Subject[];
  },
  countEnrolled(subjectId) {
    const row = sqlite.prepare("SELECT COUNT(*) as cnt FROM enrollments WHERE subject_id=?").get(subjectId) as any;
    return row?.cnt || 0;
  },

  // ── Attendance ────────────────────────────────────────────────────────────
  markAttendance(data) {
    sqlite.prepare(`
      INSERT INTO attendance_records (student_id, subject_id, date, status, method, confidence)
      VALUES (?,?,?,?,?,?)
      ON CONFLICT(student_id, subject_id, date) DO UPDATE SET
        status=excluded.status, method=excluded.method, confidence=excluded.confidence
    `).run(data.studentId, data.subjectId, data.date, data.status, data.method || "manual", data.confidence || 1.0);
  },
  getAttendanceForSubject(subjectId, date) {
    if (date) {
      return sqlite.prepare(`
        SELECT ar.*, s.name as student_name, s.student_id as roll
        FROM attendance_records ar
        JOIN students s ON s.id = ar.student_id
        WHERE ar.subject_id=? AND ar.date=?
        ORDER BY s.name
      `).all(subjectId, date) as any[];
    }
    return sqlite.prepare(`
      SELECT ar.*, s.name as student_name, s.student_id as roll
      FROM attendance_records ar
      JOIN students s ON s.id = ar.student_id
      WHERE ar.subject_id=?
      ORDER BY ar.date DESC, s.name
    `).all(subjectId) as any[];
  },
  getAttendanceForStudent(studentId) {
    return sqlite.prepare(`
      SELECT ar.*, sub.name as subject_name, sub.code as subject_code
      FROM attendance_records ar
      JOIN subjects sub ON sub.id = ar.subject_id
      WHERE ar.student_id=?
      ORDER BY ar.date DESC
    `).all(studentId) as any[];
  },
  getStats() {
    return {
      teachers: (sqlite.prepare("SELECT COUNT(*) as c FROM teachers").get() as any).c,
      students: (sqlite.prepare("SELECT COUNT(*) as c FROM students").get() as any).c,
      subjects: (sqlite.prepare("SELECT COUNT(*) as c FROM subjects").get() as any).c,
      records: (sqlite.prepare("SELECT COUNT(*) as c FROM attendance_records").get() as any).c,
    };
  },
};
