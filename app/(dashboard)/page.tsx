"use client";

import { useEffect, useState } from "react";
import {
  FolderKanban,
  Clock,
  Timer,
  TrendingUp,
  AlertTriangle,
  Activity,
} from "lucide-react";
import { Header } from "@/components/layout/header";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/stat-card";
import {
  HoursByProjectChart,
  ProjectUtilizationChart,
  WeeklyHoursChart,
  MonthlyHoursChart,
} from "@/components/dashboard/charts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatHours } from "@/lib/utils";
import type {
  ActivityItem,
  ChartDataPoint,
  DashboardStats,
  MonthlyHoursData,
  Project,
  TimeEntry,
  WeeklyHoursData,
} from "@/lib/types";
import Link from "next/link";

interface DashboardData {
  stats: DashboardStats;
  hoursByProject: ChartDataPoint[];
  utilization: ChartDataPoint[];
  weeklyHours: WeeklyHoursData[];
  monthlyHours: MonthlyHoursData[];
  activities: ActivityItem[];
  lowBalanceProjects: Project[];
  overAllocated: Project[];
  recentEntries: TimeEntry[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load dashboard");
        return res.json();
      })
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <Header
        title="Dashboard"
        description="Overview of projects, hours, and team activity"
      />

      <div className="space-y-6 p-6">
        {error && (
          <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
            {error}. Check your Google Sheets configuration in Settings.
          </div>
        )}

        {(data?.overAllocated?.length ?? 0) > 0 && (
          <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-4">
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
              <AlertTriangle className="h-5 w-5" />
              <span className="font-medium">Hours Allocation Warning</span>
            </div>
            <ul className="mt-2 space-y-1 text-sm text-amber-700/80 dark:text-amber-400/80">
              {data!.overAllocated.map((p) => (
                <li key={p.id}>
                  <Link href={`/projects/${p.id}`} className="hover:underline">
                    {p.projectName}
                  </Link>{" "}
                  exceeded allocation by {formatHours(Math.abs(p.balanceHours))}h
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <StatCardSkeleton key={i} />
            ))
          ) : (
            <>
              <StatCard
                title="Total Projects"
                value={data?.stats.totalProjects ?? 0}
                icon={FolderKanban}
              />
              <StatCard
                title="Allocated Hours"
                value={`${formatHours(data?.stats.allocatedHours ?? 0)}h`}
                icon={Timer}
              />
              <StatCard
                title="Clocked Hours"
                value={`${formatHours(data?.stats.clockedHours ?? 0)}h`}
                icon={Clock}
              />
              <StatCard
                title="Consumed Hours"
                value={`${formatHours(data?.stats.consumedHours ?? 0)}h`}
                icon={TrendingUp}
              />
              <StatCard
                title="Balance Hours"
                value={`${formatHours(data?.stats.balanceHours ?? 0)}h`}
                icon={Timer}
                iconClassName={
                  (data?.stats.balanceHours ?? 0) < 0
                    ? "bg-destructive/10"
                    : undefined
                }
              />
            </>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {loading ? (
            <>
              <Skeleton className="h-[380px]" />
              <Skeleton className="h-[380px]" />
            </>
          ) : (
            <>
              <HoursByProjectChart
                data={data?.hoursByProject ?? []}
                title="Hours by Project"
              />
              <ProjectUtilizationChart
                data={data?.utilization ?? []}
                title="Project Utilization"
              />
            </>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {loading ? (
            <>
              <Skeleton className="h-[380px]" />
              <Skeleton className="h-[380px]" />
            </>
          ) : (
            <>
              <WeeklyHoursChart
                data={data?.weeklyHours ?? []}
                title="Weekly Hours"
              />
              <MonthlyHoursChart
                data={data?.monthlyHours ?? []}
                title="Monthly Hours"
              />
            </>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Recent Time Entries</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-12" />
                  ))}
                </div>
              ) : (data?.recentEntries?.length ?? 0) === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No time entries yet
                </p>
              ) : (
                <div className="space-y-3">
                  {data!.recentEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between rounded-lg border p-3"
                    >
                      <div>
                        <p className="font-medium">{entry.taskTitle}</p>
                        <p className="text-sm text-muted-foreground">
                          {entry.projectName} · {entry.employeeName}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">
                          {formatHours(entry.hoursWorked)}h
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(entry.date)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Activity className="h-4 w-4" />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-10" />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {data?.activities?.map((activity) => (
                      <div key={activity.id} className="flex gap-3">
                        <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />
                        <div>
                          <p className="text-sm font-medium">{activity.action}</p>
                          <p className="text-xs text-muted-foreground">
                            {activity.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {(data?.lowBalanceProjects?.length ?? 0) > 0 && (
              <Card className="border-amber-500/30">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base text-amber-700 dark:text-amber-400">
                    <AlertTriangle className="h-4 w-4" />
                    Low Balance Alert
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {data!.lowBalanceProjects.map((p) => (
                    <Link
                      key={p.id}
                      href={`/projects/${p.id}`}
                      className="flex items-center justify-between rounded-lg border p-2 text-sm hover:bg-muted/50"
                    >
                      <span>{p.projectName}</span>
                      <Badge variant="warning">
                        {formatHours(p.balanceHours)}h left
                      </Badge>
                    </Link>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
