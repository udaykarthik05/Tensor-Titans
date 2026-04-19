// ==========================================
// Single Incident API
// GET: Fetch incident with messages
// PATCH: Update incident status
// ==========================================

import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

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

    const { data: incident, error: incidentError } = await supabase
      .from("incidents")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (incidentError || !incident) {
      return NextResponse.json({ error: "Incident not found" }, { status: 404 });
    }

    const { data: messages } = await supabase
      .from("incident_messages")
      .select("*")
      .eq("incident_id", id)
      .order("created_at", { ascending: true });

    const { data: resolution } = await supabase
      .from("incident_resolutions")
      .select("*")
      .eq("incident_id", id)
      .single();

    const { data: analysis } = await supabase
      .from("incident_analysis")
      .select("*")
      .eq("incident_id", id)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    return NextResponse.json({
      incident,
      messages: messages || [],
      resolution: resolution || null,
      analysis: analysis || null,
    });
  } catch (err) {
    console.error("Incident GET error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(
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

    const { data: incident, error } = await supabase
      .from("incidents")
      .update({ ...body, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ incident });
  } catch (err) {
    console.error("Incident PATCH error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
