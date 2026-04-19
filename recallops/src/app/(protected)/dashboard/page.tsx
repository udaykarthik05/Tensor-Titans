"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useDashboard } from "../layout";
import {
  Brain,
  AlertTriangle,
  Send,
  Loader2,
  Zap,
  Shield,
  Activity,
  Clock,
  ArrowRight,
} from "lucide-react";

export default function DashboardPage() {
  const { incidents, refreshIncidents } = useDashboard();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"welcome" | "form" | "chat">("welcome");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState("");

  useEffect(() => {
    if (searchParams.get("action") === "new") {
      setMode("form");
      // Optional: replace URL to remove the query param without reloading
      router.replace("/dashboard");
    }
  }, [searchParams, router]);

  // Form state
  const [form, setForm] = useState({
    title: "",
    service_name: "",
    severity: "high",
    environment: "production",
    symptoms: "",
    logs: "",
    recent_changes: "",
  });

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (res.ok) {
        const data = await res.json();
        await refreshIncidents();
        router.push(`/incidents/${data.incident.id}`);
      } else {
        const errorData = await res.json();
        setErrorMsg(errorData.error || "Failed to create incident");
      }
    } catch (error) {
      console.error("Failed to create incident:", error);
      setErrorMsg("Network error occurred while saving the incident");
    } finally {
      setLoading(false);
    }
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setLoading(true);
    setErrorMsg(null);

    // Parse the chat input into an incident
    const incident = {
      title: chatInput.substring(0, 100),
      service_name: "unknown-service",
      severity: "high",
      environment: "production",
      symptoms: chatInput,
      logs: "",
      recent_changes: "",
    };

    try {
      const res = await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(incident),
      });

      if (res.ok) {
        const data = await res.json();
        await refreshIncidents();
        router.push(`/incidents/${data.incident.id}`);
      } else {
        const errorData = await res.json();
        setErrorMsg(errorData.error || "Failed to create incident");
      }
    } catch (error) {
      console.error("Failed to create incident:", error);
      setErrorMsg("Network error occurred while saving the incident");
    } finally {
      setLoading(false);
    }
  };

  const openIncidents = incidents.filter(
    (i) => i.status !== "resolved" && i.status !== "closed"
  );
  const resolvedIncidents = incidents.filter(
    (i) => i.status === "resolved" || i.status === "closed"
  );

  if (mode === "form") {
    return (
      <div className="h-full overflow-y-auto p-6">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-red-500/20 border border-red-500/30 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Report New Incident</h1>
              <p className="text-sm text-muted-foreground">
                RecallOps will search its memory to find similar past incidents
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmitForm} className="space-y-6">
            {errorMsg && (
              <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 flex items-center gap-3 animate-fade-in shadow-xl shadow-red-500/5">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <p className="text-sm font-medium">{errorMsg}</p>
              </div>
            )}
            <Card className="glass-strong border-border/50">
              <CardContent className="p-6 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Incident Title</Label>
                  <Input
                    id="title"
                    placeholder="e.g., API returning 500 errors on /users endpoint"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="service">Service Name</Label>
                    <Input
                      id="service"
                      placeholder="e.g., user-api"
                      value={form.service_name}
                      onChange={(e) =>
                        setForm({ ...form, service_name: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="severity">Severity</Label>
                    <Select
                      id="severity"
                      value={form.severity}
                      onChange={(e) =>
                        setForm({ ...form, severity: e.target.value })
                      }
                    >
                      <option value="critical">🔴 Critical</option>
                      <option value="high">🟠 High</option>
                      <option value="medium">🟡 Medium</option>
                      <option value="low">🟢 Low</option>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="environment">Environment</Label>
                    <Select
                      id="environment"
                      value={form.environment}
                      onChange={(e) =>
                        setForm({ ...form, environment: e.target.value })
                      }
                    >
                      <option value="production">Production</option>
                      <option value="staging">Staging</option>
                      <option value="development">Development</option>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="symptoms">Symptoms</Label>
                  <Textarea
                    id="symptoms"
                    placeholder="Describe what you're observing — error messages, degraded performance, alerts firing..."
                    value={form.symptoms}
                    onChange={(e) =>
                      setForm({ ...form, symptoms: e.target.value })
                    }
                    required
                    className="min-h-[100px]"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="logs">Logs (optional)</Label>
                  <Textarea
                    id="logs"
                    placeholder="Paste relevant log snippets..."
                    value={form.logs}
                    onChange={(e) =>
                      setForm({ ...form, logs: e.target.value })
                    }
                    className="min-h-[80px] font-mono text-xs"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="changes">Recent Changes (optional)</Label>
                  <Textarea
                    id="changes"
                    placeholder="Any recent deployments, config changes, or infrastructure updates..."
                    value={form.recent_changes}
                    onChange={(e) =>
                      setForm({ ...form, recent_changes: e.target.value })
                    }
                    className="min-h-[60px]"
                  />
                </div>
              </CardContent>
            </Card>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setMode("welcome")}
              >
                Cancel
              </Button>
              <Button type="submit" className="glow-purple flex-1" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Searching Memory...
                  </>
                ) : (
                  <>
                    <Brain className="w-4 h-4" />
                    Report & Analyze with Memory
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Welcome / Dashboard view
  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-4xl mx-auto p-6">
        {/* Header */}
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-2xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-6">
            <Brain className="w-8 h-8 text-purple-400" />
          </div>
          <h1 className="text-3xl font-bold mb-2">
            How can I help with your incident?
          </h1>
          <p className="text-muted-foreground">
            I&apos;ll search my memory of past incidents to help you resolve faster.
          </p>
        </div>

        <form onSubmit={handleChatSubmit} className="mb-10">
          {errorMsg && mode === "welcome" && (
            <div className="mb-4 p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 flex items-center gap-3 animate-fade-in">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <p className="text-sm font-medium">{errorMsg}</p>
            </div>
          )}
          <div className="relative glass-strong rounded-2xl p-1.5 shadow-xl shadow-purple-500/5 hover:shadow-purple-500/10 transition-shadow">
            <Input
              placeholder="Describe your incident... (e.g., 'Payment API returning 503 errors in production')"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="h-14 text-base pr-14 bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
              disabled={loading}
            />
            <Button
              type="submit"
              size="icon"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl"
              disabled={loading || !chatInput.trim()}
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
        </form>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-4 mb-10">
          <button
            onClick={() => setMode("form")}
            className="p-6 rounded-xl border border-border bg-card/30 hover:bg-card/60 hover:border-purple-500/30 transition-all duration-300 text-left group"
          >
            <div className="flex items-center gap-3 mb-2">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              <span className="font-semibold">Structured Report</span>
              <ArrowRight className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <p className="text-sm text-muted-foreground">
              Use the detailed form for better memory matching
            </p>
          </button>

          <div className="p-6 rounded-xl border border-border bg-card/30 text-left">
            <div className="flex items-center gap-3 mb-2">
              <Brain className="w-5 h-5 text-purple-400" />
              <span className="font-semibold">Memory Status</span>
            </div>
            <p className="text-sm text-muted-foreground">
              <span className="text-purple-400 font-mono">
                {resolvedIncidents.length}
              </span>{" "}
              resolved incidents in memory •{" "}
              <span className="text-yellow-400 font-mono">
                {openIncidents.length}
              </span>{" "}
              active
            </p>
          </div>
        </div>

        {/* Stats */}
        {incidents.length > 0 && (
          <div className="grid grid-cols-4 gap-4 mb-8">
            {[
              {
                icon: Activity,
                label: "Total Incidents",
                value: incidents.length,
                color: "text-blue-400",
              },
              {
                icon: AlertTriangle,
                label: "Active",
                value: openIncidents.length,
                color: "text-red-400",
              },
              {
                icon: Shield,
                label: "Resolved",
                value: resolvedIncidents.length,
                color: "text-green-400",
              },
              {
                icon: Zap,
                label: "Memory Entries",
                value: resolvedIncidents.length + 8,
                color: "text-purple-400",
              },
            ].map((stat) => (
              <Card key={stat.label} className="glass border-border/50">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <stat.icon className={`w-4 h-4 ${stat.color}`} />
                    <span className="text-xs text-muted-foreground">
                      {stat.label}
                    </span>
                  </div>
                  <p className={`text-2xl font-bold ${stat.color}`}>
                    {stat.value}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Recent Incidents */}
        {openIncidents.length > 0 && (
          <Card className="glass border-border/50">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Clock className="w-5 h-5 text-yellow-400" />
                Active Incidents
              </CardTitle>
              <CardDescription>
                These incidents are still being investigated
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {openIncidents.slice(0, 5).map((incident) => (
                  <button
                    key={incident.id}
                    onClick={() => router.push(`/incidents/${incident.id}`)}
                    className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors text-left"
                  >
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {incident.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {incident.service_name} •{" "}
                        {new Date(incident.created_at).toLocaleString()}
                      </p>
                    </div>
                    <Badge
                      variant={incident.severity as "critical" | "high" | "medium" | "low"}
                    >
                      {incident.severity}
                    </Badge>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
