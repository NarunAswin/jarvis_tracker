"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Pencil,
  Clock,
  AlertTriangle,
  ListTodo,
  Plus,
  TrendingUp,
  Timer,
} from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/header";
import { ProjectTaskTable } from "@/components/projects/project-task-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/dashboard/stat-card";
import { Progress } from "@/components/ui/progress";
import { formatDate, formatHours, getPercentage } from "@/lib/utils";
import type { Project, ProjectTask, TimeEntry } from "@/lib/types";

export default function ProjectDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [projectRes, tasksRes, entriesRes] = await Promise.all([
        fetch(`/api/projects/${id}`),
        fetch(`/api/projects/${id}/tasks`),
        fetch(`/api/time-entries?projectId=${id}`),
      ]);
      if (!projectRes.ok) throw new Error("Project not found");
      setProject(await projectRes.json());
      if (tasksRes.ok) setTasks(await tasksRes.json());
      if (entriesRes.ok) setEntries(await entriesRes.json());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load project");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleDeleteEntry = async (entryId: string) => {
    try {
      const res = await fetch(`/api/time-entries/${entryId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      if (data.warning) {
        toast.warning(
          `Task "${data.warning.taskName}" exceeded allocation by ${formatHours(data.warning.overBy)}h`
        );
      } else {
        toast.success("Time entry deleted");
      }
      fetchData();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      const res = await fetch(`/api/projects/${id}/tasks/${taskId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      toast.success("Task deleted");
      fetchData();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    }
  };

  const pct = project
    ? getPercentage(project.consumedHours, project.estimatedHours)
    : 0;
  const isOver = project ? project.remainingHours < 0 : false;

  return (
    <div>
      <Header
        title={loading ? "Loading..." : project?.projectName || "Project"}
        description={project?.clientName}
      />

      <div className="space-y-6 p-6">
        {/* Top action bar */}
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="ghost" asChild>
            <Link href="/projects">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Link>
          </Button>
          {project && (
            <>
              <Badge
                variant={
                  project.status === "Active"
                    ? "success"
                    : project.status === "On Hold"
                      ? "warning"
                      : "default"
                }
              >
                {project.status}
              </Badge>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/projects/${id}/edit`}>
                  <Pencil className="h-4 w-4" />
                  Edit
                </Link>
              </Button>
              <Button size="sm" asChild>
                <Link href={`/time-entries?projectId=${id}`}>
                  <Clock className="h-4 w-4" />
                  Log Time
                </Link>
              </Button>
            </>
          )}
        </div>

        {/* Over-allocation warning */}
        {isOver && (
          <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
            <div className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              <span className="font-medium">Allocation Exceeded</span>
            </div>
            <p className="mt-1 text-sm text-destructive/80">
              This project has exceeded its allocated hours by{" "}
              {formatHours(Math.abs(project!.remainingHours))}h.
            </p>
          </div>
        )}

        {/* Stat cards */}
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
        ) : project ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                title="Estimated Hours"
                value={`${formatHours(project.estimatedHours)}h`}
                icon={Timer}
              />
              <StatCard
                title="Consumed Hours"
                value={`${formatHours(project.consumedHours)}h`}
                icon={TrendingUp}
              />
              <StatCard
                title="Remaining Hours"
                value={`${formatHours(project.remainingHours)}h`}
                icon={Clock}
                iconClassName={isOver ? "bg-destructive/10" : undefined}
              />
              <StatCard
                title="Total Tasks"
                value={tasks.length}
                icon={ListTodo}
              />
            </div>

            {/* Progress bar */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Overall Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>{pct}% consumed</span>
                    <span className="text-muted-foreground">
                      {formatHours(project.consumedHours)} /{" "}
                      {formatHours(project.estimatedHours)} hours
                    </span>
                  </div>
                  <Progress
                    value={Math.min(pct, 100)}
                    className="h-3"
                    indicatorClassName={
                      pct > 100
                        ? "bg-destructive"
                        : pct > 80
                          ? "bg-amber-500"
                          : undefined
                    }
                  />
                </div>
                {project.description && (
                  <p className="mt-4 text-sm text-muted-foreground">
                    {project.description}
                  </p>
                )}
                <p className="mt-2 text-xs text-muted-foreground">
                  Created {formatDate(project.createdDate)}
                </p>
              </CardContent>
            </Card>

            {/* Task breakdown — Jira style */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ListTodo className="h-4 w-4" />
                  Task Breakdown
                </CardTitle>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/projects/${id}/edit`}>
                    <Plus className="h-4 w-4" />
                    Manage Tasks
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <ProjectTaskTable
                  projectId={id}
                  tasks={tasks}
                  entries={entries}
                  onDeleteTask={handleDeleteTask}
                  onDeleteEntry={handleDeleteEntry}
                />
              </CardContent>
            </Card>
          </>
        ) : (
          <p className="text-muted-foreground">Project not found</p>
        )}
      </div>
    </div>
  );
}
