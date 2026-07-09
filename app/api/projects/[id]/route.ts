import { NextRequest, NextResponse } from "next/server";
import {
  deleteProject,
  getProjectById,
  getTasksByProjectId,
  updateProject,
  updateProjectTask,
  createProjectTask,
  deleteProjectTask,
} from "@/lib/googleSheets";
import { projectSchema } from "@/lib/schemas";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const project = await getProjectById(id);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    return NextResponse.json(project);
  } catch (error) {
    console.error("GET /api/projects/[id] error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch project" },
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
    const parsed = projectSchema.partial().parse(body);

    // Update core project fields
    const project = await updateProject(id, {
      projectName: parsed.projectName,
      clientName: parsed.clientName,
      description: parsed.description,
      status: parsed.status,
    });

    // If tasks array provided, reconcile tasks
    if (parsed.tasks && parsed.tasks.length > 0) {
      const existingTasks = await getTasksByProjectId(id);

      // Tasks in body have optional taskId to distinguish new vs existing
      const bodyTasks = body.tasks as Array<{
        id?: string;
        taskName: string;
        allocatedHours: number;
      }>;

      const bodyTaskIds = bodyTasks.filter((t) => t.id).map((t) => t.id!);

      // Delete tasks removed from the form (warn but allow)
      for (const existing of existingTasks) {
        if (!bodyTaskIds.includes(existing.id)) {
          await deleteProjectTask(existing.id);
        }
      }

      // Update or create tasks
      for (const t of bodyTasks) {
        if (t.id) {
          // Update existing task
          await updateProjectTask(t.id, {
            taskName: t.taskName,
            allocatedHours: t.allocatedHours,
          });
        } else {
          // Create new task
          await createProjectTask({
            projectId: id,
            projectName: project.projectName,
            taskName: t.taskName,
            allocatedHours: t.allocatedHours,
          });
        }
      }
    }

    // Return the updated project (totals will be recalculated by updateProject)
    const updated = await getProjectById(id);
    return NextResponse.json(updated);
  } catch (error) {
    console.error("PUT /api/projects/[id] error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update project" },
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
    await deleteProject(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/projects/[id] error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete project" },
      { status: 400 }
    );
  }
}
