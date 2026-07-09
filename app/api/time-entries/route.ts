import { NextRequest, NextResponse } from "next/server";
import {
  createTimeEntry,
  getProjects,
  getTimeEntries,
} from "@/lib/googleSheets";
import { timeEntrySchema } from "@/lib/schemas";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId") || undefined;
    const employeeName = searchParams.get("employee") || undefined;
    const month = searchParams.get("month") || undefined;
    const search = searchParams.get("search")?.toLowerCase();

    let entries = await getTimeEntries({ projectId, employeeName, month });

    if (search) {
      entries = entries.filter(
        (e) =>
          e.projectName.toLowerCase().includes(search) ||
          e.employeeName.toLowerCase().includes(search) ||
          e.taskTitle.toLowerCase().includes(search) ||
          e.taskDescription.toLowerCase().includes(search)
      );
    }

    return NextResponse.json(entries);
  } catch (error) {
    console.error("GET /api/time-entries error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch time entries" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = timeEntrySchema.parse(body);

    const project = (await getProjects()).find((p) => p.id === parsed.projectId);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const result = await createTimeEntry({
      projectId: parsed.projectId,
      projectName: project.projectName,
      employeeName: parsed.employeeName,
      date: parsed.date,
      taskTitle: parsed.taskTitle,
      taskDescription: parsed.taskDescription || "",
      hoursWorked: parsed.hoursWorked,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("POST /api/time-entries error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create time entry" },
      { status: 400 }
    );
  }
}
