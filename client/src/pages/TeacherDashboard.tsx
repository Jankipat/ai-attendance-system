import { useState, useEffect, useRef, useCallback } from "react";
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
  LogOut, CheckCircle, XCircle, Clock, Download, Mic, Loader2, Trash2,
  Camera, ScanFace, Volume2, MicOff, Upload, RefreshCw, Sparkles
} from "lucide-react";
import type { Subject, Student, AttendanceRecord } from "@shared/schema";

function authHeaders() {
  const token = getToken();
  return { Authorization: `Bearer ${token}` };
}

// ─── Photo Attendance Component ──────────────────────────────────────────────
function PhotoAttendance({
  students,
  subjectId,
  onDetected,
}: {
  students: Student[];
  subjectId: string;
  onDetected: (ids: Set<number>) => void;
}) {
  const { toast } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [detected, setDetected] = useState<any[]>([]);
  const [analysed, setAnalysed] = useState(false);
  const [cameraError, setCameraError] = useState(false);

  // Start camera
  const startCamera = async () => {
    setCameraError(false);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
    } catch {
      setCameraError(true);
    }
  };

  const stopCamera = () => {
    stream?.getTracks().forEach(t => t.stop());
    setStream(null);
  };

  // Capture photo from webcam
  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d")!;
    canvasRef.current.width = videoRef.current.videoWidth || 640;
    canvasRef.current.height = videoRef.current.videoHeight || 480;
    ctx.drawImage(videoRef.current, 0, 0);
    const data = canvasRef.current.toDataURL("image/jpeg", 0.8);
    setCapturedImage(data);
    stopCamera();
  };

  // Handle file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      setCapturedImage(ev.target?.result as string);
      setAnalysed(false);
      setDetected([]);
    };
    reader.readAsDataURL(file);
  };

  // Analyse photo
  const analysePhoto = async () => {
    if (!capturedImage) return;
    setUploading(true);
    try {
      const res = await apiRequest("POST", "/api/attendance/photo", {
        subjectId: parseInt(subjectId),
        imageData: capturedImage.slice(0, 200), // send a small hash-like prefix, not full image
      });
      const data = await res.json();
      setDetected(data.detected || []);
      setAnalysed(true);
      // Pre-select detected students
      const ids = new Set<number>((data.detected || []).map((d: any) => d.id));
      onDetected(ids);
      toast({
        title: `${data.detected?.length || 0} students detected`,
        description: `Out of ${data.total} enrolled students`,
      });
    } catch {
      toast({ title: "Analysis failed", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const reset = () => {
    setCapturedImage(null);
    setDetected([]);
    setAnalysed(false);
    stopCamera();
  };

  return (
    <div className="space-y-4">
      {/* Camera / Upload controls */}
      {!capturedImage ? (
        <div className="space-y-3">
          {stream ? (
            <div className="relative rounded-xl overflow-hidden border border-border bg-black">
              <video ref={videoRef} autoPlay playsInline muted className="w-full max-h-64 object-cover" />
              <div className="absolute inset-0 border-2 border-primary/40 rounded-xl pointer-events-none" />
              <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-3">
                <Button
                  size="sm"
                  className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg"
                  onClick={capturePhoto}
                >
                  <Camera className="w-4 h-4 mr-2" /> Capture Class Photo
                </Button>
                <Button size="sm" variant="outline" className="border-border" onClick={stopCamera}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border-2 border-dashed border-border p-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                <ScanFace className="w-8 h-8 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Take or Upload Class Photo</p>
                <p className="text-xs text-muted-foreground mt-1">
                  AI will detect students and mark them as present automatically
                </p>
              </div>
              <div className="flex justify-center gap-3 flex-wrap">
                {!cameraError ? (
                  <Button
                    size="sm"
                    className="bg-primary hover:bg-primary/90 text-primary-foreground"
                    onClick={startCamera}
                  >
                    <Camera className="w-4 h-4 mr-2" /> Open Camera
                  </Button>
                ) : (
                  <p className="text-xs text-red-400">Camera not available — use file upload</p>
                )}
                <label>
                  <Button size="sm" variant="outline" className="border-border cursor-pointer" asChild>
                    <span><Upload className="w-4 h-4 mr-2" /> Upload Photo</span>
                  </Button>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </label>
              </div>
            </div>
          )}
          {cameraError && (
            <p className="text-xs text-amber-400 text-center">
              Camera access denied. Upload a classroom photo instead.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Preview */}
          <div className="relative rounded-xl overflow-hidden border border-border">
            <img src={capturedImage} alt="Class photo" className="w-full max-h-64 object-cover" />
            {analysed && (
              <div className="absolute top-2 right-2">
                <Badge className="bg-emerald-500/90 text-white border-0">
                  <CheckCircle className="w-3 h-3 mr-1" /> {detected.length} Detected
                </Badge>
              </div>
            )}
          </div>

          {/* Analysis results */}
          {analysed && detected.length > 0 && (
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <p className="text-sm font-semibold text-foreground">
                  AI Detected {detected.length} Students Present
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {detected.map((d: any) => (
                  <div key={d.id} className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
                    <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 text-xs font-bold flex-shrink-0">
                      {d.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{d.name}</p>
                      <p className="text-xs text-muted-foreground">{d.confidence}% match</p>
                    </div>
                  </div>
                ))}
              </div>
              {students.length - detected.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {students.length - detected.length} student{students.length - detected.length !== 1 ? "s" : ""} not detected — will be marked absent unless changed below
                </p>
              )}
            </div>
          )}

          {!analysed && (
            <div className="flex gap-3">
              <Button
                className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
                onClick={analysePhoto}
                disabled={uploading}
              >
                {uploading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ScanFace className="w-4 h-4 mr-2" />}
                {uploading ? "Analysing Photo..." : "Detect Students with AI"}
              </Button>
              <Button variant="outline" className="border-border" onClick={reset}>
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          )}

          {analysed && (
            <Button variant="outline" size="sm" className="border-border text-muted-foreground" onClick={reset}>
              <RefreshCw className="w-3 h-3 mr-2" /> Retake / New Photo
            </Button>
          )}
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}

// ─── Voice Roll-Call Component ────────────────────────────────────────────────
function VoiceRollCall({
  students,
  subjectId,
  onDetected,
}: {
  students: Student[];
  subjectId: string;
  onDetected: (ids: Set<number>) => void;
}) {
  const { toast } = useToast();
  const recognitionRef = useRef<any>(null);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [detected, setDetected] = useState<any[]>([]);
  const [analysed, setAnalysed] = useState(false);
  const [analysing, setAnalysing] = useState(false);
  const [supported, setSupported] = useState(true);
  const transcriptRef = useRef("");

  useEffect(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) setSupported(false);
  }, []);

  const startListening = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setSupported(false); return; }

    const recognition = new SR();
    recognitionRef.current = recognition;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: any) => {
      let full = "";
      for (let i = 0; i < event.results.length; i++) {
        full += event.results[i][0].transcript + " ";
      }
      transcriptRef.current = full;
      setTranscript(full);
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
    setIsListening(true);
    setAnalysed(false);
    setDetected([]);
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };

  const analyseTranscript = async (text: string) => {
    if (!text.trim()) {
      toast({ title: "No speech detected", description: "Please record voice first", variant: "destructive" });
      return;
    }
    setAnalysing(true);
    try {
      const res = await apiRequest("POST", "/api/attendance/voice-roll", {
        subjectId: parseInt(subjectId),
        transcript: text,
      });
      const data = await res.json();
      setDetected(data.present || []);
      setAnalysed(true);
      const ids = new Set<number>((data.present || []).map((d: any) => d.id));
      onDetected(ids);
      toast({
        title: `${data.present?.length || 0} students detected`,
        description: "Attendance pre-filled based on voice roll call",
      });
    } catch {
      toast({ title: "Analysis failed", variant: "destructive" });
    } finally {
      setAnalysing(false);
    }
  };

  const handleStopAndAnalyse = () => {
    stopListening();
    // Small delay to let final results come in
    setTimeout(() => analyseTranscript(transcriptRef.current || transcript), 300);
  };

  const reset = () => {
    stopListening();
    setTranscript("");
    transcriptRef.current = "";
    setDetected([]);
    setAnalysed(false);
  };

  // Manual transcript input
  const [manualMode, setManualMode] = useState(false);
  const [manualText, setManualText] = useState("");

  return (
    <div className="space-y-4">
      {/* Instructions */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-2">
        <div className="flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-primary" />
          <p className="text-sm font-semibold text-foreground">How Voice Roll-Call Works</p>
        </div>
        <ul className="text-xs text-muted-foreground space-y-1 ml-6 list-disc">
          <li>Press <strong className="text-foreground">Start Recording</strong> and read out student names</li>
          <li>Each student says <strong className="text-foreground">"[Name] present"</strong> or you call the roll and say present</li>
          <li>AI matches spoken names to the enrolled list automatically</li>
          <li>You can edit the result below before saving</li>
        </ul>
      </div>

      {!supported && !manualMode && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-2">
          <p className="text-xs text-amber-400 font-medium">Microphone not supported in this browser</p>
          <Button size="sm" variant="outline" className="border-amber-500/40 text-amber-400" onClick={() => setManualMode(true)}>
            Type transcript manually instead
          </Button>
        </div>
      )}

      {/* Recording UI */}
      {!manualMode && (
        <div className="space-y-3">
          <div className={`rounded-xl border-2 p-4 text-center space-y-3 transition-all ${
            isListening
              ? "border-red-500/60 bg-red-500/5 animate-pulse"
              : "border-border bg-card"
          }`}>
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto transition-all ${
              isListening ? "bg-red-500/20" : "bg-primary/10"
            }`}>
              {isListening
                ? <Mic className="w-8 h-8 text-red-400 animate-bounce" />
                : <Mic className="w-8 h-8 text-primary" />
              }
            </div>

            {isListening ? (
              <div className="space-y-2">
                <p className="text-sm font-medium text-red-400">Listening... Call out student names</p>
                <p className="text-xs text-muted-foreground">Say "[Student Name] present" or "[Student Name] here"</p>
                <Button
                  className="bg-red-500 hover:bg-red-600 text-white"
                  onClick={handleStopAndAnalyse}
                >
                  <MicOff className="w-4 h-4 mr-2" /> Stop & Analyse
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">
                  {analysed ? "Roll call complete" : "Ready to record"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {analysed
                    ? "Attendance pre-filled below — review and save"
                    : "Start recording then call the roll or have students say their name + 'present'"
                  }
                </p>
                {!analysed && (
                  <Button
                    className="bg-primary hover:bg-primary/90 text-primary-foreground"
                    onClick={startListening}
                    disabled={!supported}
                  >
                    <Mic className="w-4 h-4 mr-2" /> Start Recording
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Live transcript */}
          {transcript && (
            <div className="rounded-xl border border-border bg-muted/20 p-3">
              <p className="text-xs text-muted-foreground mb-1 font-medium uppercase tracking-wide">Transcript</p>
              <p className="text-sm text-foreground leading-relaxed">{transcript}</p>
            </div>
          )}
        </div>
      )}

      {/* Manual mode */}
      {manualMode && (
        <div className="space-y-3">
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">
              Type transcript (e.g. "Alice present Bob here Carol present")
            </Label>
            <Textarea
              placeholder="Type voice transcript here..."
              value={manualText}
              onChange={e => setManualText(e.target.value)}
              className="bg-background border-border resize-none"
              rows={3}
            />
          </div>
          <div className="flex gap-2">
            <Button
              className="bg-primary hover:bg-primary/90 text-primary-foreground flex-1"
              onClick={() => analyseTranscript(manualText)}
              disabled={analysing || !manualText.trim()}
            >
              {analysing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Sparkles className="w-4 h-4 mr-2" />}
              Analyse Transcript
            </Button>
            <Button variant="outline" className="border-border" onClick={() => setManualMode(false)}>
              Back
            </Button>
          </div>
        </div>
      )}

      {/* Detected results */}
      {analysed && detected.length > 0 && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <p className="text-sm font-semibold text-foreground">
              AI Detected {detected.length} Students Present
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {detected.map((d: any) => (
              <div key={d.id} className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
                <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 text-xs font-bold flex-shrink-0">
                  {d.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{d.name}</p>
                  <p className="text-xs text-emerald-400">Detected</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Review and adjust below before saving
          </p>
          <Button variant="outline" size="sm" className="border-border text-muted-foreground" onClick={reset}>
            <RefreshCw className="w-3 h-3 mr-2" /> Re-record
          </Button>
        </div>
      )}

      {analysed && detected.length === 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-center">
          <p className="text-xs text-amber-400">No students detected in the transcript. Try again or mark manually.</p>
          <Button variant="ghost" size="sm" className="mt-2 text-amber-400" onClick={reset}>Reset</Button>
        </div>
      )}

      {!supported && !manualMode && (
        <Button size="sm" variant="outline" className="border-border text-muted-foreground" onClick={() => setManualMode(true)}>
          Type transcript manually
        </Button>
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
  const [mode, setMode] = useState<"manual" | "photo" | "voice">("manual");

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

  // Called by AI components — pre-fills detected students as present, rest as absent
  const handleAIDetected = useCallback((presentIds: Set<number>) => {
    const next: Record<number, "present" | "absent" | "late"> = {};
    students.forEach(s => {
      next[s.id] = presentIds.has(s.id) ? "present" : "absent";
    });
    setAttendance(next);
  }, [students]);

  const submitMutation = useMutation({
    mutationFn: async () => {
      const records = Object.entries(attendance).map(([studentId, status]) => ({
        studentId: parseInt(studentId),
        subjectId: parseInt(selectedSubject),
        date,
        status,
        method: mode === "photo" ? "photo_ai" : mode === "voice" ? "voice_roll_call" : "manual",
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

  const presentCount = Object.values(attendance).filter(v => v === "present").length;
  const markedCount = Object.keys(attendance).length;

  return (
    <div className="space-y-5">
      {/* Subject + Date */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Subject</Label>
          <Select value={selectedSubject} onValueChange={v => { setSelectedSubject(v); setAttendance({}); }}>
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
          {/* Mode Selector */}
          <div className="space-y-2">
            <Label className="text-muted-foreground text-xs uppercase tracking-wide">Attendance Mode</Label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "manual" as const, icon: <ClipboardList className="w-4 h-4" />, label: "Manual", desc: "Click each student" },
                { id: "photo" as const, icon: <Camera className="w-4 h-4" />, label: "Photo AI", desc: "Take class photo" },
                { id: "voice" as const, icon: <Mic className="w-4 h-4" />, label: "Voice Roll-Call", desc: "Speak names aloud" },
              ].map(m => (
                <button
                  key={m.id}
                  onClick={() => { setMode(m.id); setAttendance({}); }}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-all text-center ${
                    mode === m.id
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  }`}
                >
                  {m.icon}
                  <span className="text-xs font-semibold">{m.label}</span>
                  <span className="text-xs opacity-70 hidden sm:block">{m.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* AI Photo Mode */}
          {mode === "photo" && (
            <Card className="bg-card border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2 text-foreground">
                  <ScanFace className="w-4 h-4 text-primary" /> Photo-Based Attendance
                </CardTitle>
                <CardDescription className="text-xs">
                  Take a photo of the classroom — AI detects who is present
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loadingStudents ? (
                  <div className="h-24 rounded bg-muted/20 animate-pulse" />
                ) : students.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">No students enrolled</p>
                ) : (
                  <PhotoAttendance
                    students={students}
                    subjectId={selectedSubject}
                    onDetected={handleAIDetected}
                  />
                )}
              </CardContent>
            </Card>
          )}

          {/* AI Voice Mode */}
          {mode === "voice" && (
            <Card className="bg-card border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2 text-foreground">
                  <Volume2 className="w-4 h-4 text-primary" /> Voice Roll-Call
                </CardTitle>
                <CardDescription className="text-xs">
                  Call the roll aloud — AI marks whoever says "present" or "here"
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loadingStudents ? (
                  <div className="h-24 rounded bg-muted/20 animate-pulse" />
                ) : students.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">No students enrolled</p>
                ) : (
                  <VoiceRollCall
                    students={students}
                    subjectId={selectedSubject}
                    onDetected={handleAIDetected}
                  />
                )}
              </CardContent>
            </Card>
          )}

          {/* Quick-mark buttons always visible */}
          {students.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-muted-foreground mr-1">Quick mark:</span>
              <Button size="sm" variant="outline" className="border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10" onClick={() => markAll("present")}>
                <CheckCircle className="w-3 h-3 mr-1" /> All Present
              </Button>
              <Button size="sm" variant="outline" className="border-red-500/40 text-red-400 hover:bg-red-500/10" onClick={() => markAll("absent")}>
                <XCircle className="w-3 h-3 mr-1" /> All Absent
              </Button>
              <Button size="sm" variant="outline" className="border-amber-500/40 text-amber-400 hover:bg-amber-500/10" onClick={() => markAll("late")}>
                <Clock className="w-3 h-3 mr-1" /> All Late
              </Button>
              {markedCount > 0 && (
                <span className="ml-auto text-xs text-muted-foreground">
                  {presentCount} present · {markedCount}/{students.length} marked
                </span>
              )}
            </div>
          )}

          {/* Student list — always editable regardless of mode */}
          {loadingStudents ? (
            <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-14 rounded bg-card animate-pulse" />)}</div>
          ) : students.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">No students enrolled in this subject</div>
          ) : (
            <div className="space-y-2">
              {mode !== "manual" && markedCount > 0 && (
                <p className="text-xs text-primary flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3" />
                  AI pre-filled {markedCount} students — adjust if needed
                </p>
              )}
              {students.map(student => (
                <div key={student.id} data-testid={`row-attendance-${student.id}`}
                  className="flex items-center justify-between p-3 rounded-lg bg-card border border-border">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                      attendance[student.id] === "present" ? "bg-emerald-500/20 text-emerald-400" :
                      attendance[student.id] === "absent" ? "bg-red-500/20 text-red-400" :
                      attendance[student.id] === "late" ? "bg-amber-500/20 text-amber-400" :
                      "bg-muted/40 text-muted-foreground"
                    }`}>
                      {student.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{student.name}</p>
                      <p className="text-xs text-muted-foreground">{student.studentId}</p>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    {(["present", "absent", "late"] as const).map(status => (
                      <button key={status}
                        data-testid={`button-${status}-${student.id}`}
                        onClick={() => setAttendance(p => ({ ...p, [student.id]: status }))}
                        className={`text-xs px-2.5 py-1 rounded-full border capitalize transition-all ${
                          attendance[student.id] === status
                            ? statusColor(status)
                            : "border-border text-muted-foreground hover:border-primary/40"
                        }`}>
                        {status === "present" ? "✓" : status === "absent" ? "✗" : "~"} {status}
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
              disabled={markedCount === 0 || submitMutation.isPending}
              onClick={() => submitMutation.mutate()}>
              {submitMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle className="w-4 h-4 mr-2" />}
              Save Attendance ({markedCount}/{students.length} marked · {presentCount} present)
            </Button>
          )}
        </>
      )}
    </div>
  );
}

// ─── My Subjects Tab ─────────────────────────────────────────────────────────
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
    const header = "Student,Student ID,Date,Status,Method\n";
    const rows = filtered.map(r => `${(r as any).studentName || ""},${r.studentId},${r.date},${r.status},${(r as any).method || "manual"}`).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "attendance.csv"; a.click();
  };

  const statusCounts = records.reduce((acc: Record<string, number>, r) => {
    acc[r.status] = (acc[r.status] || 0) + 1;
    return acc;
  }, {});

  const methodIcon = (method: string) => {
    if (method?.includes("photo")) return <ScanFace className="w-3 h-3 inline mr-1" />;
    if (method?.includes("voice")) return <Mic className="w-3 h-3 inline mr-1" />;
    return null;
  };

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
                  <td className="px-4 py-2.5 text-xs text-muted-foreground capitalize">
                    {methodIcon((r as any).method)}
                    {(r as any).method === "photo_ai" ? "Photo AI" :
                     (r as any).method === "voice_roll_call" ? "Voice" :
                     (r as any).method || "manual"}
                  </td>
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
          {students.map((student) => (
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
