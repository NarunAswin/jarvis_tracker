import { NextResponse } from "next/server";
import {
  getProjects,
  getProjectTasks,
  getTimeEntries,
} from "@/lib/googleSheets";

export async function GET() {
  try {
    const [projects, tasks, timeEntries] = await Promise.all([
      getProjects(),
      getProjectTasks(),
      getTimeEntries(),
    ]);

    return NextResponse.json({
      projects,
      tasks,
      timeEntries,
    });
  } catch (error) {
    console.error("GET /api/dashboard error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch dashboard data" },
      { status: 500 }
    );
  }
}
