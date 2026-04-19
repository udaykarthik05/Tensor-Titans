// ==========================================
// Incident Analysis API
// POST: Trigger memory-powered incident analysis
// ==========================================

import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { AnalysisService } from "@/lib/services/analysis";
import { v4 as uuidv4 } from "uuid";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { user_message } = body;

    // Fetch the incident
    const { data: incident, error: incidentError } = await supabase
      .from("incidents")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (incidentError || !incident) {
      return NextResponse.json({ error: "Incident not found" }, { status: 404 });
    }

    // If user sent a follow-up message, store it
    if (user_message) {
      await supabase.from("incident_messages").insert({
        id: uuidv4(),
        incident_id: id,
        role: "user",
        content: user_message,
      });
    }

    // Run the full analysis pipeline (Memory → LLM → Response)
    const result = await AnalysisService.analyzeIncident(
      {
        id: incident.id,
        title: incident.title,
        service_name: incident.service_name,
        severity: incident.severity,
        environment: incident.environment,
        symptoms: incident.symptoms,
        logs: incident.logs || undefined,
        recent_changes: incident.recent_changes || undefined,
      },
      user_message
    );

    // Store the assistant message
    await supabase.from("incident_messages").insert({
      id: result.message.id,
      incident_id: id,
      role: "assistant",
      content: result.message.content,
      metadata: result.message.metadata,
    });

    // Store the analysis
    await supabase.from("incident_analysis").insert({
      id: uuidv4(),
      incident_id: id,
      likely_root_cause: result.analysis.likely_root_cause,
      confidence_score: result.analysis.confidence_score,
      match_explanation: result.analysis.match_explanation,
      similar_incidents: result.analysis.similar_past_incidents,
      what_worked: result.analysis.what_worked_before,
      what_failed: result.analysis.what_failed_before,
      recommended_steps: result.analysis.recommended_next_steps,
      patterns_detected: result.analysis.patterns_detected,
      signals: result.analysis.signals,
      memory_recall: result.memory_recall,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("Analysis error:", err);
    return NextResponse.json(
      { error: "Analysis failed" },
      { status: 500 }
    );
  }
}
