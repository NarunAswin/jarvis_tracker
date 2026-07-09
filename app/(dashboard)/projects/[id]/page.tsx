"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Pencil,
  Clock,
  AlertTriangle,
  Calendar,
} from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/header";
import { BurnDownChart } from "@/components/dashboard/charts";
import { TimeEntryTable } from "@/components/time-entries/time-entry-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/dashboard/stat-card";
import { formatDate, formatHours, getPercentage } from "@/lib/utils";
import type { Project, TimeEntry } from "@/lib/types";
import { parseISO, format } from "date-fns";

export default function ProjectDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [projectRes, entriesRes] = await Promise.all([
        fetch(`/api/projects/${id}`),
        fetch(`/api/time-entries?projectId=${id}`),
      ]);
      if (!projectRes.ok) throw new Error("Project not found");
      setProject(await projectRes.json());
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
          `${data.warning.projectName} exceeded allocation by ${formatHours(data.warning.overBy)}h`
        );
      } else {
        toast.success("Time entry deleted");
      }
      fetchData();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    }
  };

  const burnDownData = useMemo(() => {
    if (!project || entries.length === 0) return [];
    const sorted = [...entries].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    let cumulative = 0;
    const totalDays = sorted.length;
    return sorted.map((entry, i) => {
      cumulative += entry.hoursWorked;
      const ideal =
        project.allocatedHours -
        (project.allocatedHours / totalDays) * (i + 1);
      return {
        date: format(parseISO(entry.date), "MMM d"),
        remaining: Math.max(0, project.allocatedHours - cumulative),
        ideal: Math.max(0, ideal),
      };
    });
  }, [project, entries]);

  const pct = project
    ? getPercentage(project.clockedHours, project.allocatedHours)
    : 0;
  const isOver = project ? project.balanceHours < 0 : false;

  return (
    <div>
      <Header
        title={loading ? "Loading..." : project?.projectName || "Project"}
        description={project?.clientName}
      />

      <div className="space-y-6 p-6">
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

        {isOver && (
          <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
            <div className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              <span className="font-medium">Allocation Exceeded</span>
            </div>
            <p className="mt-1 text-sm text-destructive/80">
              This project has exceeded its allocated hours by{" "}
              {formatHours(Math.abs(project!.balanceHours))}h.
            </p>
          </div>
        )}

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
                title="Allocated Hours"
                value={`${formatHours(project.allocatedHours)}h`}
                icon={Clock}
              />
              <StatCard
                title="Clocked Hours"
                value={`${formatHours(project.clockedHours)}h`}
                icon={Clock}
              />
              <StatCard
                title="Consumed Hours"
                value={`${formatHours(project.consumedHours)}h`}
                icon={Clock}
              />
              <StatCard
                title="Balance Hours"
                value={`${formatHours(project.balanceHours)}h`}
                icon={Clock}
                iconClassName={isOver ? "bg-destructive/10" : undefined}
              />
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>{pct}% used</span>
                    <span className="text-muted-foreground">
                      {formatHours(project.clockedHours)} /{" "}
                      {formatHours(project.allocatedHours)} hours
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

            {burnDownData.length > 0 && (
              <BurnDownChart
                data={burnDownData}
                title="Project Burn-down Chart"
              />
            )}

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">Recent Time Entries</CardTitle>
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  {entries.length} entries
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <TimeEntryTable
                  entries={entries.slice(0, 20)}
                  onDelete={handleDeleteEntry}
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
