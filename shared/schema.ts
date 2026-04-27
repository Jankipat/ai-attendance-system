import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ── Teachers ──────────────────────────────────────────────────────────────────
export const teachers = sqliteTable("teachers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: text("created_at").default(""),
});

export const insertTeacherSchema = createInsertSchema(teachers).omit({ id: true, createdAt: true });
export type InsertTeacher = z.infer<typeof insertTeacherSchema>;
export type Teacher = typeof teachers.$inferSelect;

// ── Students ──────────────────────────────────────────────────────────────────
export const students = sqliteTable("students", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  studentId: text("student_id").notNull().unique(),
  email: text("email").default(""),
  voiceSample: text("voice_sample").default(""),
  enrolledAt: text("enrolled_at").default(""),
});

export const insertStudentSchema = createInsertSchema(students).omit({ id: true, enrolledAt: true });
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type Student = typeof students.$inferSelect;

// ── Subjects ──────────────────────────────────────────────────────────────────
export const subjects = sqliteTable("subjects", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  teacherId: integer("teacher_id").notNull(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  description: text("description").default(""),
  schedule: text("schedule").default(""),
  comments: text("comments").default("[]"),
  createdAt: text("created_at").default(""),
});

export const insertSubjectSchema = createInsertSchema(subjects).omit({ id: true, createdAt: true, comments: true });
export type InsertSubject = z.infer<typeof insertSubjectSchema>;
export type Subject = typeof subjects.$inferSelect;

// ── Enrollments ───────────────────────────────────────────────────────────────
export const enrollments = sqliteTable("enrollments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  studentId: integer("student_id").notNull(),
  subjectId: integer("subject_id").notNull(),
  enrolledAt: text("enrolled_at").default(""),
});

export const insertEnrollmentSchema = createInsertSchema(enrollments).omit({ id: true, enrolledAt: true });
export type InsertEnrollment = z.infer<typeof insertEnrollmentSchema>;
export type Enrollment = typeof enrollments.$inferSelect;

// ── Attendance Records ────────────────────────────────────────────────────────
export const attendanceRecords = sqliteTable("attendance_records", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  studentId: integer("student_id").notNull(),
  subjectId: integer("subject_id").notNull(),
  date: text("date").notNull(),
  status: text("status").notNull(), // present | absent | late
  method: text("method").default("manual"),
  confidence: real("confidence").default(1.0),
  markedAt: text("marked_at").default(""),
});

export const insertAttendanceSchema = createInsertSchema(attendanceRecords).omit({ id: true, markedAt: true });
export type InsertAttendance = z.infer<typeof insertAttendanceSchema>;
export type AttendanceRecord = typeof attendanceRecords.$inferSelect;
