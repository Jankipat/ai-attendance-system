import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Link2, CheckCircle, Search, Loader2, ArrowLeft, BookOpen } from "lucide-react";

interface SubjectInfo {
  id: number;
  name: string;
  code: string;
  description?: string;
  teacherName: string;
  enrolledCount: number;
}

export default function Enroll() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // Read code from hash query params: /#/enroll?code=CS201
  const getCodeFromUrl = () => {
    const hash = window.location.hash; // e.g. #/enroll?code=CS201
    const qIndex = hash.indexOf("?");
    if (qIndex === -1) return "";
    const params = new URLSearchParams(hash.slice(qIndex + 1));
    return params.get("code") || "";
  };

  const [subjectCode, setSubjectCode] = useState(getCodeFromUrl);
  const [studentId, setStudentId] = useState("");
  const [enrolled, setEnrolled] = useState(false);

  const { data: subjectInfo, isLoading: searching, refetch: searchSubject, isError } = useQuery<SubjectInfo>({
    queryKey: ["/api/subject-info", subjectCode],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/subject-info/${subjectCode}`);
      if (!res.ok) throw new Error("Not found");
      return res.json();
    },
    enabled: false,
    retry: false,
  });

  // Auto-search if code came from URL
  useEffect(() => {
    if (subjectCode) {
      searchSubject();
    }
  }, []);

  const enrollMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/enroll", { code: subjectCode, studentId });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Enrollment failed");
      return data;
    },
    onSuccess: () => {
      setEnrolled(true);
      toast({ title: "Enrolled successfully!", description: `Welcome to ${subjectInfo?.name}` });
    },
    onError: (err: Error) => {
      toast({ title: "Enrollment failed", description: err.message, variant: "destructive" });
    },
  });

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-2">
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground p-0"
            onClick={() => setLocation("/")}>
            <ArrowLeft className="w-4 h-4 mr-1" /> Back
          </Button>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <Link2 className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">Quick Enrollment</h1>
            <p className="text-xs text-muted-foreground">Enroll in a subject using a code</p>
          </div>
        </div>

        {!enrolled ? (
          <>
            {/* Step 1: Find Subject */}
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-foreground text-base flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-primary/20 text-primary text-xs flex items-center justify-center font-bold">1</span>
                  Find Subject
                </CardTitle>
                <CardDescription>Enter the subject code given by your teacher</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-2">
                  <Input
                    data-testid="input-subject-code"
                    placeholder="e.g. CS201, ML301"
                    value={subjectCode}
                    onChange={e => setSubjectCode(e.target.value.toUpperCase())}
                    className="bg-background border-border font-mono"
                  />
                  <Button data-testid="button-search-subject"
                    className="bg-primary hover:bg-primary/90 text-primary-foreground shrink-0"
                    disabled={!subjectCode || searching}
                    onClick={() => searchSubject()}>
                    {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  </Button>
                </div>

                {isError && (
                  <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30">
                    <p className="text-sm text-red-400">Subject not found. Check the code and try again.</p>
                  </div>
                )}

                {subjectInfo && (
                  <div data-testid="card-subject-found" className="p-4 rounded-xl bg-primary/10 border border-primary/30 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-foreground">{subjectInfo.name}</p>
                        <Badge variant="outline" className="mt-1 text-primary border-primary/40">{subjectInfo.code}</Badge>
                      </div>
                      <BookOpen className="w-5 h-5 text-primary opacity-60" />
                    </div>
                    {subjectInfo.description && (
                      <p className="text-xs text-muted-foreground">{subjectInfo.description}</p>
                    )}
                    <div className="text-xs text-muted-foreground space-y-0.5">
                      <p>Teacher: <span className="text-foreground">{subjectInfo.teacherName}</span></p>
                      <p>Enrolled: <span className="text-foreground">{subjectInfo.enrolledCount} students</span></p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Step 2: Enter Student ID */}
            {subjectInfo && (
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="text-foreground text-base flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-primary/20 text-primary text-xs flex items-center justify-center font-bold">2</span>
                    Enter Your Student ID
                  </CardTitle>
                  <CardDescription>Your ID will be matched against registered students</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="student-id-input">Student ID</Label>
                    <Input
                      id="student-id-input"
                      data-testid="input-enroll-student-id"
                      placeholder="e.g. STU001"
                      value={studentId}
                      onChange={e => setStudentId(e.target.value.toUpperCase())}
                      className="bg-background border-border font-mono"
                    />
                    <p className="text-xs text-muted-foreground">
                      Don't have an account? <button className="text-primary underline underline-offset-2"
                        onClick={() => setLocation("/student-auth")}>Register here</button>
                    </p>
                  </div>
                  <Button
                    data-testid="button-enroll"
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                    disabled={!studentId || enrollMutation.isPending}
                    onClick={() => enrollMutation.mutate()}>
                    {enrollMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    Enroll in {subjectInfo.code}
                  </Button>
                </CardContent>
              </Card>
            )}
          </>
        ) : (
          /* Success state */
          <Card className="bg-emerald-500/10 border-emerald-500/30">
            <CardContent className="p-8 text-center space-y-4">
              <CheckCircle className="w-16 h-16 text-emerald-400 mx-auto" />
              <div>
                <h3 className="text-lg font-semibold text-foreground">Successfully Enrolled!</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  You are now enrolled in <strong className="text-foreground">{subjectInfo?.name}</strong>
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                  onClick={() => setLocation("/student-auth")}>
                  Go to Student Dashboard
                </Button>
                <Button variant="outline" className="w-full border-border" onClick={() => {
                  setEnrolled(false); setSubjectCode(""); setStudentId("");
                }}>
                  Enroll in Another Subject
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
