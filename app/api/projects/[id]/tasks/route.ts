import { NextRequest, NextResponse } from "next/server";
import {
  getTasksByProjectId,
  createProjectTask,
} from "@/lib/googleSheets";
import { projectTaskSchema } from "@/lib/schemas";
import { getProjectById } from "@/lib/googleSheets";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const tasks = await getTasksByProjectId(id);
    return NextResponse.json(tasks);
  } catch (error) {
    console.error("GET /api/projects/[id]/tasks error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch tasks" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const project = await getProjectById(id);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = projectTaskSchema.parse(body);

    const task = await createProjectTask({
      projectId: id,
      projectName: project.projectName,
      taskName: parsed.taskName,
      allocatedHours: parsed.allocatedHours,
    });

    return NextResponse.json(task, { status: 201 });
  } catch (error) {
    console.error("POST /api/projects/[id]/tasks error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create task" },
      { status: 400 }
    );
  }
}
