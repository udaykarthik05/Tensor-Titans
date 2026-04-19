"use client";

import { useState, useEffect, createContext, useContext, useCallback } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Brain,
  Plus,
  LogOut,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Search,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { Incident } from "@/lib/types";

interface DashboardContextType {
  incidents: Incident[];
  refreshIncidents: () => Promise<void>;
  loading: boolean;
}

const DashboardContext = createContext<DashboardContextType>({
  incidents: [],
  refreshIncidents: async () => {},
  loading: true,
});

export const useDashboard = () => useContext(DashboardContext);

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  const fetchIncidents = useCallback(async () => {
    try {
      const res = await fetch("/api/incidents");
      if (res.ok) {
        const data = await res.json();
        setIncidents(data.incidents || []);
      }
    } catch (error) {
      console.error("Failed to fetch incidents:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        router.push("/login");
      } else {
        setUserEmail(user.email || null);
        fetchIncidents();
      }
    });
  }, [router, fetchIncidents]);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const filteredIncidents = incidents.filter(
    (inc) =>
      inc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inc.service_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const severityVariant = (severity: string) => {
    const map: Record<string, "critical" | "high" | "medium" | "low"> = {
      critical: "critical",
      high: "high",
      medium: "medium",
      low: "low",
    };
    return map[severity] || "outline";
  };

  const statusIcon = (status: string) => {
    switch (status) {
      case "resolved":
      case "closed":
        return <CheckCircle2 className="w-3 h-3 text-green-400" />;
      case "investigating":
      case "mitigating":
        return <Loader2 className="w-3 h-3 text-yellow-400 animate-spin" />;
      default:
        return <AlertTriangle className="w-3 h-3 text-red-400" />;
    }
  };

  return (
    <DashboardContext.Provider
      value={{ incidents, refreshIncidents: fetchIncidents, loading }}
    >
      <div className="h-screen flex gradient-bg overflow-hidden">
        {/* Sidebar */}
        <aside
          className={`${
            sidebarOpen ? "w-80" : "w-16"
          } flex flex-col border-r border-border bg-card/50 backdrop-blur-sm transition-all duration-300 shrink-0`}
        >
          {/* Sidebar Header */}
          <div className="h-16 flex items-center gap-2 px-4 border-b border-border">
            <div className="w-8 h-8 rounded-lg bg-purple-600 flex items-center justify-center shrink-0">
              <Brain className="w-5 h-5 text-white" />
            </div>
            {sidebarOpen && (
              <span className="text-lg font-bold gradient-text animate-fade-in">
                RecallOps
              </span>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="ml-auto shrink-0 w-8 h-8"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              {sidebarOpen ? (
                <ChevronLeft className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </Button>
          </div>

          {sidebarOpen && (
            <>
              {/* New Incident */}
              <div className="p-3">
                <Link href="/dashboard?action=new">
                  <Button className="w-full glow-purple" size="sm">
                    <Plus className="w-4 h-4" />
                    New Incident
                  </Button>
                </Link>
              </div>

              {/* Search */}
              <div className="px-3 pb-2">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search incidents..."
                    className="pl-9 h-8 text-xs bg-background/50"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>

              {/* Incident List */}
              <div className="flex-1 overflow-y-auto px-2 pb-2">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                  </div>
                ) : filteredIncidents.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground text-sm">
                    {searchQuery ? "No matching incidents" : "No incidents yet"}
                  </div>
                ) : (
                  filteredIncidents.map((incident) => (
                    <Link
                      key={incident.id}
                      href={`/incidents/${incident.id}`}
                      className={`block p-3 rounded-lg mb-1 transition-all duration-200 hover:bg-accent/50 group ${
                        pathname === `/incidents/${incident.id}`
                          ? "bg-accent/70 border border-purple-500/30"
                          : ""
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {statusIcon(incident.status)}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {incident.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-muted-foreground truncate">
                              {incident.service_name}
                            </span>
                            <Badge
                              variant={severityVariant(incident.severity) as "critical" | "high" | "medium" | "low"}
                              className="text-[10px] px-1.5 py-0"
                            >
                              {incident.severity}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-1 mt-1 text-[10px] text-muted-foreground">
                            <Clock className="w-3 h-3" />
                            {new Date(incident.created_at).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </>
          )}

          {/* User section */}
          <div className="border-t border-border p-3">
            {sidebarOpen ? (
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400 text-sm font-semibold shrink-0">
                  {userEmail?.charAt(0).toUpperCase() || "U"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{userEmail}</p>
                </div>
                <Button variant="ghost" size="icon" className="w-8 h-8 shrink-0" onClick={handleLogout}>
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <Button variant="ghost" size="icon" className="w-full" onClick={handleLogout}>
                <LogOut className="w-4 h-4" />
              </Button>
            )}
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-hidden">{children}</main>
      </div>
    </DashboardContext.Provider>
  );
}
