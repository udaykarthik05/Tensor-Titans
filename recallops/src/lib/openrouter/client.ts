// ==========================================
// OpenRouter LLM Client
// Uses free models (Gemini) via OpenRouter API
// ==========================================

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || "";
const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface OpenRouterResponse {
  choices: {
    message: {
      content: string;
    };
  }[];
}

class OpenRouterClient {
  private apiKey: string;

  constructor() {
    this.apiKey = OPENROUTER_API_KEY;
  }

  async chat(messages: ChatMessage[], model?: string): Promise<string> {
    const selectedModel = model || "openrouter/free";

    try {
      const response = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
          "HTTP-Referer": "https://recallops.vercel.app",
          "X-Title": "RecallOps Incident Response Agent",
        },
        body: JSON.stringify({
          model: selectedModel,
          messages,
          temperature: 0.3,
          max_tokens: 4096,
        }),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        console.error(`OpenRouter API error: ${response.status}`, errorBody);
        return this.getFallbackResponse();
      }

      const data: OpenRouterResponse = await response.json();
      return data.choices[0]?.message?.content || this.getFallbackResponse();
    } catch (error) {
      console.error("OpenRouter request failed:", error);
      return this.getFallbackResponse();
    }
  }

  /**
   * Generate incident analysis using memory context
   */
  async analyzeIncident(
    incident: {
      title: string;
      service: string;
      severity: string;
      environment: string;
      symptoms: string;
      logs?: string;
      recent_changes?: string;
    },
    memoryContext: string,
    userMessage?: string
  ): Promise<string> {
    const systemPrompt = `You are RecallOps, an expert AI Incident Response Agent for DevOps teams. You have access to a memory system that stores past incidents, root causes, and resolutions.

Your job is to analyze the current incident using past memory to provide actionable guidance. You MUST reference past incidents from memory in your response.

CRITICAL: You must respond in valid JSON format with this exact structure:
{
  "likely_root_cause": "string - the most probable root cause based on patterns from past incidents and current evidence",
  "similar_past_incidents": [
    {
      "title": "string",
      "service": "string",
      "severity": "string",
      "root_cause": "string",
      "resolution": "string",
      "similarity_score": 0.85,
      "match_reason": "string - explain WHY this past incident is relevant"
    }
  ],
  "what_worked_before": ["string - specific fixes that resolved similar issues in the past"],
  "what_failed_before": ["string - approaches that were tried but did NOT work"],
  "recommended_next_steps": ["string - ordered list of actions to take right now"],
  "confidence_score": 0.82,
  "match_explanation": "string - detailed explanation of WHY these past incidents match and what patterns were detected",
  "patterns_detected": ["string - recurring patterns observed across similar incidents"],
  "signals": ["string - specific signals/indicators that point to the root cause"]
}

Rules:
1. ALWAYS reference specific past incidents from the memory context provided
2. If no past incidents match, say so explicitly and provide general analysis
3. Explain the reasoning behind your confidence score
4. Be specific and actionable in your recommendations
5. Mention what FAILED in similar past incidents so the team doesn't repeat mistakes
6. Output ONLY valid JSON, no markdown, no code fences`;

    const userContent = `## CURRENT INCIDENT
Title: ${incident.title}
Service: ${incident.service}
Severity: ${incident.severity}
Environment: ${incident.environment}
Symptoms: ${incident.symptoms}
${incident.logs ? `Logs:\n${incident.logs}` : ""}
${incident.recent_changes ? `Recent Changes:\n${incident.recent_changes}` : ""}

## MEMORY CONTEXT (Past Incidents Retrieved from RecallOps Memory)
${memoryContext || "No similar past incidents found in memory."}

${userMessage ? `## ADDITIONAL CONTEXT FROM ENGINEER\n${userMessage}` : ""}

Analyze this incident. Reference the memory context to provide the most accurate analysis possible. Respond in JSON.`;

    return this.chat([
      { role: "system", content: systemPrompt },
      { role: "user", content: userContent },
    ]);
  }

  /**
   * Generate postmortem from incident data
   */
  async generatePostmortem(
    incident: {
      title: string;
      service: string;
      severity: string;
      environment: string;
      symptoms: string;
      created_at: string;
    },
    resolution: {
      actual_root_cause: string;
      actions_taken: string;
      successful_fix: string;
      failed_attempts?: string;
      lessons_learned?: string;
      prevention_steps?: string;
    },
    messages: { role: string; content: string; created_at: string }[]
  ): Promise<string> {
    const systemPrompt = `You are RecallOps, an expert at writing incident postmortems. Generate a comprehensive postmortem document.

Respond in valid JSON with this exact structure:
{
  "summary": "string - executive summary of the incident",
  "impact": "string - what was the user/business impact",
  "root_cause": "string - detailed root cause analysis",
  "timeline": [
    {"time": "HH:MM", "event": "string", "action": "string"}
  ],
  "resolution": "string - how was it fixed",
  "prevention": "string - steps to prevent recurrence",
  "lessons_learned": "string - key takeaways"
}

Output ONLY valid JSON.`;

    const userContent = `Generate a postmortem for this incident:

INCIDENT:
- Title: ${incident.title}
- Service: ${incident.service}
- Severity: ${incident.severity}
- Environment: ${incident.environment}
- Reported Symptoms: ${incident.symptoms}
- Started: ${incident.created_at}

RESOLUTION:
- Root Cause: ${resolution.actual_root_cause}
- Actions Taken: ${resolution.actions_taken}
- Fix Applied: ${resolution.successful_fix}
${resolution.failed_attempts ? `- Failed Attempts: ${resolution.failed_attempts}` : ""}
${resolution.lessons_learned ? `- Lessons: ${resolution.lessons_learned}` : ""}
${resolution.prevention_steps ? `- Prevention: ${resolution.prevention_steps}` : ""}

INVESTIGATION TIMELINE (Messages):
${messages.map((m) => `[${m.created_at}] ${m.role}: ${m.content.substring(0, 200)}`).join("\n")}`;

    return this.chat([
      { role: "system", content: systemPrompt },
      { role: "user", content: userContent },
    ]);
  }

  private getFallbackResponse(): string {
    return JSON.stringify({
      likely_root_cause: "Unable to generate analysis at this time. Please check your OpenRouter API key configuration.",
      similar_past_incidents: [],
      what_worked_before: ["Check service logs", "Verify recent deployments", "Review monitoring dashboards"],
      what_failed_before: [],
      recommended_next_steps: [
        "Check the service health dashboard",
        "Review recent deployment logs",
        "Check for related alerts in monitoring",
        "Verify infrastructure status",
        "Contact the on-call engineer for the affected service",
      ],
      confidence_score: 0.1,
      match_explanation: "AI analysis unavailable. Please configure your OpenRouter API key to enable memory-powered analysis.",
      patterns_detected: [],
      signals: [],
    });
  }
}

export const openRouterClient = new OpenRouterClient();
