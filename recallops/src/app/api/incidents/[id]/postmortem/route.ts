// ==========================================
// Postmortem Generation API
// POST: Auto-generate postmortem using AI
// ==========================================

import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { openRouterClient } from "@/lib/openrouter/client";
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

    // Fetch incident
    const { data: incident } = await supabase
      .from("incidents")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (!incident) {
      return NextResponse.json({ error: "Incident not found" }, { status: 404 });
    }

    // Fetch resolution
    const { data: resolution } = await supabase
      .from("incident_resolutions")
      .select("*")
      .eq("incident_id", id)
      .single();

    if (!resolution) {
      return NextResponse.json(
        { error: "Incident must be resolved before generating postmortem" },
        { status: 400 }
      );
    }

    // Fetch messages for timeline
    const { data: messages } = await supabase
      .from("incident_messages")
      .select("role, content, created_at")
      .eq("incident_id", id)
      .order("created_at", { ascending: true });

    // Generate postmortem using LLM
    const rawPostmortem = await openRouterClient.generatePostmortem(
      {
        title: incident.title,
        service: incident.service_name,
        severity: incident.severity,
        environment: incident.environment,
        symptoms: incident.symptoms,
        created_at: incident.created_at,
      },
      {
        actual_root_cause: resolution.actual_root_cause,
        actions_taken: resolution.actions_taken,
        successful_fix: resolution.successful_fix,
        failed_attempts: resolution.failed_attempts || undefined,
        lessons_learned: resolution.lessons_learned || undefined,
        prevention_steps: resolution.prevention_steps || undefined,
      },
      messages || []
    );

    // Parse the postmortem
    let postmortemData;
    try {
      let cleaned = rawPostmortem.trim();
      if (cleaned.startsWith("```json")) {
        cleaned = cleaned.replace(/^```json\s*/, "").replace(/\s*```$/, "");
      } else if (cleaned.startsWith("```")) {
        cleaned = cleaned.replace(/^```\s*/, "").replace(/\s*```$/, "");
      }
      postmortemData = JSON.parse(cleaned);
    } catch {
      postmortemData = {
        summary: rawPostmortem,
        impact: "See summary",
        root_cause: resolution.actual_root_cause,
        timeline: [],
        resolution: resolution.successful_fix,
        prevention: resolution.prevention_steps || "To be determined",
        lessons_learned: resolution.lessons_learned || "To be documented",
      };
    }

    // Store postmortem
    const { data: postmortem, error } = await supabase
      .from("postmortems")
      .insert({
        id: uuidv4(),
        incident_id: id,
        summary: postmortemData.summary,
        impact: postmortemData.impact,
        root_cause: postmortemData.root_cause,
        timeline: postmortemData.timeline,
        resolution: postmortemData.resolution,
        prevention: postmortemData.prevention,
        lessons_learned: postmortemData.lessons_learned,
      })
      .select()
      .single();

    if (error) {
      console.error("Error storing postmortem:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ postmortem });
  } catch (err) {
    console.error("Postmortem generation error:", err);
    return NextResponse.json(
      { error: "Postmortem generation failed" },
      { status: 500 }
    );
  }
}

export async function GET(
  _request: NextRequest,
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

    const { data: postmortem } = await supabase
      .from("postmortems")
      .select("*")
      .eq("incident_id", id)
      .single();

    if (!postmortem) {
      return NextResponse.json({ error: "Postmortem not found" }, { status: 404 });
    }

    return NextResponse.json({ postmortem });
  } catch (err) {
    console.error("Postmortem GET error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
