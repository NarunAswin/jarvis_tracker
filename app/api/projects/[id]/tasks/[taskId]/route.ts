import { NextRequest, NextResponse } from "next/server";
import {
  getTaskById,
  updateProjectTask,
  deleteProjectTask,
} from "@/lib/googleSheets";
import { updateProjectTaskSchema } from "@/lib/schemas";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; taskId: string }> }
) {
  try {
    const { taskId } = await params;
    const task = await getTaskById(taskId);
    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    return NextResponse.json(task);
  } catch (error) {
    console.error("GET /api/projects/[id]/tasks/[taskId] error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch task" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; taskId: string }> }
) {
  try {
    const { taskId } = await params;
    const body = await request.json();
    const parsed = updateProjectTaskSchema.parse(body);
    const task = await updateProjectTask(taskId, parsed);
    return NextResponse.json(task);
  } catch (error) {
    console.error("PUT /api/projects/[id]/tasks/[taskId] error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update task" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; taskId: string }> }
) {
  try {
    const { taskId } = await params;
    const task = await getTaskById(taskId);
    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    await deleteProjectTask(taskId);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/projects/[id]/tasks/[taskId] error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete task" },
      { status: 400 }
    );
  }
}
