import { Link, useLocation } from "wouter";
import { useState } from "react";
import { getUser, clearAuth } from "@/lib/auth";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Menu, X, LogOut, Home, BookOpen, ClipboardList, BarChart3, Users, Link2, UserCircle } from "lucide-react";

const Logo = () => (
  <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
    <rect width="36" height="36" rx="10" fill="#0D9488"/>
    <circle cx="18" cy="14" r="5" stroke="#F0FDFA" strokeWidth="2"/>
    <path d="M8 30c0-5.523 4.477-10 10-10s10 4.477 10 10" stroke="#F0FDFA" strokeWidth="2" strokeLinecap="round"/>
    <circle cx="26" cy="10" r="3" fill="#2DD4BF"/>
  </svg>
);

export default function Layout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [loc, navigate] = useLocation();
  const user = getUser();
  const qc = useQueryClient();

  const handleLogout = () => {
    clearAuth();
    qc.clear();
    navigate("/");
    setOpen(false);
  };

  const teacherNav = [
    { href: "/teacher-dashboard", icon: BookOpen, label: "My Subjects" },
    { href: "/teacher-dashboard", icon: ClipboardList, label: "Attendance" },
    { href: "/teacher-dashboard", icon: BarChart3, label: "Records" },
    { href: "/teacher-dashboard", icon: Users, label: "Students" },
  ];

  const studentNav = [
    { href: "/student-dashboard", icon: BarChart3, label: "My Attendance" },
    { href: "/enroll", icon: Link2, label: "Enroll" },
  ];

  const guestNav = [
    { href: "/teacher-auth", icon: UserCircle, label: "Teacher Login" },
    { href: "/student-auth", icon: UserCircle, label: "Student Login" },
    { href: "/enroll", icon: Link2, label: "Quick Enroll" },
  ];

  const navItems = user?.role === "teacher" ? teacherNav : user?.role === "student" ? studentNav : guestNav;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top nav */}
      <nav className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <Logo />
            <span className="font-display font-bold text-foreground">
              AI<span className="text-primary">Attendance</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-1">
            <Link href="/">
              <Button variant="ghost" size="sm" className={loc === "/" ? "text-primary" : "text-muted-foreground"}>
                <Home className="w-4 h-4 mr-1.5" /> Home
              </Button>
            </Link>
            {navItems.map(n => (
              <Link key={n.href} href={n.href}>
                <Button variant="ghost" size="sm" className={loc.startsWith(n.href.split("?")[0]) ? "text-primary" : "text-muted-foreground"}>
                  <n.icon className="w-4 h-4 mr-1.5" /> {n.label}
                </Button>
              </Link>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-2">
            {user ? (
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-xs">
                  {user.role === "teacher" ? "👩‍🏫 " + user.name : "👨‍🎓 " + (user.studentId || user.name)}
                </Badge>
                <Button variant="ghost" size="sm" onClick={handleLogout} data-testid="button-logout">
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link href="/teacher-auth">
                  <Button variant="outline" size="sm" data-testid="button-teacher-login">Teacher</Button>
                </Link>
                <Link href="/student-auth">
                  <Button size="sm" className="bg-primary text-primary-foreground" data-testid="button-student-login">Student</Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile hamburger */}
          <Button variant="ghost" size="sm" className="md:hidden" onClick={() => setOpen(!open)} data-testid="button-menu">
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>

        {/* Mobile menu */}
        {open && (
          <div className="md:hidden border-t border-border bg-card px-4 py-3 flex flex-col gap-1">
            <Link href="/" onClick={() => setOpen(false)}>
              <Button variant="ghost" size="sm" className="w-full justify-start"><Home className="w-4 h-4 mr-2" />Home</Button>
            </Link>
            {navItems.map(n => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)}>
                <Button variant="ghost" size="sm" className="w-full justify-start">
                  <n.icon className="w-4 h-4 mr-2" />{n.label}
                </Button>
              </Link>
            ))}
            {user && (
              <Button variant="ghost" size="sm" className="w-full justify-start text-destructive" onClick={handleLogout}>
                <LogOut className="w-4 h-4 mr-2" />Sign Out
              </Button>
            )}
          </div>
        )}
      </nav>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {children}
      </main>
    </div>
  );
}
