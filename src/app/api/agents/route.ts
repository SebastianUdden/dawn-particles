import { NextResponse } from "next/server";
import { readAllAgentStatuses } from "@/lib/agent-status-writer";

export async function GET() {
  try {
    const agents = await readAllAgentStatuses();

    const source = agents.length > 0 ? "file" : "none";

    return NextResponse.json(
      { agents, source },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("[api/agents] Failed to read agent statuses:", error);

    return NextResponse.json(
      { error: "Failed to read agent statuses", agents: [], source: "none" },
      { status: 500 },
    );
  }
}
