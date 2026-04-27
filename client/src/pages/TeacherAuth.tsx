import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { setAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { GraduationCap, Lock, Mail, User } from "lucide-react";

export default function TeacherAuth() {
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [regData, setRegData] = useState({ name: "", email: "", password: "", confirm: "" });

  const loginMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/teacher/login", loginData).then(r => r.json()),
    onSuccess: (data) => {
      if (data.error) return toast({ title: "Login failed", description: data.error, variant: "destructive" });
      setAuth(data.token, { ...data.teacher, role: "teacher", name: data.teacher.name });
      toast({ title: `Welcome back, ${data.teacher.name}!` });
      navigate("/teacher-dashboard");
    },
    onError: async (e: any) => {
      const msg = await e.response?.json().catch(() => ({ error: "Login failed" }));
      toast({ title: "Error", description: msg?.error || "Login failed", variant: "destructive" });
    },
  });

  const registerMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/teacher/register", { name: regData.name, email: regData.email, password: regData.password }).then(r => r.json()),
    onSuccess: (data) => {
      if (data.error) return toast({ title: "Registration failed", description: data.error, variant: "destructive" });
      toast({ title: "Account created!", description: "You can now log in." });
    },
    onError: async (e: any) => {
      const msg = await e.response?.json().catch(() => ({ error: "Registration failed" }));
      toast({ title: "Error", description: msg?.error || "Registration failed", variant: "destructive" });
    },
  });

  return (
    <div className="max-w-md mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <GraduationCap className="w-8 h-8 text-primary" />
        <div>
          <h1 className="font-display text-2xl font-bold">Teacher Portal</h1>
          <p className="text-muted-foreground text-sm">Manage subjects & attendance</p>
        </div>
      </div>

      <Tabs defaultValue="login">
        <TabsList className="w-full">
          <TabsTrigger value="login" className="flex-1">Sign In</TabsTrigger>
          <TabsTrigger value="register" className="flex-1">Register</TabsTrigger>
        </TabsList>

        <TabsContent value="login">
          <Card className="border-border">
            <CardHeader>
              <CardTitle className="text-lg">Welcome Back</CardTitle>
              <CardDescription>Sign in to your teacher account</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                  <Input className="pl-9" placeholder="teacher@demo.com" value={loginData.email}
                    onChange={e => setLoginData(p => ({ ...p, email: e.target.value }))} data-testid="input-email" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                  <Input className="pl-9" type="password" placeholder="demo1234" value={loginData.password}
                    onChange={e => setLoginData(p => ({ ...p, password: e.target.value }))}
                    onKeyDown={e => e.key === "Enter" && loginMutation.mutate()} data-testid="input-password" />
                </div>
              </div>
              <Button className="w-full bg-primary text-primary-foreground" onClick={() => loginMutation.mutate()}
                disabled={loginMutation.isPending} data-testid="button-login">
                {loginMutation.isPending ? "Signing in…" : "Sign In →"}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                Demo: <span className="text-primary">teacher@demo.com</span> / <span className="text-primary">demo1234</span>
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="register">
          <Card className="border-border">
            <CardHeader>
              <CardTitle className="text-lg">Create Account</CardTitle>
              <CardDescription>Register a new teacher account</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { label: "Full Name", key: "name", icon: User, placeholder: "Dr. Jane Smith", type: "text" },
                { label: "Email", key: "email", icon: Mail, placeholder: "teacher@school.edu", type: "email" },
                { label: "Password", key: "password", icon: Lock, placeholder: "Min. 6 characters", type: "password" },
                { label: "Confirm Password", key: "confirm", icon: Lock, placeholder: "Repeat password", type: "password" },
              ].map(f => (
                <div key={f.key} className="space-y-1.5">
                  <Label>{f.label}</Label>
                  <div className="relative">
                    <f.icon className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                    <Input className="pl-9" type={f.type} placeholder={f.placeholder}
                      value={(regData as any)[f.key]}
                      onChange={e => setRegData(p => ({ ...p, [f.key]: e.target.value }))}
                      data-testid={`input-reg-${f.key}`} />
                  </div>
                </div>
              ))}
              <Button className="w-full" variant="outline" onClick={() => {
                if (!regData.name || !regData.email || !regData.password) return toast({ title: "All fields required", variant: "destructive" });
                if (regData.password !== regData.confirm) return toast({ title: "Passwords don't match", variant: "destructive" });
                registerMutation.mutate();
              }} disabled={registerMutation.isPending} data-testid="button-register">
                {registerMutation.isPending ? "Creating…" : "Create Account"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
