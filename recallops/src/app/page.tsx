"use client";

import Link from "next/link";
import {
  Brain,
  Shield,
  Zap,
  Clock,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Database,
  Activity,
  BarChart3,
  Layers,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="min-h-screen gradient-bg text-foreground overflow-hidden">
      {/* Nav */}
      <nav className="fixed top-0 w-full z-50 glass-strong">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-purple-600 flex items-center justify-center">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold gradient-text">RecallOps</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Log in
              </Button>
            </Link>
            <Link href="/signup">
              <Button size="sm" className="glow-purple">
                Get Started
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6 relative">
        {/* Decorative orbs */}
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl" />

        <div className="max-w-5xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-300 text-sm font-medium mb-8 animate-fade-in">
            <Brain className="w-4 h-4" />
            Memory-Powered Incident Response
          </div>

          <h1 className="text-5xl md:text-7xl font-extrabold leading-tight mb-6 animate-fade-in">
            Resolve incidents{" "}
            <span className="gradient-text">faster</span> with{" "}
            <span className="gradient-text">memory-powered</span>{" "}
            intelligence
          </h1>

          <p className="text-xl text-muted-foreground max-w-3xl mx-auto mb-10 animate-fade-in" style={{ animationDelay: "0.1s" }}>
            Stop re-investigating the same issues. RecallOps remembers every
            past incident, root cause, successful fix, and failed attempt — so
            your team resolves faster every time.
          </p>

          <div className="flex items-center justify-center gap-4 animate-fade-in" style={{ animationDelay: "0.2s" }}>
            <Link href="/signup">
              <Button size="lg" className="glow-purple text-lg px-8">
                Start Free
                <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="outline" size="lg" className="text-lg px-8">
                View Demo
              </Button>
            </Link>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-8 max-w-2xl mx-auto mt-16 animate-fade-in" style={{ animationDelay: "0.3s" }}>
            {[
              { value: "73%", label: "Faster Resolution" },
              { value: "5x", label: "Fewer Repeat Incidents" },
              { value: "100%", label: "Institutional Memory" },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl font-bold gradient-text">{stat.value}</div>
                <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Problem Statement */}
      <section className="py-20 px-6 relative">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              The Problem with Incident Response
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Engineering teams waste hours re-investigating incidents that have
              already been solved before.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: Clock,
                title: "Re-investigation Waste",
                desc: "Teams spend 40% of incident time debugging issues that were already solved months ago, because knowledge is siloed.",
                color: "text-red-400",
              },
              {
                icon: GitBranch,
                title: "Knowledge Silos",
                desc: "When the engineer who fixed it last time isn't on call, the team starts from scratch with zero context.",
                color: "text-orange-400",
              },
              {
                icon: Activity,
                title: "Repeated Failures",
                desc: "Without memory of what failed before, teams try the same broken fixes again, extending outage time.",
                color: "text-yellow-400",
              },
            ].map((problem) => (
              <div
                key={problem.title}
                className="p-6 rounded-xl border border-border bg-card/50 hover:bg-card/80 transition-all duration-300"
              >
                <problem.icon className={`w-10 h-10 ${problem.color} mb-4`} />
                <h3 className="text-lg font-semibold mb-2">{problem.title}</h3>
                <p className="text-muted-foreground text-sm">{problem.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How Memory Helps */}
      <section className="py-20 px-6 relative">
        <div className="absolute top-0 left-0 w-full h-full bg-purple-600/3" />
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              How <span className="gradient-text">Memory</span> Changes
              Everything
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              RecallOps stores every incident as a searchable memory. When a new
              incident occurs, it instantly recalls similar past incidents and
              provides proven solutions.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="space-y-6">
              {[
                {
                  step: "1",
                  title: "Incident Reported",
                  desc: "Engineer reports an incident with symptoms, logs, and affected services.",
                },
                {
                  step: "2",
                  title: "Memory Search",
                  desc: "RecallOps queries Hindsight memory to find similar past incidents instantly.",
                },
                {
                  step: "3",
                  title: "AI Analysis",
                  desc: "LLM analyzes current incident using past context — root causes, fixes, and failures.",
                },
                {
                  step: "4",
                  title: "Resolution & Storage",
                  desc: "Once resolved, the incident and fix are stored as new memory for future use.",
                },
              ].map((step) => (
                <div key={step.step} className="flex gap-4 items-start">
                  <div className="w-10 h-10 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400 font-bold shrink-0">
                    {step.step}
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">{step.title}</h3>
                    <p className="text-muted-foreground text-sm">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="memory-panel p-6 rounded-xl">
              <div className="flex items-center gap-2 mb-4">
                <Brain className="w-5 h-5 text-purple-400" />
                <span className="font-semibold text-purple-300">
                  Memory Recall
                </span>
                <span className="text-xs bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded-full ml-auto">
                  3 matches
                </span>
              </div>

              {[
                {
                  title: "DB Connection Pool Exhaustion",
                  service: "user-api",
                  score: "92%",
                  cause: "N+1 query pattern",
                },
                {
                  title: "Redis Memory Overflow",
                  service: "cache-service",
                  score: "78%",
                  cause: "Missing TTL on background job",
                },
                {
                  title: "Pod Crash Loop (OOMKilled)",
                  service: "payment-service",
                  score: "65%",
                  cause: "Memory leak in webhook handler",
                },
              ].map((memory, i) => (
                <div
                  key={i}
                  className="p-3 rounded-lg bg-background/50 border border-border/50 mb-3 last:mb-0"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium">{memory.title}</span>
                    <span className="text-xs text-purple-400 font-mono">
                      {memory.score}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{memory.service}</span>
                    <span>•</span>
                    <span>{memory.cause}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Everything You Need for{" "}
              <span className="gradient-text">Faster Resolution</span>
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: Brain,
                title: "Memory-First Analysis",
                desc: "Every analysis starts by searching past incidents. No more starting from zero.",
                color: "text-purple-400",
              },
              {
                icon: Zap,
                title: "Instant Root Cause",
                desc: "AI identifies likely root causes based on patterns from similar past incidents.",
                color: "text-yellow-400",
              },
              {
                icon: Shield,
                title: "Know What Failed",
                desc: "See what approaches didn't work before so you don't waste time repeating them.",
                color: "text-red-400",
              },
              {
                icon: BarChart3,
                title: "Confidence Scoring",
                desc: "Every recommendation comes with a confidence score based on memory match quality.",
                color: "text-blue-400",
              },
              {
                icon: BookOpen,
                title: "Auto-Postmortems",
                desc: "Generate detailed postmortem reports automatically from incident data.",
                color: "text-green-400",
              },
              {
                icon: Database,
                title: "Growing Memory",
                desc: "Every resolved incident becomes a memory entry, making the system smarter over time.",
                color: "text-cyan-400",
              },
              {
                icon: Layers,
                title: "Structured Responses",
                desc: "Every response includes root cause, what worked, what failed, and next steps.",
                color: "text-orange-400",
              },
              {
                icon: CheckCircle2,
                title: "Resolution Tracking",
                desc: "Track actual root cause, fix applied, and lessons learned for every incident.",
                color: "text-emerald-400",
              },
              {
                icon: Activity,
                title: "Pattern Detection",
                desc: "Detect recurring patterns across incidents to prevent future outages.",
                color: "text-pink-400",
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="p-6 rounded-xl border border-border bg-card/30 hover:bg-card/60 hover:border-purple-500/30 transition-all duration-300 group"
              >
                <feature.icon
                  className={`w-8 h-8 ${feature.color} mb-4 group-hover:scale-110 transition-transform`}
                />
                <h3 className="font-semibold mb-2">{feature.title}</h3>
                <p className="text-muted-foreground text-sm">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <div className="memory-panel p-12 rounded-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-600 via-blue-500 to-purple-600" />
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Stop re-investigating.
              <br />
              <span className="gradient-text">Start remembering.</span>
            </h2>
            <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
              Join engineering teams who resolve incidents 73% faster with
              memory-powered intelligence. Every resolved incident makes the
              system smarter.
            </p>
            <Link href="/signup">
              <Button size="lg" className="glow-purple text-lg px-10">
                Get Started Free
                <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-purple-600 flex items-center justify-center">
              <Brain className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold">RecallOps</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Built with Hindsight Memory • Powered by AI • Made for DevOps Teams
          </p>
        </div>
      </footer>
    </div>
  );
}
