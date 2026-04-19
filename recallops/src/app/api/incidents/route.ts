// ==========================================
// Incidents API
// GET: List incidents, POST: Create incident
// ==========================================

import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { MemoryService } from "@/lib/services/memory";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: incidents, error } = await supabase
      .from("incidents")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching incidents:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ incidents: incidents || [] });
  } catch (err) {
    console.error("Incidents GET error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { title, service_name, severity, environment, symptoms, logs, recent_changes } = body;

    if (!title || !service_name || !severity || !environment || !symptoms) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const incidentId = uuidv4();

    const { data: incident, error } = await supabase
      .from("incidents")
      .insert({
        id: incidentId,
        user_id: user.id,
        title,
        service_name,
        severity,
        environment,
        status: "investigating",
        symptoms,
        logs: logs || null,
        recent_changes: recent_changes || null,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating incident:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Create initial user message in PostgreSQL
    await supabase.from("incident_messages").insert({
      id: uuidv4(),
      incident_id: incidentId,
      role: "user",
      content: `**New Incident Reported**\n\n**Title:** ${title}\n**Service:** ${service_name}\n**Severity:** ${severity}\n**Environment:** ${environment}\n\n**Symptoms:**\n${symptoms}${logs ? `\n\n**Logs:**\n${logs}` : ""}${recent_changes ? `\n\n**Recent Changes:**\n${recent_changes}` : ""}`,
      metadata: null,
    });

    // CRITICAL: Immediately store investigating incident in Hindsight Memory
    await MemoryService.storeActiveIncident({
      title,
      service: service_name,
      severity,
      environment,
      symptoms,
      logs: logs || undefined,
      recent_changes: recent_changes || undefined,
    });

    return NextResponse.json({ incident }, { status: 201 });
  } catch (err) {
    console.error("Incidents POST error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
