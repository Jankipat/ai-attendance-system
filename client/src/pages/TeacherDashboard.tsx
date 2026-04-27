import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { getToken, clearToken } from "@/lib/auth";
import { useLocation } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  BookOpen, Users, ClipboardList, BarChart3, Plus, QrCode, Link2,
  LogOut, CheckCircle, XCircle, Clock, Download, Mic, Loader2, Trash2
} from "lucide-react";
import type { Subject, Student, AttendanceRecord } from "@shared/schema";

function authHeaders() {
  const token = getToken();
  return { Authorization: `Bearer ${token}` };
}

// ─── My Subjects Tab ────────────────────────────────────────────────────────
function MySubjectsTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [commentText, setCommentText] = useState<Record<number, string>>({});
  const [showQr, setShowQr] = useState<number | null>(null);

  const { data: subjects = [], isLoading } = useQuery<Subject[]>({
    queryKey: ["/api/subjects"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/subjects");
      return res.json();
    },
  });

  const createSubject = useMutation({
    mutationFn: async (data: { name: string; code: string; description?: string }) => {
      const res = await apiRequest("POST", "/api/subjects", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/subjects"] });
      setNewName(""); setNewCode(""); setNewDesc("");
      toast({ title: "Subject created!" });
    },
    onError: () => toast({ title: "Failed", description: "Code may already exist", variant: "destructive" }),
  });

  const addComment = useMutation({
    mutationFn: async ({ id, comment }: { id: number; comment: string }) => {
      const res = await apiRequest("POST", `/api/subjects/${id}/comment`, { comment });
      return res.json();
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["/api/subjects"] });
      setCommentText(p => ({ ...p, [vars.id]: "" }));
      toast({ title: "Comment added" });
    },
  });

  const enrollLink = (code: string) => `${window.location.origin}${window.location.pathname}#/enroll?code=${code}`;

  return (
    <div className="space-y-6">
      {/* Create Subject */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-foreground flex items-center gap-2 text-lg">
            <Plus className="w-5 h-5 text-primary" /> New Subject
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input data-testid="input-subject-name" placeholder="Subject Name" value={newName} onChange={e => setNewName(e.target.value)} className="bg-background border-border" />
            <Input data-testid="input-subject-code" placeholder="Code (e.g. CS301)" value={newCode} onChange={e => setNewCode(e.target.value.toUpperCase())} className="bg-background border-border" />
            <Input data-testid="input-subject-desc" placeholder="Description (optional)" value={newDesc} onChange={e => setNewDesc(e.target.value)} className="bg-background border-border" />
          </div>
          <Button data-testid="button-create-subject" className="mt-3 bg-primary hover:bg-primary/90 text-primary-foreground" disabled={!newName || !newCode || createSubject.isPending}
            onClick={() => createSubject.mutate({ name: newName, code: newCode, description: newDesc || undefined })}>
            {createSubject.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null} Create Subject
          </Button>
        </CardContent>
      </Card>

      {/* Subject Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1,2,3].map(i => <div key={i} className="h-40 rounded-xl bg-card animate-pulse" />)}
        </div>
      ) : subjects.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No subjects yet. Create your first subject above.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {subjects.map((s) => (
            <Card key={s.id} data-testid={`card-subject-${s.id}`} className="bg-card border-border">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-foreground text-base">{s.name}</CardTitle>
                    <Badge variant="outline" className="mt-1 text-primary border-primary/40">{s.code}</Badge>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary"
                      onClick={() => setShowQr(showQr === s.id ? null : s.id)}>
                      <QrCode className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary"
                      onClick={() => { navigator.clipboard?.writeText(enrollLink(s.code)); toast({ title: "Link copied!" }); }}>
                      <Link2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                {s.description && <CardDescription className="mt-1">{s.description}</CardDescription>}
              </CardHeader>
              <CardContent className="space-y-3">
                {showQr === s.id && (
                  <div className="p-3 bg-white rounded-lg text-center">
                    <p className="text-xs text-gray-500 mb-2">Scan to enroll in {s.code}</p>
                    <div className="font-mono text-xs break-all text-gray-700 border border-gray-200 rounded p-2">{enrollLink(s.code)}</div>
                  </div>
                )}
                <div className="text-xs text-muted-foreground">
                  Enrollment Link:
                  <span className="ml-1 font-mono text-primary break-all">{`#/enroll?code=${s.code}`}</span>
                </div>
                {/* Comments */}
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">Comments</p>
                  {s.comments && (s.comments as any[]).length > 0 ? (
                    <ul className="space-y-1 mb-2">
                      {(s.comments as any[]).map((c: any, i: number) => (
                        <li key={i} className="text-xs bg-muted/30 rounded px-2 py-1 text-foreground">
                          <span className="text-primary font-medium">{c.author || "Teacher"}:</span> {c.text || String(c)}
                        </li>
                      ))}
                    </ul>
                  ) : <p className="text-xs text-muted-foreground/60 mb-2">No comments yet</p>}
                  <div className="flex gap-2">
                    <Textarea placeholder="Add a comment..." rows={1} value={commentText[s.id] || ""}
                      onChange={e => setCommentText(p => ({ ...p, [s.id]: e.target.value }))}
                      className="text-xs resize-none bg-background border-border h-8 py-1.5" />
                    <Button size="sm" variant="outline" className="border-primary/40 text-primary hover:bg-primary/10 shrink-0"
                      disabled={!commentText[s.id]}
                      onClick={() => addComment.mutate({ id: s.id, comment: commentText[s.id] })}>Post</Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Take Attendance Tab ─────────────────────────────────────────────────────
function TakeAttendanceTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedSubject, setSelectedSubject] = useState<string>("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [attendance, setAttendance] = useState<Record<number, "present" | "absent" | "late">>({});

  const { data: subjects = [] } = useQuery<Subject[]>({
    queryKey: ["/api/subjects"],
    queryFn: async () => (await apiRequest("GET", "/api/subjects")).json(),
  });

  const { data: students = [], isLoading: loadingStudents } = useQuery<Student[]>({
    queryKey: ["/api/subjects", selectedSubject, "students"],
    queryFn: async () => (await apiRequest("GET", `/api/subjects/${selectedSubject}/students`)).json(),
    enabled: !!selectedSubject,
  });

  const markAll = (status: "present" | "absent" | "late") => {
    const next: Record<number, "present" | "absent" | "late"> = {};
    students.forEach(s => { next[s.id] = status; });
    setAttendance(next);
  };

  const submitMutation = useMutation({
    mutationFn: async () => {
      const records = Object.entries(attendance).map(([studentId, status]) => ({
        studentId: parseInt(studentId), subjectId: parseInt(selectedSubject), date, status,
      }));
      const res = await apiRequest("POST", "/api/attendance", { records });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/attendance"] });
      toast({ title: "Attendance saved!", description: `${Object.keys(attendance).length} records saved` });
      setAttendance({});
    },
    onError: () => toast({ title: "Failed to save", variant: "destructive" }),
  });

  const statusColor = (s: "present" | "absent" | "late") => ({
    present: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40",
    absent: "bg-red-500/20 text-red-400 border-red-500/40",
    late: "bg-amber-500/20 text-amber-400 border-amber-500/40",
  }[s]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Subject</Label>
          <Select value={selectedSubject} onValueChange={setSelectedSubject}>
            <SelectTrigger data-testid="select-attendance-subject" className="bg-background border-border">
              <SelectValue placeholder="Select subject" />
            </SelectTrigger>
            <SelectContent>
              {subjects.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name} ({s.code})</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Date</Label>
          <Input data-testid="input-attendance-date" type="date" value={date} onChange={e => setDate(e.target.value)} className="bg-background border-border" />
        </div>
      </div>

      {selectedSubject && (
        <>
          <div className="flex items-center gap-2 flex-wrap">
            <Button size="sm" variant="outline" className="border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10" onClick={() => markAll("present")}>
              <CheckCircle className="w-3 h-3 mr-1" /> All Present
            </Button>
            <Button size="sm" variant="outline" className="border-red-500/40 text-red-400 hover:bg-red-500/10" onClick={() => markAll("absent")}>
              <XCircle className="w-3 h-3 mr-1" /> All Absent
            </Button>
            <Button size="sm" variant="outline" className="border-amber-500/40 text-amber-400 hover:bg-amber-500/10" onClick={() => markAll("late")}>
              <Clock className="w-3 h-3 mr-1" /> All Late
            </Button>
          </div>

          {loadingStudents ? (
            <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-14 rounded bg-card animate-pulse" />)}</div>
          ) : students.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">No students enrolled in this subject</div>
          ) : (
            <div className="space-y-2">
              {students.map(student => (
                <div key={student.id} data-testid={`row-attendance-${student.id}`}
                  className="flex items-center justify-between p-3 rounded-lg bg-card border border-border">
                  <div>
                    <p className="text-sm font-medium text-foreground">{student.name}</p>
                    <p className="text-xs text-muted-foreground">{student.studentId}</p>
                  </div>
                  <div className="flex gap-2">
                    {(["present", "absent", "late"] as const).map(status => (
                      <button key={status}
                        data-testid={`button-${status}-${student.id}`}
                        onClick={() => setAttendance(p => ({ ...p, [student.id]: status }))}
                        className={`text-xs px-3 py-1 rounded-full border capitalize transition-all ${
                          attendance[student.id] === status
                            ? statusColor(status)
                            : "border-border text-muted-foreground hover:border-primary/40"
                        }`}>
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {students.length > 0 && (
            <Button data-testid="button-submit-attendance"
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
              disabled={Object.keys(attendance).length === 0 || submitMutation.isPending}
              onClick={() => submitMutation.mutate()}>
              {submitMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Save Attendance ({Object.keys(attendance).length}/{students.length} marked)
            </Button>
          )}
        </>
      )}
    </div>
  );
}

// ─── View Records Tab ────────────────────────────────────────────────────────
function ViewRecordsTab() {
  const [selectedSubject, setSelectedSubject] = useState<string>("");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const { data: subjects = [] } = useQuery<Subject[]>({
    queryKey: ["/api/subjects"],
    queryFn: async () => (await apiRequest("GET", "/api/subjects")).json(),
  });

  const { data: records = [], isLoading } = useQuery<AttendanceRecord[]>({
    queryKey: ["/api/attendance", selectedSubject],
    queryFn: async () => (await apiRequest("GET", `/api/attendance/${selectedSubject}`)).json(),
    enabled: !!selectedSubject,
  });

  const filtered = filterStatus === "all" ? records : records.filter(r => r.status === filterStatus);

  const exportCsv = () => {
    const header = "Student,Student ID,Date,Status\n";
    const rows = filtered.map(r => `${(r as any).studentName || ""},${r.studentId},${r.date},${r.status}`).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "attendance.csv"; a.click();
  };

  const statusCounts = records.reduce((acc: Record<string, number>, r) => {
    acc[r.status] = (acc[r.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Select value={selectedSubject} onValueChange={setSelectedSubject}>
          <SelectTrigger data-testid="select-records-subject" className="w-48 bg-background border-border">
            <SelectValue placeholder="Select subject" />
          </SelectTrigger>
          <SelectContent>
            {subjects.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-36 bg-background border-border">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="present">Present</SelectItem>
            <SelectItem value="absent">Absent</SelectItem>
            <SelectItem value="late">Late</SelectItem>
          </SelectContent>
        </Select>
        {selectedSubject && records.length > 0 && (
          <Button size="sm" variant="outline" className="border-border text-muted-foreground hover:text-foreground ml-auto" onClick={exportCsv}>
            <Download className="w-4 h-4 mr-1" /> Export CSV
          </Button>
        )}
      </div>

      {selectedSubject && records.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Present", count: statusCounts["present"] || 0, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/30" },
            { label: "Absent", count: statusCounts["absent"] || 0, color: "text-red-400", bg: "bg-red-500/10 border-red-500/30" },
            { label: "Late", count: statusCounts["late"] || 0, color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/30" },
          ].map(stat => (
            <Card key={stat.label} className={`border ${stat.bg}`}>
              <CardContent className="p-3 text-center">
                <p className={`text-2xl font-bold ${stat.color}`}>{stat.count}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
                {records.length > 0 && (
                  <Progress value={Math.round(stat.count / records.length * 100)} className="h-1 mt-1" />
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!selectedSubject ? (
        <div className="text-center py-16 text-muted-foreground">
          <BarChart3 className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>Select a subject to view attendance records</p>
        </div>
      ) : isLoading ? (
        <div className="space-y-2">{[1,2,3,4].map(i => <div key={i} className="h-10 rounded bg-card animate-pulse" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground">No records found</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/30">
              <tr>
                <th className="text-left px-4 py-3 text-muted-foreground font-medium">Student</th>
                <th className="text-left px-4 py-3 text-muted-foreground font-medium">Date</th>
                <th className="text-left px-4 py-3 text-muted-foreground font-medium">Status</th>
                <th className="text-left px-4 py-3 text-muted-foreground font-medium">Method</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r, i) => (
                <tr key={r.id} data-testid={`row-record-${r.id}`}
                  className={`border-t border-border ${i % 2 === 0 ? "" : "bg-muted/10"}`}>
                  <td className="px-4 py-2.5"><p className="text-sm text-foreground">{(r as any).studentName || ""}</p><p className="font-mono text-xs text-muted-foreground">{r.studentId}</p></td>
                  <td className="px-4 py-2.5 text-muted-foreground">{r.date}</td>
                  <td className="px-4 py-2.5">
                    <span className={`text-xs px-2 py-0.5 rounded-full border capitalize ${
                      r.status === "present" ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40" :
                      r.status === "absent" ? "bg-red-500/20 text-red-400 border-red-500/40" :
                      "bg-amber-500/20 text-amber-400 border-amber-500/40"
                    }`}>{r.status}</span>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground capitalize">{r.method || "manual"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Students Tab ────────────────────────────────────────────────────────────
function StudentsTab() {
  const [selectedSubject, setSelectedSubject] = useState<string>("");

  const { data: subjects = [] } = useQuery<Subject[]>({
    queryKey: ["/api/subjects"],
    queryFn: async () => (await apiRequest("GET", "/api/subjects")).json(),
  });

  const { data: students = [], isLoading } = useQuery<Student[]>({
    queryKey: ["/api/subjects", selectedSubject, "students"],
    queryFn: async () => (await apiRequest("GET", `/api/subjects/${selectedSubject}/students`)).json(),
    enabled: !!selectedSubject,
  });

  return (
    <div className="space-y-5">
      <Select value={selectedSubject} onValueChange={setSelectedSubject}>
        <SelectTrigger data-testid="select-students-subject" className="w-64 bg-background border-border">
          <SelectValue placeholder="Select a subject" />
        </SelectTrigger>
        <SelectContent>
          {subjects.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name} ({s.code})</SelectItem>)}
        </SelectContent>
      </Select>

      {!selectedSubject ? (
        <div className="text-center py-16 text-muted-foreground">
          <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>Select a subject to view enrolled students</p>
        </div>
      ) : isLoading ? (
        <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-14 rounded bg-card animate-pulse" />)}</div>
      ) : students.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground">No students enrolled yet</div>
      ) : (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">{students.length} student{students.length !== 1 ? "s" : ""} enrolled</p>
          {students.map((student, i) => (
            <div key={student.id} data-testid={`row-student-${student.id}`}
              className="flex items-center justify-between p-3 rounded-lg bg-card border border-border">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold text-sm">
                  {student.name.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{student.name}</p>
                  <p className="text-xs text-muted-foreground font-mono">{student.studentId} · {student.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {student.voicePassphrase ? (
                  <Badge variant="outline" className="text-xs text-emerald-400 border-emerald-500/40">
                    <Mic className="w-3 h-3 mr-1" /> Voice Set
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-xs text-muted-foreground border-border">
                    No Voice
                  </Badge>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main Dashboard ──────────────────────────────────────────────────────────
export default function TeacherDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  useEffect(() => {
    if (!getToken()) setLocation("/teacher-auth");
  }, []);

  const handleLogout = () => {
    clearToken();
    toast({ title: "Logged out" });
    setLocation("/teacher-auth");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-semibold text-foreground">Teacher Dashboard</span>
          </div>
          <Button data-testid="button-logout" variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" /> Logout
          </Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <Tabs defaultValue="subjects">
          <TabsList className="grid grid-cols-4 w-full mb-8 bg-card border border-border">
            <TabsTrigger value="subjects" data-testid="tab-subjects" className="flex items-center gap-1.5">
              <BookOpen className="w-4 h-4" /> <span className="hidden sm:inline">My Subjects</span>
            </TabsTrigger>
            <TabsTrigger value="attendance" data-testid="tab-attendance" className="flex items-center gap-1.5">
              <ClipboardList className="w-4 h-4" /> <span className="hidden sm:inline">Take Attendance</span>
            </TabsTrigger>
            <TabsTrigger value="records" data-testid="tab-records" className="flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4" /> <span className="hidden sm:inline">View Records</span>
            </TabsTrigger>
            <TabsTrigger value="students" data-testid="tab-students" className="flex items-center gap-1.5">
              <Users className="w-4 h-4" /> <span className="hidden sm:inline">Students</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="subjects"><MySubjectsTab /></TabsContent>
          <TabsContent value="attendance"><TakeAttendanceTab /></TabsContent>
          <TabsContent value="records"><ViewRecordsTab /></TabsContent>
          <TabsContent value="students"><StudentsTab /></TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
