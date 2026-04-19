"use client";

import { useState, useEffect, useRef, use } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDashboard } from "../../layout";
import {
  Brain,
  Send,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  FileText,
  Clock,
  Target,
  TrendingUp,
  Shield,
  BarChart3,
  BookOpen,
  Lightbulb,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import type {
  IncidentMessage,
  IncidentAnalysis,
  MemoryRecall,
  Incident,
  IncidentResolution,
} from "@/lib/types";

interface IncidentPageProps {
  params: Promise<{ id: string }>;
}

export default function IncidentPage({ params }: IncidentPageProps) {
  const { id } = use(params);
  const { refreshIncidents } = useDashboard();
  const router = useRouter();

  const [incident, setIncident] = useState<Incident | null>(null);
  const [messages, setMessages] = useState<IncidentMessage[]>([]);
  const [resolution, setResolution] = useState<IncidentResolution | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [showResolveForm, setShowResolveForm] = useState(false);
  const [showMemoryPanel, setShowMemoryPanel] = useState(true);
  const [latestAnalysis, setLatestAnalysis] = useState<IncidentAnalysis | null>(null);
  const [latestMemoryRecall, setLatestMemoryRecall] = useState<MemoryRecall | null>(null);
  const [resolving, setResolving] = useState(false);
  const [generatingPostmortem, setGeneratingPostmortem] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Resolution form
  const [resolveForm, setResolveForm] = useState({
    actual_root_cause: "",
    actions_taken: "",
    successful_fix: "",
    failed_attempts: "",
    runbook_used: "",
    prevention_steps: "",
    lessons_learned: "",
  });

  useEffect(() => {
    fetchIncident();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchIncident = async () => {
    try {
      const res = await fetch(`/api/incidents/${id}`);
      if (!res.ok) {
        router.push("/dashboard");
        return;
      }
      const data = await res.json();
      setIncident(data.incident);
      setMessages(data.messages || []);
      setResolution(data.resolution || null);

      // Extract analysis from messages
      const lastAssistantMsg = [...(data.messages || [])]
        .reverse()
        .find((m: IncidentMessage) => m.role === "assistant" && m.metadata);
      if (lastAssistantMsg?.metadata) {
        setLatestAnalysis(lastAssistantMsg.metadata.analysis || null);
        setLatestMemoryRecall(lastAssistantMsg.metadata.memory_recall || null);
      }

      // Auto-trigger analysis if no assistant messages yet
      const hasAssistantMessage = (data.messages || []).some(
        (m: IncidentMessage) => m.role === "assistant"
      );
      if (!hasAssistantMessage && data.incident) {
        triggerAnalysis(data.incident);
      }
    } catch (error) {
      console.error("Failed to fetch incident:", error);
    } finally {
      setLoading(false);
    }
  };

  const triggerAnalysis = async (inc?: Incident, userMessage?: string) => {
    setAnalyzing(true);
    try {
      const res = await fetch(`/api/incidents/${id}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_message: userMessage }),
      });

      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [...prev, data.message]);
        setLatestAnalysis(data.analysis);
        setLatestMemoryRecall(data.memory_recall);
      }
    } catch (error) {
      console.error("Analysis failed:", error);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || analyzing) return;

    const userMsg: IncidentMessage = {
      id: crypto.randomUUID(),
      incident_id: id,
      role: "user",
      content: chatInput,
      metadata: null,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setChatInput("");
    await triggerAnalysis(incident!, chatInput);
  };

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    setResolving(true);

    try {
      const res = await fetch(`/api/incidents/${id}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(resolveForm),
      });

      if (res.ok) {
        const data = await res.json();
        setResolution(data.resolution);
        setShowResolveForm(false);
        await fetchIncident();
        await refreshIncidents();
      }
    } catch (error) {
      console.error("Resolution failed:", error);
    } finally {
      setResolving(false);
    }
  };

  const handleGeneratePostmortem = async () => {
    setGeneratingPostmortem(true);
    try {
      const res = await fetch(`/api/incidents/${id}/postmortem`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (res.ok) {
        router.push(`/postmortem/${id}`);
      }
    } catch (error) {
      console.error("Postmortem generation failed:", error);
    } finally {
      setGeneratingPostmortem(false);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-purple-400 mx-auto mb-3" />
          <p className="text-muted-foreground">Loading incident...</p>
        </div>
      </div>
    );
  }

  if (!incident) return null;

  return (
    <div className="h-full flex">
      {/* Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Incident Header */}
        <div className="h-auto min-h-[64px] border-b border-border px-6 py-3 flex items-center gap-3 glass-strong">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base font-semibold truncate">
                {incident.title}
              </h1>
              <Badge
                variant={incident.severity as "critical" | "high" | "medium" | "low"}
              >
                {incident.severity}
              </Badge>
              <Badge variant={incident.status === "resolved" ? "success" : "info"}>
                {incident.status}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {incident.service_name} • {incident.environment} •{" "}
              {new Date(incident.created_at).toLocaleString()}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {incident.status !== "resolved" && !showResolveForm && (
              <Button
                size="sm"
                variant="outline"
                className="text-green-400 border-green-500/30 hover:bg-green-500/10"
                onClick={() => setShowResolveForm(true)}
              >
                <CheckCircle2 className="w-4 h-4" />
                Resolve
              </Button>
            )}
            {resolution && (
              <Button
                size="sm"
                variant="outline"
                onClick={handleGeneratePostmortem}
                disabled={generatingPostmortem}
              >
                {generatingPostmortem ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileText className="w-4 h-4" />
                )}
                Postmortem
              </Button>
            )}
            <Button
              size="sm"
              variant={showMemoryPanel ? "default" : "outline"}
              onClick={() => setShowMemoryPanel(!showMemoryPanel)}
            >
              <Brain className="w-4 h-4" />
              Memory
            </Button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))}

          {analyzing && (
            <div className="flex items-start gap-3 animate-fade-in">
              <div className="w-8 h-8 rounded-lg bg-purple-600/20 border border-purple-500/30 flex items-center justify-center shrink-0">
                <Brain className="w-4 h-4 text-purple-400 animate-pulse" />
              </div>
              <div className="glass rounded-xl p-4 max-w-[80%]">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin text-purple-400" />
                  <span>Searching memory & analyzing incident...</span>
                </div>
                <div className="flex gap-1 mt-2">
                  <div className="w-2 h-2 rounded-full bg-purple-400 typing-dot" />
                  <div className="w-2 h-2 rounded-full bg-purple-400 typing-dot" />
                  <div className="w-2 h-2 rounded-full bg-purple-400 typing-dot" />
                </div>
              </div>
            </div>
          )}

          {/* Resolution Form */}
          {showResolveForm && (
            <div className="animate-fade-in">
              <Card className="border-green-500/30 bg-green-500/5">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-green-400" />
                    Resolve Incident
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    This resolution will be stored in RecallOps memory for future reference
                  </p>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleResolve} className="space-y-4">
                    <div className="space-y-2">
                      <Label>Actual Root Cause *</Label>
                      <Textarea
                        placeholder="What was the actual root cause?"
                        value={resolveForm.actual_root_cause}
                        onChange={(e) =>
                          setResolveForm({
                            ...resolveForm,
                            actual_root_cause: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Actions Taken *</Label>
                      <Textarea
                        placeholder="What actions did you take?"
                        value={resolveForm.actions_taken}
                        onChange={(e) =>
                          setResolveForm({
                            ...resolveForm,
                            actions_taken: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Successful Fix *</Label>
                      <Textarea
                        placeholder="What fix resolved the issue?"
                        value={resolveForm.successful_fix}
                        onChange={(e) =>
                          setResolveForm({
                            ...resolveForm,
                            successful_fix: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Failed Attempts</Label>
                      <Textarea
                        placeholder="What did you try that didn't work?"
                        value={resolveForm.failed_attempts}
                        onChange={(e) =>
                          setResolveForm({
                            ...resolveForm,
                            failed_attempts: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Runbook Used</Label>
                      <Input
                        placeholder="Link or name of runbook used"
                        value={resolveForm.runbook_used}
                        onChange={(e) =>
                          setResolveForm({
                            ...resolveForm,
                            runbook_used: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Prevention Steps</Label>
                      <Textarea
                        placeholder="How can we prevent this from happening again?"
                        value={resolveForm.prevention_steps}
                        onChange={(e) =>
                          setResolveForm({
                            ...resolveForm,
                            prevention_steps: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Lessons Learned</Label>
                      <Textarea
                        placeholder="Key takeaways from this incident"
                        value={resolveForm.lessons_learned}
                        onChange={(e) =>
                          setResolveForm({
                            ...resolveForm,
                            lessons_learned: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="flex gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowResolveForm(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        className="flex-1 bg-green-600 hover:bg-green-700"
                        disabled={resolving}
                      >
                        {resolving ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Storing in Memory...
                          </>
                        ) : (
                          <>
                            <Brain className="w-4 h-4" />
                            Resolve & Store in Memory
                          </>
                        )}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input */}
        {incident.status !== "resolved" && incident.status !== "closed" && (
          <div className="border-t border-border p-4 glass-strong">
            <form onSubmit={handleChatSubmit} className="flex gap-3">
              <Input
                placeholder="Ask follow-up questions or provide more context..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                disabled={analyzing}
                className="flex-1 bg-background/50"
              />
              <Button
                type="submit"
                disabled={analyzing || !chatInput.trim()}
                className="glow-purple"
              >
                {analyzing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </form>
          </div>
        )}
      </div>

      {/* Memory Recall Panel */}
      {showMemoryPanel && (
        <MemoryRecallPanel
          analysis={latestAnalysis}
          memoryRecall={latestMemoryRecall}
        />
      )}
    </div>
  );
}

// ==========================================
// Message Bubble Component
// ==========================================
function MessageBubble({ message }: { message: IncidentMessage }) {
  const isUser = message.role === "user";
  const isSystem = message.role === "system";

  if (isSystem) {
    return (
      <div className="flex justify-center animate-fade-in">
        <div className="glass rounded-xl p-4 max-w-[80%] border border-green-500/20 bg-green-500/5">
          <div className="text-sm whitespace-pre-wrap">{message.content}</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex items-start gap-3 animate-fade-in ${
        isUser ? "flex-row-reverse" : ""
      }`}
    >
      <div
        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
          isUser
            ? "bg-blue-600/20 border border-blue-500/30"
            : "bg-purple-600/20 border border-purple-500/30"
        }`}
      >
        {isUser ? (
          <span className="text-xs font-semibold text-blue-400">You</span>
        ) : (
          <Brain className="w-4 h-4 text-purple-400" />
        )}
      </div>

      <div
        className={`rounded-xl p-4 max-w-[80%] relative ${
          isUser 
            ? "message-user" 
            : `message-assistant glass ${message.metadata?.analysis ? "ring-2 ring-purple-500/50 shadow-[0_0_15px_rgba(168,85,247,0.15)] mt-2" : ""}`
        }`}
      >
        {!isUser && message.metadata?.analysis && (
          <div className="absolute -top-3 left-4 bg-purple-600 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full flex items-center gap-1 shadow-lg shadow-purple-500/20">
            <Sparkles className="w-3 h-3" />
            Active Hindsight Memory used
          </div>
        )}
        <div className="text-sm whitespace-pre-wrap leading-relaxed">
          {message.content.split("\n").map((line, i) => {
            if (line.startsWith("## ")) {
              return (
                <h3
                  key={i}
                  className="text-base font-semibold mt-4 mb-2 first:mt-0"
                >
                  {line.replace("## ", "")}
                </h3>
              );
            }
            if (line.startsWith("- **")) {
              return (
                <p key={i} className="ml-2 mb-1">
                  {line}
                </p>
              );
            }
            if (line.match(/^\d+\./)) {
              return (
                <p key={i} className="ml-2 mb-1">
                  {line}
                </p>
              );
            }
            if (line.startsWith("_") && line.endsWith("_")) {
              return (
                <p key={i} className="text-muted-foreground italic text-xs mt-1">
                  {line.replace(/^_|_$/g, "")}
                </p>
              );
            }
            return (
              <p key={i} className={line === "" ? "h-2" : ""}>
                {line}
              </p>
            );
          })}
        </div>

        {!isUser && (
          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border/50 text-xs text-muted-foreground">
            <Clock className="w-3 h-3" />
            {new Date(message.created_at).toLocaleTimeString()}
            {message.metadata?.analysis && (
              <>
                <span>•</span>
                <Sparkles className="w-3 h-3 text-purple-400" />
                <span className="text-purple-400 font-medium">Memory-powered Response</span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// Memory Recall Panel Component
// ==========================================
function MemoryRecallPanel({
  analysis,
  memoryRecall,
}: {
  analysis: IncidentAnalysis | null;
  memoryRecall: MemoryRecall | null;
}) {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    matches: true,
    confidence: true,
    worked: true,
    failed: true,
    patterns: false,
  });

  const toggleSection = (key: string) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (!analysis && !memoryRecall) {
    return (
      <div className="w-80 border-l border-border bg-card/30 p-6 overflow-y-auto">
        <div className="flex items-center gap-2 mb-4">
          <Brain className="w-5 h-5 text-purple-400" />
          <h2 className="font-semibold text-purple-300">Memory Recall</h2>
        </div>
        <div className="text-center py-8">
          <Brain className="w-12 h-12 text-purple-400/30 mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">
            Memory recall will appear here after analysis
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-96 border-l border-border bg-card/30 overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 glass-strong p-4 border-b border-border z-10">
        <div className="flex items-center gap-2 mb-1">
          <Brain className="w-5 h-5 text-purple-400" />
          <h2 className="font-semibold text-purple-300">Hindsight Memory Panel</h2>
          {memoryRecall && (
            <Badge variant="purple" className="ml-auto">
              {memoryRecall.matched_incidents.length} matches
            </Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Source: {memoryRecall?.memory_source || "Hindsight Cloud"} •{" "}
          {memoryRecall?.recall_timestamp
            ? new Date(memoryRecall.recall_timestamp).toLocaleTimeString()
            : ""}
        </p>
      </div>

      <div className="p-4 space-y-4">
        {/* Confidence Score */}
        {analysis && (
          <SectionToggle
            title="Confidence Score"
            icon={<BarChart3 className="w-4 h-4 text-blue-400" />}
            expanded={expandedSections.confidence}
            onToggle={() => toggleSection("confidence")}
          >
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div className="flex-1 h-3 bg-background rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-1000"
                    style={{
                      width: `${Math.round(analysis.confidence_score * 100)}%`,
                      background: `linear-gradient(90deg, ${
                        analysis.confidence_score > 0.7
                          ? "#22c55e"
                          : analysis.confidence_score > 0.4
                          ? "#eab308"
                          : "#ef4444"
                      }, ${
                        analysis.confidence_score > 0.7
                          ? "#16a34a"
                          : analysis.confidence_score > 0.4
                          ? "#ca8a04"
                          : "#dc2626"
                      })`,
                    }}
                  />
                </div>
                <span className="text-lg font-bold font-mono">
                  {Math.round(analysis.confidence_score * 100)}%
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {analysis.match_explanation}
              </p>
            </div>
          </SectionToggle>
        )}

        {/* Matched Past Incidents */}
        {memoryRecall && memoryRecall.matched_incidents.length > 0 && (
          <SectionToggle
            title="Retrieved Similar Cases"
            icon={<Target className="w-4 h-4 text-purple-400" />}
            expanded={expandedSections.matches}
            onToggle={() => toggleSection("matches")}
          >
            <div className="space-y-3">
              {memoryRecall.matched_incidents.map((match, i) => (
                <div
                  key={match.memory_id || i}
                  className="p-3 rounded-lg bg-background/50 border border-border/50 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium">{match.title}</span>
                    <span className="text-xs font-mono text-purple-400 shrink-0">
                      {Math.round(match.relevance_score * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                    <Badge variant="secondary" className="text-[10px]">
                      {match.service}
                    </Badge>
                    <Badge
                      variant={match.severity as "critical" | "high" | "medium" | "low"}
                      className="text-[10px]"
                    >
                      {match.severity}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    <span className="text-purple-400 font-medium">Why match:</span>{" "}
                    {match.similarity_explanation}
                  </p>
                  <p className="text-xs">
                    <span className="text-yellow-400 font-medium">Root Cause:</span>{" "}
                    {match.root_cause}
                  </p>
                  {match.successful_fixes.length > 0 && (
                    <div className="text-xs">
                      <span className="text-green-400 font-medium">
                        Fix:
                      </span>{" "}
                      {match.successful_fixes[0]}
                    </div>
                  )}
                  {match.failed_fixes.length > 0 && (
                    <div className="text-xs">
                      <span className="text-red-400 font-medium">
                        Failed:
                      </span>{" "}
                      {match.failed_fixes[0]}
                    </div>
                  )}
                  <div className="text-[10px] text-muted-foreground">
                    {new Date(match.timestamp).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </SectionToggle>
        )}

        {/* What Worked Before */}
        {analysis && analysis.what_worked_before.length > 0 && (
          <SectionToggle
            title="Past Incidents: What Worked"
            icon={<CheckCircle2 className="w-4 h-4 text-green-400" />}
            expanded={expandedSections.worked}
            onToggle={() => toggleSection("worked")}
          >
            <div className="space-y-2">
              {analysis.what_worked_before.map((fix, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 text-xs p-2 rounded bg-green-500/5 border border-green-500/10"
                >
                  <CheckCircle2 className="w-3 h-3 text-green-400 mt-0.5 shrink-0" />
                  <span>{fix}</span>
                </div>
              ))}
            </div>
          </SectionToggle>
        )}

        {/* What Failed Before */}
        {analysis && analysis.what_failed_before.length > 0 && (
          <SectionToggle
            title="Past Incidents: What Failed"
            icon={<XCircle className="w-4 h-4 text-red-400" />}
            expanded={expandedSections.failed}
            onToggle={() => toggleSection("failed")}
          >
            <div className="space-y-2">
              {analysis.what_failed_before.map((fail, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 text-xs p-2 rounded bg-red-500/5 border border-red-500/10"
                >
                  <XCircle className="w-3 h-3 text-red-400 mt-0.5 shrink-0" />
                  <span>{fail}</span>
                </div>
              ))}
            </div>
          </SectionToggle>
        )}

        {/* Patterns Detected */}
        {analysis && analysis.patterns_detected.length > 0 && (
          <SectionToggle
            title="Learned Patterns"
            icon={<TrendingUp className="w-4 h-4 text-yellow-400" />}
            expanded={expandedSections.patterns}
            onToggle={() => toggleSection("patterns")}
          >
            <div className="space-y-2">
              {analysis.patterns_detected.map((pattern, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 text-xs p-2 rounded bg-yellow-500/5 border border-yellow-500/10"
                >
                  <Lightbulb className="w-3 h-3 text-yellow-400 mt-0.5 shrink-0" />
                  <span>{pattern}</span>
                </div>
              ))}
            </div>
          </SectionToggle>
        )}

        {/* Recommended Steps */}
        {analysis && analysis.recommended_next_steps.length > 0 && (
          <div className="memory-panel p-4 rounded-xl">
            <div className="flex items-center gap-2 mb-3">
              <ArrowRight className="w-4 h-4 text-blue-400" />
              <span className="text-sm font-medium text-blue-300">
                Recommended Next Steps
              </span>
            </div>
            <div className="space-y-2">
              {analysis.recommended_next_steps.map((step, i) => (
                <div key={i} className="flex items-start gap-2 text-xs">
                  <span className="text-blue-400 font-mono shrink-0">
                    {i + 1}.
                  </span>
                  <span>{step}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Memory Info Footer */}
        <div className="text-center pt-4 border-t border-border">
          <div className="flex items-center justify-center gap-1 text-[10px] text-muted-foreground">
            <Brain className="w-3 h-3" />
            <span>
              Powered by Hindsight Memory •{" "}
              {memoryRecall?.total_memories_searched || 0} memories searched
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// Collapsible Section Component
// ==========================================
function SectionToggle({
  title,
  icon,
  expanded,
  onToggle,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border/50 overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-2 p-3 hover:bg-accent/30 transition-colors"
      >
        {icon}
        <span className="text-sm font-medium flex-1 text-left">{title}</span>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="w-4 h-4 text-muted-foreground" />
        )}
      </button>
      {expanded && <div className="px-3 pb-3">{children}</div>}
    </div>
  );
}
