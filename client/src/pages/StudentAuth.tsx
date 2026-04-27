import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { setToken } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Mic, LogIn, UserPlus, GraduationCap, Loader2 } from "lucide-react";

export default function StudentAuth() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // Login form state
  const [loginId, setLoginId] = useState("");
  const [loginPassphrase, setLoginPassphrase] = useState("");

  // Register form state
  const [regName, setRegName] = useState("");
  const [regId, setRegId] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassphrase, setRegPassphrase] = useState("");

  const loginMutation = useMutation({
    mutationFn: async (data: { studentId: string; voicePassphrase?: string }) => {
      const res = await apiRequest("POST", "/api/student/login", data);
      return res.json();
    },
    onSuccess: (data) => {
      if (data.token) {
        setToken(data.token, "student");
        toast({ title: "Welcome back!", description: `Logged in as ${data.student?.name}` });
        setLocation("/student-dashboard");
      } else {
        toast({ title: "Login failed", description: data.message || "Invalid credentials", variant: "destructive" });
      }
    },
    onError: () => {
      toast({ title: "Login failed", description: "Invalid student ID or passphrase", variant: "destructive" });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: { name: string; studentId: string; email: string; voicePassphrase?: string }) => {
      const res = await apiRequest("POST", "/api/student/register", data);
      return res.json();
    },
    onSuccess: (data) => {
      if (data.token) {
        setToken(data.token, "student");
        toast({ title: "Account created!", description: "Welcome to AI Attendance" });
        setLocation("/student-dashboard");
      } else {
        toast({ title: "Registration failed", description: data.message || "Could not create account", variant: "destructive" });
      }
    },
    onError: () => {
      toast({ title: "Registration failed", description: "Student ID may already exist", variant: "destructive" });
    },
  });

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <GraduationCap className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">AI Attendance</h1>
            <p className="text-xs text-muted-foreground">Student Portal</p>
          </div>
        </div>

        <Tabs defaultValue="login">
          <TabsList className="grid grid-cols-2 w-full mb-6">
            <TabsTrigger value="login" data-testid="tab-login">Sign In</TabsTrigger>
            <TabsTrigger value="register" data-testid="tab-register">Register</TabsTrigger>
          </TabsList>

          {/* LOGIN */}
          <TabsContent value="login">
            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center gap-2">
                  <LogIn className="w-5 h-5 text-primary" /> Student Login
                </CardTitle>
                <CardDescription>Enter your Student ID to access your dashboard</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-id">Student ID</Label>
                  <Input
                    id="login-id"
                    data-testid="input-student-id"
                    placeholder="e.g. STU001"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    className="bg-background border-border"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-pass" className="flex items-center gap-2">
                    <Mic className="w-4 h-4 text-primary" /> Voice Passphrase
                    <span className="text-xs text-muted-foreground ml-1">(optional)</span>
                  </Label>
                  <Input
                    id="login-pass"
                    data-testid="input-voice-passphrase"
                    placeholder="Your voice passphrase"
                    value={loginPassphrase}
                    onChange={(e) => setLoginPassphrase(e.target.value)}
                    className="bg-background border-border"
                  />
                  <p className="text-xs text-muted-foreground">Used for voice-based attendance verification</p>
                </div>
                <Button
                  data-testid="button-student-login"
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                  disabled={!loginId || loginMutation.isPending}
                  onClick={() => loginMutation.mutate({ studentId: loginId, voicePassphrase: loginPassphrase || undefined })}
                >
                  {loginMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Sign In
                </Button>

                <div className="mt-4 p-3 rounded-lg bg-muted/30 border border-border text-xs text-muted-foreground">
                  <strong className="text-foreground">Demo accounts:</strong><br />
                  STU001 – Alice Johnson<br />
                  STU002 – Bob Kumar<br />
                  STU003 – Carol Chen
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* REGISTER */}
          <TabsContent value="register">
            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-primary" /> Create Account
                </CardTitle>
                <CardDescription>Register as a new student</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reg-name">Full Name</Label>
                  <Input
                    id="reg-name"
                    data-testid="input-reg-name"
                    placeholder="Your full name"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    className="bg-background border-border"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-id">Student ID</Label>
                  <Input
                    id="reg-id"
                    data-testid="input-reg-id"
                    placeholder="e.g. STU099"
                    value={regId}
                    onChange={(e) => setRegId(e.target.value)}
                    className="bg-background border-border"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-email">Email</Label>
                  <Input
                    id="reg-email"
                    data-testid="input-reg-email"
                    type="email"
                    placeholder="student@university.edu"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="bg-background border-border"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-pass" className="flex items-center gap-2">
                    <Mic className="w-4 h-4 text-primary" /> Voice Passphrase
                    <span className="text-xs text-muted-foreground ml-1">(optional)</span>
                  </Label>
                  <Input
                    id="reg-pass"
                    data-testid="input-reg-passphrase"
                    placeholder="A short memorable phrase"
                    value={regPassphrase}
                    onChange={(e) => setRegPassphrase(e.target.value)}
                    className="bg-background border-border"
                  />
                  <p className="text-xs text-muted-foreground">Set this for voice attendance. Example: "my voice is my key"</p>
                </div>
                <Button
                  data-testid="button-student-register"
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                  disabled={!regName || !regId || !regEmail || registerMutation.isPending}
                  onClick={() => registerMutation.mutate({ name: regName, studentId: regId, email: regEmail, voicePassphrase: regPassphrase || undefined })}
                >
                  {registerMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Create Account
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
