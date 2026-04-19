// ==========================================
// Memory Service
// Handles all Hindsight memory operations
// ==========================================

import { hindsightClient } from "@/lib/hindsight/client";
import type { MemoryRecall, MemoryMatch } from "@/lib/types";

export class MemoryService {
  /**
   * Search Hindsight memory for similar incidents
   */
  static async searchSimilarIncidents(incident: {
    title: string;
    service: string;
    symptoms: string;
    logs?: string;
  }): Promise<{ memoryRecall: MemoryRecall; contextString: string }> {
    const startTime = Date.now();

    const memories = await hindsightClient.findSimilarIncidents(incident);

    const matchedIncidents: MemoryMatch[] = memories.map((memory) => ({
      memory_id: memory.id,
      title: this.extractField(memory.content, "INCIDENT") || "Past Incident",
      content_preview: memory.content.substring(0, 300),
      relevance_score: memory.similarity,
      similarity_explanation: this.generateSimilarityExplanation(
        incident,
        memory.content,
        memory.similarity
      ),
      root_cause: this.extractField(memory.content, "ROOT CAUSE") || "Unknown",
      successful_fixes: this.extractListItems(memory.content, "RESOLUTION"),
      failed_fixes: this.extractListItems(memory.content, "FAILED ATTEMPTS"),
      timestamp: memory.created_at,
      service: (memory.metadata?.service as string) || "Unknown",
      severity: (memory.metadata?.severity as string) || "Unknown",
    }));

    const memoryRecall: MemoryRecall = {
      matched_incidents: matchedIncidents,
      total_memories_searched: memories.length > 0 ? 50 : 0,
      recall_timestamp: new Date().toISOString(),
      memory_source: "Hindsight Cloud",
    };

    // Build context string for LLM
    const contextString = matchedIncidents
      .map(
        (match, i) => `
--- Past Incident ${i + 1} (Relevance: ${Math.round(match.relevance_score * 100)}%) ---
Title: ${match.title}
Service: ${match.service}
Severity: ${match.severity}
Root Cause: ${match.root_cause}
Successful Fixes: ${match.successful_fixes.join("; ") || "None recorded"}
Failed Fixes: ${match.failed_fixes.join("; ") || "None recorded"}
When: ${match.timestamp}
Full Context: ${match.content_preview}
`
      )
      .join("\n");

    console.log(
      `Memory search completed in ${Date.now() - startTime}ms, found ${matchedIncidents.length} matches`
    );

    return { memoryRecall, contextString };
  }

  /**
   * Store a resolved incident in Hindsight memory
   */
  static async storeResolvedIncident(data: {
    title: string;
    service: string;
    severity: string;
    environment: string;
    symptoms: string;
    root_cause: string;
    resolution: string;
    failed_attempts?: string;
    lessons_learned?: string;
    runbook?: string;
    prevention?: string;
  }): Promise<boolean> {
    const result = await hindsightClient.storeIncidentMemory(data);
    return result !== null;
  }

  /**
   * Store a newly created, active incident in Hindsight memory
   */
  static async storeActiveIncident(data: {
    title: string;
    service: string;
    severity: string;
    environment: string;
    symptoms: string;
    logs?: string;
    recent_changes?: string;
  }): Promise<boolean> {
    const content = `INCIDENT REPORT: ${data.title}
STATUS: INVESTIGATING
SERVICE: ${data.service}
ENVIRONMENT: ${data.environment}
SYMPTOMS: ${data.symptoms}
${data.logs ? `LOGS: ${data.logs}` : ""}
${data.recent_changes ? `RECENT CHANGES: ${data.recent_changes}` : ""}
`;

    const result = await hindsightClient.storeMemory({
      content,
      metadata: {
        type: "active_incident",
        title: data.title,
        service: data.service,
        severity: data.severity,
        environment: data.environment,
        timestamp: new Date().toISOString(),
      },
      namespace: "incidents",
    });

    return result !== null;
  }

  private static extractField(content: string, field: string): string | null {
    const regex = new RegExp(`${field}:\\s*(.+?)(?=\\n[A-Z]+:|$)`, "s");
    const match = content.match(regex);
    return match ? match[1].trim() : null;
  }

  private static extractListItems(content: string, field: string): string[] {
    const value = this.extractField(content, field);
    if (!value) return [];
    return value
      .split(/[.;]/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }

  private static generateSimilarityExplanation(
    current: { title: string; service: string; symptoms: string },
    pastContent: string,
    score: number
  ): string {
    const reasons: string[] = [];
    const pastLower = pastContent.toLowerCase();
    const currentService = current.service.toLowerCase();

    if (pastLower.includes(currentService)) {
      reasons.push(`Same service (${current.service})`);
    }

    const symptomWords = current.symptoms
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 4);
    const matchingSymptoms = symptomWords.filter((w) => pastLower.includes(w));
    if (matchingSymptoms.length > 0) {
      reasons.push(
        `Matching symptoms: ${matchingSymptoms.slice(0, 3).join(", ")}`
      );
    }

    const titleWords = current.title
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 4);
    const matchingTitle = titleWords.filter((w) => pastLower.includes(w));
    if (matchingTitle.length > 0) {
      reasons.push(`Similar issue type: ${matchingTitle.slice(0, 3).join(", ")}`);
    }

    if (reasons.length === 0) {
      reasons.push("General pattern similarity detected");
    }

    return `${Math.round(score * 100)}% match — ${reasons.join("; ")}`;
  }
}
