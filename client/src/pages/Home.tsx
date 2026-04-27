import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Scan, Mic, QrCode, BarChart3, Shield, Users, ArrowRight } from "lucide-react";

export default function Home() {
  const { data: stats } = useQuery({
    queryKey: ["/api/stats"],
    queryFn: () => apiRequest("GET", "/api/stats").then(r => r.json()),
  });

  const features = [
    {
      icon: Scan,
      label: "Face Recognition",
      desc: "ML-powered face detection marks students present from a class photo in seconds.",
      iconBg: "bg-primary/15",
      iconColor: "text-primary",
      border: "hover:border-primary/50",
      badge: "bg-primary/10 text-primary border-primary/20",
    },
    {
      icon: Mic,
      label: "Voice Verification",
      desc: "Students authenticate with a spoken passphrase for two-factor security.",
      iconBg: "bg-indigo-500/15",
      iconColor: "text-indigo-400",
      border: "hover:border-indigo-500/50",
      badge: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
    },
    {
      icon: QrCode,
      label: "QR Enrollment",
      desc: "Generate per-subject QR codes. Students scan once to enroll instantly.",
      iconBg: "bg-yellow-400/15",
      iconColor: "text-yellow-400",
      border: "hover:border-yellow-400/50",
      badge: "bg-yellow-400/10 text-yellow-400 border-yellow-400/20",
    },
    {
      icon: BarChart3,
      label: "Live Analytics",
      desc: "Daily trends, per-student attendance rates, and automatic at-risk alerts below 75%.",
      iconBg: "bg-emerald-500/15",
      iconColor: "text-emerald-400",
      border: "hover:border-emerald-500/50",
      badge: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    },
    {
      icon: Shield,
      label: "Secure Auth",
      desc: "bcrypt-hashed passwords with JWT session tokens and 8-hour expiry.",
      iconBg: "bg-red-500/15",
      iconColor: "text-red-400",
      border: "hover:border-red-500/50",
      badge: "bg-red-500/10 text-red-400 border-red-500/20",
    },
    {
      icon: Users,
      label: "Multi-Role Access",
      desc: "Separate Teacher and Student portals with full role-based access control.",
      iconBg: "bg-purple-500/15",
      iconColor: "text-purple-400",
      border: "hover:border-purple-500/50",
      badge: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    },
  ];

  return (
    <div className="space-y-12 max-w-6xl mx-auto px-4 py-8">

      {/* Hero */}
      <div className="relative rounded-2xl border border-border overflow-hidden bg-gradient-to-br from-card to-background p-10 md:p-16 text-center">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_top_right,hsl(174,60%,51%),transparent_60%),radial-gradient(ellipse_at_bottom_left,hsl(234,70%,70%),transparent_60%)]" />
        <div className="relative z-10 space-y-6">
          <div className="flex justify-center gap-2 flex-wrap">
            <Badge className="bg-primary/20 text-primary border-primary/30 px-3 py-1">Face Recognition</Badge>
            <Badge className="bg-indigo-500/20 text-indigo-400 border-indigo-500/30 px-3 py-1">Voice Auth</Badge>
            <Badge className="bg-yellow-400/20 text-yellow-400 border-yellow-400/30 px-3 py-1">QR Enrollment</Badge>
          </div>
          <h1 className="font-display text-4xl md:text-5xl font-bold text-foreground leading-tight">
            AI Attendance System
          </h1>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto leading-relaxed">
            Smart contactless attendance powered by Face Recognition &amp; Voice Verification.
            Zero paper. Zero manual roll-call.
          </p>
          <div className="flex gap-3 justify-center flex-wrap pt-2">
            <Link href="/teacher-auth">
              <Button size="lg" className="bg-primary text-primary-foreground font-semibold gap-2" data-testid="button-hero-teacher">
                Teacher Portal <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link href="/student-auth">
              <Button size="lg" variant="outline" className="border-border" data-testid="button-hero-student">
                Student Login
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Live Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Teachers", value: stats?.teachers ?? "—", color: "text-primary", bg: "bg-primary/10" },
          { label: "Students", value: stats?.students ?? "—", color: "text-indigo-400", bg: "bg-indigo-500/10" },
          { label: "Subjects", value: stats?.subjects ?? "—", color: "text-yellow-400", bg: "bg-yellow-400/10" },
          { label: "Records", value: stats?.records ?? "—", color: "text-emerald-400", bg: "bg-emerald-500/10" },
        ].map(s => (
          <Card key={s.label} className="border-border bg-card">
            <CardContent className="p-5 text-center">
              <div className={`font-display text-3xl font-bold ${s.color}`} data-testid={`stat-${s.label.toLowerCase()}`}>{s.value}</div>
              <div className="text-muted-foreground text-sm mt-1">{s.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Key Features */}
      <div>
        <div className="flex items-center gap-3 mb-6">
          <h2 className="text-xl font-bold text-foreground">Key Features</h2>
          <div className="flex-1 h-px bg-border" />
          <span className="text-xs text-muted-foreground">6 capabilities</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map(f => (
            <Card
              key={f.label}
              className={`border-border bg-card transition-all duration-200 ${f.border} group cursor-default`}
            >
              <CardContent className="p-6 space-y-4">
                {/* Icon badge */}
                <div className={`w-11 h-11 rounded-xl ${f.iconBg} flex items-center justify-center transition-transform duration-200 group-hover:scale-110`}>
                  <f.icon className={`w-5 h-5 ${f.iconColor}`} />
                </div>
                {/* Label */}
                <div>
                  <div className="font-semibold text-foreground text-base mb-1">{f.label}</div>
                  <div className="text-muted-foreground text-sm leading-relaxed">{f.desc}</div>
                </div>
                {/* Tag */}
                <div className={`inline-flex items-center text-xs px-2 py-0.5 rounded-full border ${f.badge}`}>
                  Active
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Demo callout */}
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="p-6 flex flex-col md:flex-row items-start md:items-center gap-4 justify-between">
          <div>
            <div className="font-bold text-foreground text-lg mb-1">Try the Demo</div>
            <div className="text-muted-foreground text-sm">
              Login with{" "}
              <code className="text-primary bg-primary/10 px-1.5 py-0.5 rounded text-xs">teacher@demo.com</code>{" "}
              /{" "}
              <code className="text-primary bg-primary/10 px-1.5 py-0.5 rounded text-xs">demo1234</code>
              {"  "}or Student IDs{" "}
              <code className="text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded text-xs">STU001</code>
              {" – "}
              <code className="text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded text-xs">STU008</code>
            </div>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <Link href="/teacher-auth">
              <Button className="bg-primary text-primary-foreground" data-testid="button-demo-teacher">
                Teacher Demo
              </Button>
            </Link>
            <Link href="/student-auth">
              <Button variant="outline" className="border-border" data-testid="button-demo-student">
                Student Demo
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
