"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  FolderKanban,
  Clock,
  Timer,
  TrendingUp,
  AlertTriangle,
  Activity,
  ListTodo,
  CheckCircle2,
  CalendarDays,
  Users,
  Search,
} from "lucide-react";
import { Header } from "@/components/layout/header";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/stat-card";
import {
  HoursByProjectChart,
  HoursByTaskChart,
  TaskDistributionChart,
  TaskStatusChart,
  WeeklyHoursChart,
  MonthlyHoursChart,
} from "@/components/dashboard/charts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { formatDate, formatHours, getPercentage } from "@/lib/utils";
import { filterData, calculateDashboardMetrics, type DashboardFilters } from "@/lib/dashboard-utils";
import type { Project, ProjectTask, TimeEntry } from "@/lib/types";

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [rawProjects, setRawProjects] = useState<Project[]>([]);
  const [rawTasks, setRawTasks] = useState<ProjectTask[]>([]);
  const [rawEntries, setRawEntries] = useState<TimeEntry[]>([]);

  const [filters, setFilters] = useState<DashboardFilters>({
    search: "",
    projectId: "all",
    taskId: "all",
    employeeName: "all",
    status: "all",
    month: "all",
    dateRange: { from: undefined, to: undefined },
  });

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load dashboard");
        return res.json();
      })
      .then((data) => {
        setRawProjects(data.projects);
        setRawTasks(data.tasks);
        setRawEntries(data.timeEntries);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  // Compute metrics dynamically based on filters
  const { filteredProjects, filteredTasks, filteredEntries } = useMemo(() => {
    const { fProjects, fTasks, fEntries } = filterData(rawProjects, rawTasks, rawEntries, filters);
    return { filteredProjects: fProjects, filteredTasks: fTasks, filteredEntries: fEntries };
  }, [rawProjects, rawTasks, rawEntries, filters]);

  const metrics = useMemo(() => {
    return calculateDashboardMetrics(filteredProjects, filteredTasks, filteredEntries);
  }, [filteredProjects, filteredTasks, filteredEntries]);

  // Derived unique lists for filter dropdowns
  const uniqueEmployees = Array.from(new Set(rawEntries.map(e => e.employeeName))).sort();
  const uniqueMonths = Array.from(new Set(rawEntries.map(e => e.date.substring(0, 7)))).sort().reverse();
  const availableTasks = rawTasks.filter(t => filters.projectId === "all" || t.projectId === filters.projectId);

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        title="Dashboard"
        description="Comprehensive Task & Project Time Tracking"
      />

      <div className="flex-1 space-y-6 p-6">
        {error && (
          <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
            {error}. Check your Google Sheets configuration.
          </div>
        )}

        {/* Filters Bar */}
        <div className="sticky top-0 z-10 -mx-2 flex flex-wrap items-center gap-3 bg-background/95 px-2 py-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search globally..."
              className="pl-8"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </div>
          
          <Select value={filters.projectId} onValueChange={(v) => setFilters({ ...filters, projectId: v, taskId: "all" })}>
            <SelectTrigger className="w-[180px]">
              <FolderKanban className="mr-2 h-4 w-4 text-muted-foreground" />
              <SelectValue placeholder="All Projects" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Projects</SelectItem>
              {rawProjects.map(p => <SelectItem key={p.id} value={p.id}>{p.projectName}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={filters.taskId} onValueChange={(v) => setFilters({ ...filters, taskId: v })}>
            <SelectTrigger className="w-[180px]">
              <ListTodo className="mr-2 h-4 w-4 text-muted-foreground" />
              <SelectValue placeholder="All Tasks" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tasks</SelectItem>
              {availableTasks.map(t => <SelectItem key={t.id} value={t.id}>{t.taskName}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={filters.employeeName} onValueChange={(v) => setFilters({ ...filters, employeeName: v })}>
            <SelectTrigger className="w-[180px]">
              <Users className="mr-2 h-4 w-4 text-muted-foreground" />
              <SelectValue placeholder="All Employees" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Employees</SelectItem>
              {uniqueEmployees.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={filters.status} onValueChange={(v) => setFilters({ ...filters, status: v })}>
            <SelectTrigger className="w-[160px]">
              <Activity className="mr-2 h-4 w-4 text-muted-foreground" />
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="Not Started">Not Started</SelectItem>
              <SelectItem value="In Progress">In Progress</SelectItem>
              <SelectItem value="Completed">Completed</SelectItem>
            </SelectContent>
          </Select>

          <Select value={filters.month} onValueChange={(v) => setFilters({ ...filters, month: v })}>
            <SelectTrigger className="w-[150px]">
              <CalendarDays className="mr-2 h-4 w-4 text-muted-foreground" />
              <SelectValue placeholder="All Months" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Months</SelectItem>
              {uniqueMonths.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Alerts for Risk Tasks */}
        {metrics.upcomingRiskTasks.length > 0 && (
          <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-4">
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
              <AlertTriangle className="h-5 w-5" />
              <span className="font-medium">Upcoming Risk Tasks (&le; 5h remaining)</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {metrics.upcomingRiskTasks.map((t) => (
                <Badge key={t.id} variant="warning" className="text-xs">
                  {t.projectName}: {t.taskName} ({formatHours(t.balanceHours)}h)
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* 8 Top Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-8">
          {loading ? (
            Array.from({ length: 8 }).map((_, i) => <StatCardSkeleton key={i} />)
          ) : (
            <>
              <StatCard title="Total Projects" value={metrics.stats.totalProjects} icon={FolderKanban} />
              <StatCard title="Total Tasks" value={metrics.stats.totalTasks} icon={ListTodo} />
              <StatCard title="Active Tasks" value={metrics.stats.activeTasks} icon={Activity} />
              <StatCard title="Completed Tasks" value={metrics.stats.completedTasks} icon={CheckCircle2} />
              <StatCard title="Estimated Hours" value={`${formatHours(metrics.stats.estimatedHours)}h`} icon={Timer} />
              <StatCard title="Consumed Hours" value={`${formatHours(metrics.stats.consumedHours)}h`} icon={TrendingUp} />
              <StatCard 
                title="Remaining Hours" 
                value={`${formatHours(metrics.stats.remainingHours)}h`} 
                icon={Clock}
                iconClassName={metrics.stats.remainingHours < 0 ? "bg-destructive/10" : undefined}
              />
              <StatCard title="Today's Hours" value={`${formatHours(metrics.stats.todaysHours)}h`} icon={Clock} />
            </>
          )}
        </div>

        {/* Main Dashboard Layout */}
        <div className="grid gap-6 xl:grid-cols-3">
          
          {/* Left Column: Projects Progress & Top Active Tasks */}
          <div className="space-y-6 xl:col-span-2">
            
            {/* Project Progress */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Project Progress</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? <Skeleton className="h-[200px]" /> : (
                  <div className="space-y-6">
                    {filteredProjects.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No projects match filters.</p>
                    ) : (
                      filteredProjects.map(p => {
                        const pct = getPercentage(p.consumedHours, p.estimatedHours);
                        const isOver = p.remainingHours < 0;
                        const health = p.estimatedHours === 0 ? "default" : (p.remainingHours / p.estimatedHours) > 0.3 ? "success" : (p.remainingHours / p.estimatedHours) > 0.1 ? "warning" : "destructive";
                        
                        return (
                          <div key={p.id} className="space-y-2">
                            <div className="flex items-center justify-between">
                              <Link href={`/projects/${p.id}`} className="font-medium hover:underline">
                                {p.projectName}
                              </Link>
                              <Badge variant={health as "success"|"warning"|"destructive"|"default"}>
                                {health === "success" ? "Healthy" : health === "warning" ? "Warning" : health === "destructive" ? "Critical" : "No Estimate"}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-3">
                              <Progress 
                                value={Math.min(pct, 100)} 
                                className="h-2 flex-1" 
                                indicatorClassName={isOver ? "bg-destructive" : pct > 80 ? "bg-amber-500" : undefined}
                              />
                              <span className="w-12 text-right text-xs font-medium">{pct}%</span>
                            </div>
                            <div className="flex justify-between text-xs text-muted-foreground">
                              <span>Estimated: {formatHours(p.estimatedHours)}h</span>
                              <span>Consumed: {formatHours(p.consumedHours)}h</span>
                              <span className={isOver ? "text-destructive font-medium" : ""}>Remaining: {formatHours(p.remainingHours)}h</span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Top Active Tasks */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Top Active Tasks (by Consumption)</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? <Skeleton className="h-[200px]" /> : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b text-left text-muted-foreground">
                          <th className="pb-2 font-medium">Task</th>
                          <th className="pb-2 font-medium">Project</th>
                          <th className="pb-2 text-right font-medium">Allocated</th>
                          <th className="pb-2 text-right font-medium">Consumed</th>
                          <th className="pb-2 text-right font-medium">Remaining</th>
                          <th className="pb-2 text-right font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {metrics.topActiveTasks.length === 0 ? (
                          <tr><td colSpan={6} className="py-4 text-center text-muted-foreground">No active tasks</td></tr>
                        ) : (
                          metrics.topActiveTasks.map(t => (
                            <tr key={t.id} className="hover:bg-muted/50">
                              <td className="py-2 font-medium">{t.taskName}</td>
                              <td className="py-2 text-muted-foreground">{t.projectName}</td>
                              <td className="py-2 text-right">{formatHours(t.allocatedHours)}h</td>
                              <td className="py-2 text-right">{formatHours(t.consumedHours)}h</td>
                              <td className={`py-2 text-right ${t.balanceHours < 0 ? 'text-destructive font-medium' : ''}`}>
                                {formatHours(t.balanceHours)}h
                              </td>
                              <td className="py-2 text-right">
                                <Badge variant="outline" className="text-[10px]">{t.status}</Badge>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Productivity & Hours Grids */}
            <div className="grid gap-6 md:grid-cols-2">
              {loading ? (
                <>
                  <Skeleton className="h-[380px]" />
                  <Skeleton className="h-[380px]" />
                </>
              ) : (
                <>
                  <HoursByProjectChart data={metrics.hoursByProject} title="Hours by Project" />
                  <HoursByTaskChart data={metrics.hoursByTask} title="Top 10 Hours by Task" />
                </>
              )}
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {loading ? (
                <>
                  <Skeleton className="h-[380px]" />
                  <Skeleton className="h-[380px]" />
                </>
              ) : (
                <>
                  <WeeklyHoursChart data={metrics.weeklyHours} title="Weekly Hours" />
                  <MonthlyHoursChart data={metrics.monthlyHours} title="Monthly Hours" />
                </>
              )}
            </div>
            
          </div>

          {/* Right Column: Pies, Timelines, productivity */}
          <div className="space-y-6">
            
            <div className="grid gap-4 grid-cols-3">
              <Card className="col-span-1 flex flex-col items-center justify-center p-4 text-center">
                <span className="text-2xl font-bold text-primary">{formatHours(metrics.productivity.avgHoursPerDay)}h</span>
                <span className="text-xs text-muted-foreground">Avg/Day</span>
              </Card>
              <Card className="col-span-1 flex flex-col items-center justify-center p-4 text-center">
                <span className="text-2xl font-bold text-primary">{formatHours(metrics.productivity.avgHoursPerTask)}h</span>
                <span className="text-xs text-muted-foreground">Avg/Task</span>
              </Card>
              <Card className="col-span-1 flex flex-col items-center justify-center p-4 text-center">
                <span className="text-2xl font-bold text-primary">{metrics.productivity.avgTaskCompletion.toFixed(0)}%</span>
                <span className="text-xs text-muted-foreground">Avg Task %</span>
              </Card>
            </div>

            {loading ? <Skeleton className="h-[380px]" /> : (
              <TaskDistributionChart data={metrics.taskDistribution} title="Task Distribution" />
            )}

            {loading ? <Skeleton className="h-[380px]" /> : (
              <TaskStatusChart data={metrics.taskStatusData} title="Task Status" />
            )}

            {/* Recent Time Entries */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent Time Entries</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? <Skeleton className="h-[200px]" /> : (
                  <div className="space-y-4">
                    {metrics.recentEntries.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No entries found.</p>
                    ) : (
                      metrics.recentEntries.map(e => (
                        <div key={e.id} className="flex items-start justify-between rounded-md border p-3 shadow-sm">
                          <div className="space-y-1">
                            <p className="text-sm font-medium leading-none">{e.taskName}</p>
                            <p className="text-xs text-muted-foreground">{e.projectName} • {e.employeeName}</p>
                            {e.taskDescription && <p className="text-xs italic text-muted-foreground line-clamp-1 mt-1">{e.taskDescription}</p>}
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-primary">{formatHours(e.hoursWorked)}h</p>
                            <p className="text-[10px] text-muted-foreground">{formatDate(e.date)}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Activity Timeline */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? <Skeleton className="h-[200px]" /> : (
                  <div className="space-y-4 relative before:absolute before:inset-0 before:ml-2.5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-muted before:to-transparent">
                    {metrics.activities.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No activity.</p>
                    ) : (
                      metrics.activities.map(act => (
                        <div key={act.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                          <div className="flex items-center justify-center w-6 h-6 rounded-full border border-background bg-primary text-primary-foreground shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                            <Activity className="h-3 w-3" />
                          </div>
                          <div className="w-[calc(100%-2.5rem)] md:w-[calc(50%-1.5rem)] p-3 rounded border bg-card shadow-sm">
                            <div className="flex items-center justify-between space-x-2 mb-1">
                              <div className="font-medium text-xs text-foreground">{act.action}</div>
                              <time className="text-[10px] text-muted-foreground">{formatDate(act.timestamp)}</time>
                            </div>
                            <div className="text-xs text-muted-foreground">{act.description}</div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

          </div>
        </div>
      </div>
    </div>
  );
}
