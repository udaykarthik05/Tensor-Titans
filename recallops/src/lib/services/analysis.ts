// ==========================================
// Analysis Service
// Orchestrates the full incident analysis pipeline
// ==========================================

import { MemoryService } from "./memory";
import { openRouterClient } from "@/lib/openrouter/client";
import type { IncidentAnalysis, MemoryRecall, AnalysisResponse } from "@/lib/types";
import { v4 as uuidv4 } from "uuid";

export class AnalysisService {
  /**
   * Full incident analysis pipeline:
   * 1. Search memory for similar incidents
   * 2. Build LLM prompt with memory context
   * 3. Generate analysis
   * 4. Parse and structure response
   */
  static async analyzeIncident(
    incident: {
      id: string;
      title: string;
      service_name: string;
      severity: string;
      environment: string;
      symptoms: string;
      logs?: string;
      recent_changes?: string;
    },
    userMessage?: string
  ): Promise<AnalysisResponse> {
    // Step 1: Search Hindsight memory
    const { memoryRecall, contextString } =
      await MemoryService.searchSimilarIncidents({
        title: incident.title,
        service: incident.service_name,
        symptoms: incident.symptoms,
        logs: incident.logs,
      });

    // Step 2 & 3: Call LLM with memory context
    const rawResponse = await openRouterClient.analyzeIncident(
      {
        title: incident.title,
        service: incident.service_name,
        severity: incident.severity,
        environment: incident.environment,
        symptoms: incident.symptoms,
        logs: incident.logs,
        recent_changes: incident.recent_changes,
      },
      contextString,
      userMessage
    );

    // Step 4: Parse the response
    const analysis = this.parseAnalysis(rawResponse);

    // Build the message
    const message = {
      id: uuidv4(),
      incident_id: incident.id,
      role: "assistant" as const,
      content: this.formatAnalysisAsText(analysis),
      metadata: {
        analysis,
        memory_recall: memoryRecall,
      },
      created_at: new Date().toISOString(),
    };

    return {
      message,
      analysis,
      memory_recall: memoryRecall,
    };
  }

  private static parseAnalysis(rawResponse: string): IncidentAnalysis {
    try {
      // Clean the response - remove markdown code fences if present
      let cleaned = rawResponse.trim();
      if (cleaned.startsWith("```json")) {
        cleaned = cleaned.replace(/^```json\s*/, "").replace(/\s*```$/, "");
      } else if (cleaned.startsWith("```")) {
        cleaned = cleaned.replace(/^```\s*/, "").replace(/\s*```$/, "");
      }

      const parsed = JSON.parse(cleaned);

      const ensureArray = (val: unknown): string[] => {
        if (!val) return [];
        if (Array.isArray(val)) return val.map(String);
        return [String(val)];
      };

      return {
        likely_root_cause: parsed.likely_root_cause || "Analysis in progress",
        similar_past_incidents: (parsed.similar_past_incidents || []).map(
          (inc: Record<string, unknown>) => ({
            id: uuidv4(),
            title: inc.title || "Unknown",
            service: inc.service || "Unknown",
            severity: inc.severity || "unknown",
            root_cause: inc.root_cause || "Unknown",
            resolution: inc.resolution || "Unknown",
            similarity_score: inc.similarity_score || 0,
            match_reason: inc.match_reason || "Pattern match",
            resolved_at: inc.resolved_at || new Date().toISOString(),
          })
        ),
        what_worked_before: ensureArray(parsed.what_worked_before),
        what_failed_before: ensureArray(parsed.what_failed_before),
        recommended_next_steps: ensureArray(parsed.recommended_next_steps),
        confidence_score: Number(parsed.confidence_score) || 0.5,
        match_explanation: parsed.match_explanation || "",
        patterns_detected: ensureArray(parsed.patterns_detected),
        signals: ensureArray(parsed.signals),
      };
    } catch {
      console.error("Failed to parse analysis response");
      return {
        likely_root_cause: rawResponse.substring(0, 500),
        similar_past_incidents: [],
        what_worked_before: [],
        what_failed_before: [],
        recommended_next_steps: ["Review the raw analysis output above"],
        confidence_score: 0.3,
        match_explanation: "Unable to parse structured analysis",
        patterns_detected: [],
        signals: [],
      };
    }
  }

  private static formatAnalysisAsText(analysis: IncidentAnalysis): string {
    let text = `## 🔍 Likely Root Cause\n${analysis.likely_root_cause}\n\n`;

    if (analysis.similar_past_incidents.length > 0) {
      text += `## 📚 Similar Past Incidents\n`;
      for (const inc of analysis.similar_past_incidents) {
        text += `- **${inc.title}** (${inc.service}) — ${Math.round(inc.similarity_score * 100)}% match\n  _Why:_ ${inc.match_reason}\n  _Resolution:_ ${inc.resolution}\n\n`;
      }
    }

    if (analysis.what_worked_before.length > 0) {
      text += `## ✅ What Worked Before\n`;
      for (const fix of analysis.what_worked_before) {
        text += `- ${fix}\n`;
      }
      text += "\n";
    }

    if (analysis.what_failed_before.length > 0) {
      text += `## ❌ What Failed Before\n`;
      for (const fail of analysis.what_failed_before) {
        text += `- ${fail}\n`;
      }
      text += "\n";
    }

    if (analysis.recommended_next_steps.length > 0) {
      text += `## 🎯 Recommended Next Steps\n`;
      for (let i = 0; i < analysis.recommended_next_steps.length; i++) {
        text += `${i + 1}. ${analysis.recommended_next_steps[i]}\n`;
      }
      text += "\n";
    }

    text += `## 📊 Confidence: ${Math.round(analysis.confidence_score * 100)}%\n`;
    text += `_${analysis.match_explanation}_\n`;

    if (analysis.patterns_detected.length > 0) {
      text += `\n## 🔄 Patterns Detected\n`;
      for (const pattern of analysis.patterns_detected) {
        text += `- ${pattern}\n`;
      }
    }

    return text;
  }
}
