// ==========================================
// Incident Resolution API
// POST: Resolve an incident and store in memory
// ==========================================

import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { MemoryService } from "@/lib/services/memory";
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

    const {
      actual_root_cause,
      actions_taken,
      successful_fix,
      failed_attempts,
      runbook_used,
      prevention_steps,
      lessons_learned,
    } = body;

    if (!actual_root_cause || !actions_taken || !successful_fix) {
      return NextResponse.json(
        { error: "Missing required fields: actual_root_cause, actions_taken, successful_fix" },
        { status: 400 }
      );
    }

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

    // Store resolution in Supabase
    const { data: resolution, error: resolutionError } = await supabase
      .from("incident_resolutions")
      .insert({
        id: uuidv4(),
        incident_id: id,
        actual_root_cause,
        actions_taken,
        successful_fix,
        failed_attempts: failed_attempts || null,
        runbook_used: runbook_used || null,
        prevention_steps: prevention_steps || null,
        lessons_learned: lessons_learned || null,
        resolved_by: user.id,
      })
      .select()
      .single();

    if (resolutionError) {
      console.error("Error storing resolution:", resolutionError);
      return NextResponse.json({ error: resolutionError.message }, { status: 500 });
    }

    // Update incident status to resolved
    await supabase
      .from("incidents")
      .update({ status: "resolved", updated_at: new Date().toISOString() })
      .eq("id", id);

    // Store resolution as a system message
    await supabase.from("incident_messages").insert({
      id: uuidv4(),
      incident_id: id,
      role: "system",
      content: `✅ **Incident Resolved**\n\n**Root Cause:** ${actual_root_cause}\n**Fix Applied:** ${successful_fix}\n**Actions Taken:** ${actions_taken}${lessons_learned ? `\n**Lessons Learned:** ${lessons_learned}` : ""}`,
    });

    // **CRITICAL: Store in Hindsight Memory for future recall**
    const memoryStored = await MemoryService.storeResolvedIncident({
      title: incident.title,
      service: incident.service_name,
      severity: incident.severity,
      environment: incident.environment,
      symptoms: incident.symptoms,
      root_cause: actual_root_cause,
      resolution: successful_fix,
      failed_attempts: failed_attempts || undefined,
      lessons_learned: lessons_learned || undefined,
      runbook: runbook_used || undefined,
      prevention: prevention_steps || undefined,
    });

    return NextResponse.json({
      resolution,
      memory_stored: memoryStored,
      message: "Incident resolved and stored in memory for future reference",
    });
  } catch (err) {
    console.error("Resolution error:", err);
    return NextResponse.json(
      { error: "Resolution failed" },
      { status: 500 }
    );
  }
}
