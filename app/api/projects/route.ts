import { NextRequest, NextResponse } from "next/server";
import {
  createProject,
  createProjectTask,
  getProjects,
} from "@/lib/googleSheets";
import { projectSchema } from "@/lib/schemas";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.toLowerCase();
    const status = searchParams.get("status");
    const sortBy = searchParams.get("sortBy") || "createdDate";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    let projects = await getProjects();

    if (search) {
      projects = projects.filter(
        (p) =>
          p.projectName.toLowerCase().includes(search) ||
          p.clientName.toLowerCase().includes(search) ||
          p.description.toLowerCase().includes(search)
      );
    }

    if (status && status !== "all") {
      projects = projects.filter((p) => p.status === status);
    }

    projects.sort((a, b) => {
      const aVal = a[sortBy as keyof typeof a];
      const bVal = b[sortBy as keyof typeof b];
      if (typeof aVal === "number" && typeof bVal === "number") {
        return sortOrder === "asc" ? aVal - bVal : bVal - aVal;
      }
      const aStr = String(aVal);
      const bStr = String(bVal);
      return sortOrder === "asc"
        ? aStr.localeCompare(bStr)
        : bStr.localeCompare(aStr);
    });

    return NextResponse.json(projects);
  } catch (error) {
    console.error("GET /api/projects error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch projects" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = projectSchema.parse(body);

    // Create the project first (without tasks)
    const project = await createProject({
      projectName: parsed.projectName,
      clientName: parsed.clientName,
      description: parsed.description || "",
      status: parsed.status,
    });

    // Create each task under the project
    const tasks = await Promise.all(
      parsed.tasks.map((t) =>
        createProjectTask({
          projectId: project.id,
          projectName: project.projectName,
          taskName: t.taskName,
          allocatedHours: t.allocatedHours,
        })
      )
    );

    // Sync project totals from newly created tasks
    const { syncProjectFromTasks } = await import("@/lib/googleSheets");
    await syncProjectFromTasks(project.id);
    const updatedProject = await import("@/lib/googleSheets").then((m) =>
      m.getProjectById(project.id)
    );

    return NextResponse.json({ project: updatedProject, tasks }, { status: 201 });
  } catch (error) {
    console.error("POST /api/projects error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create project" },
      { status: 400 }
    );
  }
}
