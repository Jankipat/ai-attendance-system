import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { clearToken, getToken } from "@/lib/auth";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { GraduationCap, BookOpen, CheckCircle, AlertTriangle, LogOut, Link2 } from "lucide-react";

interface SubjectWithAttendance {
  id: number;
  name: string;
  code: string;
  description?: string;
  total: number;
  present: number;
  percentage: number;
}

interface AttendanceLog {
  id: number;
  date: string;
  status: string;
  method: string;
  subjectName: string;
  subjectCode: string;
}

export default function StudentDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  useEffect(() => {
    if (!getToken()) setLocation("/student-auth");
  }, []);

  const { data: subjects = [], isLoading: loadingSubjects } = useQuery<SubjectWithAttendance[]>({
    queryKey: ["/api/my/subjects"],
    queryFn: async () => (await apiRequest("GET", "/api/my/subjects")).json(),
  });

  const { data: logs = [], isLoading: loadingLogs } = useQuery<AttendanceLog[]>({
    queryKey: ["/api/my/attendance"],
    queryFn: async () => (await apiRequest("GET", "/api/my/attendance")).json(),
  });

  const overallPresent = subjects.reduce((a, s) => a + s.present, 0);
  const overallTotal = subjects.reduce((a, s) => a + s.total, 0);
  const overallPct = overallTotal > 0 ? Math.round(overallPresent / overallTotal * 100) : 0;
  const atRiskCount = subjects.filter(s => s.percentage < 75 && s.total > 0).length;

  const handleLogout = () => {
    clearToken();
    toast({ title: "Logged out" });
    setLocation("/student-auth");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
              <GraduationCap className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-semibold text-foreground">Student Dashboard</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="border-border text-muted-foreground hover:text-primary hidden sm:flex"
              onClick={() => setLocation("/enroll")}>
              <Link2 className="w-4 h-4 mr-1" /> Enroll in Subject
            </Button>
            <Button data-testid="button-student-logout" variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" /> Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="bg-card border-border">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-primary">{subjects.length}</p>
              <p className="text-xs text-muted-foreground mt-1">Subjects Enrolled</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-foreground">{overallPresent}</p>
              <p className="text-xs text-muted-foreground mt-1">Classes Attended</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-4 text-center">
              <p className={`text-2xl font-bold ${overallPct >= 75 ? "text-emerald-400" : "text-red-400"}`}>{overallPct}%</p>
              <p className="text-xs text-muted-foreground mt-1">Overall Attendance</p>
            </CardContent>
          </Card>
          <Card className={`border ${atRiskCount > 0 ? "bg-red-500/10 border-red-500/30" : "bg-card border-border"}`}>
            <CardContent className="p-4 text-center">
              <p className={`text-2xl font-bold ${atRiskCount > 0 ? "text-red-400" : "text-emerald-400"}`}>{atRiskCount}</p>
              <p className="text-xs text-muted-foreground mt-1">At Risk Subjects</p>
            </CardContent>
          </Card>
        </div>

        {/* At Risk Alert */}
        {atRiskCount > 0 && (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/30">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-red-400">Attendance Warning</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                You are below 75% in {atRiskCount} subject{atRiskCount > 1 ? "s" : ""}. Contact your teacher or attend more classes to avoid issues.
              </p>
            </div>
          </div>
        )}

        {/* Subject Cards */}
        <section>
          <h2 className="text-base font-semibold text-foreground mb-4">My Subjects</h2>
          {loadingSubjects ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1,2,3].map(i => <div key={i} className="h-32 rounded-xl bg-card animate-pulse" />)}
            </div>
          ) : subjects.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-border rounded-xl text-muted-foreground">
              <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>No subjects enrolled yet.</p>
              <Button variant="outline" size="sm" className="mt-3 border-primary/40 text-primary hover:bg-primary/10"
                onClick={() => setLocation("/enroll")}>
                Enroll in a Subject
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {subjects.map(s => {
                const isAtRisk = s.percentage < 75 && s.total > 0;
                return (
                  <Card key={s.id} data-testid={`card-subject-${s.id}`}
                    className={`border ${isAtRisk ? "border-red-500/30 bg-red-500/5" : "border-border bg-card"}`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-foreground text-base">{s.name}</CardTitle>
                          <Badge variant="outline" className="mt-1 text-primary border-primary/40">{s.code}</Badge>
                        </div>
                        <div className="text-right">
                          <p className={`text-xl font-bold ${s.percentage >= 75 ? "text-emerald-400" : "text-red-400"}`}>
                            {s.percentage}%
                          </p>
                          <p className="text-xs text-muted-foreground">{s.present}/{s.total} classes</p>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pb-4">
                      <Progress
                        value={s.percentage}
                        className="h-2"
                      />
                      {isAtRisk && (
                        <p className="text-xs text-red-400 mt-2 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> Below 75% — at risk
                        </p>
                      )}
                      {s.percentage >= 75 && s.total > 0 && (
                        <p className="text-xs text-emerald-400 mt-2 flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" /> Good standing
                        </p>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        {/* Attendance Log Table */}
        <section>
          <h2 className="text-base font-semibold text-foreground mb-4">Attendance History</h2>
          {loadingLogs ? (
            <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-10 rounded bg-card animate-pulse" />)}</div>
          ) : logs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">No attendance records yet</div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead className="bg-muted/30">
                  <tr>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Subject</th>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Date</th>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Status</th>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Method</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log, i) => (
                    <tr key={log.id} data-testid={`row-log-${log.id}`}
                      className={`border-t border-border ${i % 2 === 0 ? "" : "bg-muted/10"}`}>
                      <td className="px-4 py-2.5">
                        <span className="text-foreground">{log.subjectName}</span>
                        <span className="text-xs text-muted-foreground ml-1">({log.subjectCode})</span>
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">{log.date}</td>
                      <td className="px-4 py-2.5">
                        <span className={`text-xs px-2 py-0.5 rounded-full border capitalize ${
                          log.status === "present" ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40" :
                          log.status === "absent" ? "bg-red-500/20 text-red-400 border-red-500/40" :
                          "bg-amber-500/20 text-amber-400 border-amber-500/40"
                        }`}>{log.status}</span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground capitalize">{log.method || "manual"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
