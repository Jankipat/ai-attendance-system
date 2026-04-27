# AI Attendance System — Feature Overview

## 🎓 Complete Feature Set

This document describes all features implemented in this pull request.

---

## 🔐 Authentication System

### Teacher Authentication
- Secure registration and login via `/api/teacher/register` and `/api/teacher/login`
- Passwords hashed with **bcryptjs** (10 salt rounds)
- Session tokens issued as **JWT** (8-hour expiry, random 32-byte secret)
- Auth state stored in-memory (compatible with iframe/embedded deployments)

### Student Authentication
- Face recognition pipeline — accepts webcam capture or image upload
- Voice passphrase verification via `/api/voice-match`
- Student login at `/api/student/login` with `voicePassphrase` support

---

## 👨‍🏫 Teacher Dashboard

### Subjects Management
- Create new subjects with auto-generated unique enrollment codes
- Subject cards with color-coded icons and hover animations
- Leave inline comments on each subject card
- Shareable enrollment links + QR code generation

### Attendance Management
- Mark bulk attendance per subject (Present / Absent / Late)
- Date-picker for historical attendance entry
- View full records table with student name, date, and status badges

### Tabs
1. **Overview** — live stats (total students, subjects, attendance rate)
2. **Subjects** — manage all subjects, view enrolled students
3. **Attendance** — mark attendance with face/voice AI
4. **Records** — filterable table of all attendance entries

---

## 👨‍🎓 Student Dashboard

- Enrollment via QR code scan or direct link
- Per-subject attendance percentage with progress bars
- Full personal attendance history (date, subject, status)
- Face + voice re-verification on each login

---

## 🤖 AI / ML Features

| Feature | Description |
|---------|-------------|
| Face Recognition | Webcam + image upload pipeline |
| Voice Recognition | Passphrase matching via `/api/voice-match` |
| Attendance Prediction | Image-based presence detection |
| Voice Attendance | Voice-based attendance marking |

---

## 🎨 Design System

- **Theme**: Dark navy (`hsl(222, 47%, 7%)`) with teal primary (`#2DD4BF`)
- **Accent**: Indigo/purple (`hsl(234, 70%, 70%)`)
- **Components**: shadcn/ui + custom Tailwind overrides
- **Responsive**: Mobile-first layout, works on all screen sizes
- **Animations**: Hover scale, gradient shimmer, stat counters

---

## 🛠 API Endpoints

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/api/teacher/register` | None | Register teacher |
| POST | `/api/teacher/login` | None | Login, returns JWT |
| POST | `/api/student/login` | None | Student login w/ voice |
| POST | `/api/student/register` | None | Register student |
| GET | `/api/stats` | None | Public dashboard stats |
| GET/POST | `/api/subjects` | Teacher JWT | List / create subjects |
| POST | `/api/subjects/:id/comment` | Teacher JWT | Add comment |
| GET | `/api/subjects/:id/students` | Teacher JWT | Enrolled students |
| POST | `/api/enroll` | None | Enroll student by code |
| GET | `/api/subject-info/:code` | None | Subject info for enrollment page |
| POST | `/api/attendance` | Teacher JWT | Bulk mark attendance |
| GET | `/api/attendance/:subjectId` | Teacher JWT | View records |
| GET | `/api/my/subjects` | Student JWT | Student's subjects + % |
| GET | `/api/my/attendance` | Student JWT | Student attendance log |
| POST | `/api/voice-match` | None | Voice passphrase check |

---

## 🗄 Database Schema

```
teachers    — id, name, email, passwordHash, createdAt
students    — id, roll, name, email, faceData, voicePassphrase, createdAt
subjects    — id, code, name, teacherId, comments (JSON), createdAt
enrollments — id, studentId, subjectId, enrolledAt
attendance  — id, studentId, subjectId, date, status, markedBy, createdAt
```

---

## 🚀 Deployment

- **Live URL**: https://aiattendance.pplx.app
- **Platform**: pplx.app (Perplexity Computer)
- **Build**: Vite (frontend) + esbuild (backend) → single `dist/` output
- **Database**: SQLite (`data.db`) persisted across redeploys
