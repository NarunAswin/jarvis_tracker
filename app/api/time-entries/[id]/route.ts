import { NextRequest, NextResponse } from "next/server";
import {
  deleteTimeEntry,
  getProjectById,
  getTaskById,
  getTimeEntryById,
  updateTimeEntry,
} from "@/lib/googleSheets";
import { timeEntrySchema } from "@/lib/schemas";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const entry = await getTimeEntryById(id);
    if (!entry) {
      return NextResponse.json({ error: "Time entry not found" }, { status: 404 });
    }
    return NextResponse.json(entry);
  } catch (error) {
    console.error("GET /api/time-entries/[id] error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch time entry" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = timeEntrySchema.partial().parse(body);

    const existing = await getTimeEntryById(id);
    if (!existing) {
      return NextResponse.json({ error: "Time entry not found" }, { status: 404 });
    }

    const projectId = parsed.projectId || existing.projectId;
    const taskId = parsed.taskId || existing.taskId;

    const project = await getProjectById(projectId);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const task = await getTaskById(taskId);
    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const result = await updateTimeEntry(id, {
      ...parsed,
      projectName: project.projectName,
      taskName: task.taskName,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("PUT /api/time-entries/[id] error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update time entry" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await deleteTimeEntry(id);
    return NextResponse.json(result);
  } catch (error) {
    console.error("DELETE /api/time-entries/[id] error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete time entry" },
      { status: 400 }
    );
  }
}
