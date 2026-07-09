import { parseISO, isWithinInterval, startOfWeek, endOfWeek, subWeeks, format } from "date-fns";
import type { Project, ProjectTask, TimeEntry, ActivityItem, ChartDataPoint, WeeklyHoursData, MonthlyHoursData } from "./types";

export interface DashboardFilters {
  search: string;
  projectId: string;
  taskId: string;
  employeeName: string;
  status: string; // Project status or Task status (since we focus on tasks, maybe Task status?) Let's support both.
  month: string; // YYYY-MM
  dateRange: { from: Date | undefined; to: Date | undefined };
}

// 1. Filtering Logic
export function filterData(
  projects: Project[],
  tasks: ProjectTask[],
  entries: TimeEntry[],
  filters: DashboardFilters
) {
  let fProjects = [...projects];
  let fTasks = [...tasks];
  let fEntries = [...entries];

  const { search, projectId, taskId, employeeName, status, month, dateRange } = filters;

  // Search filter (Global)
  if (search) {
    const term = search.toLowerCase();
    fProjects = fProjects.filter((p) => p.projectName.toLowerCase().includes(term) || p.clientName.toLowerCase().includes(term));
    fTasks = fTasks.filter((t) => t.taskName.toLowerCase().includes(term) || t.projectName.toLowerCase().includes(term));
    fEntries = fEntries.filter((e) => e.employeeName.toLowerCase().includes(term) || e.taskName.toLowerCase().includes(term) || e.projectName.toLowerCase().includes(term) || e.taskDescription.toLowerCase().includes(term));
  }

  // Exact Filters
  if (projectId && projectId !== "all") {
    fProjects = fProjects.filter((p) => p.id === projectId);
    fTasks = fTasks.filter((t) => t.projectId === projectId);
    fEntries = fEntries.filter((e) => e.projectId === projectId);
  }

  if (taskId && taskId !== "all") {
    fTasks = fTasks.filter((t) => t.id === taskId);
    fEntries = fEntries.filter((e) => e.taskId === taskId);
  }

  if (employeeName && employeeName !== "all") {
    fEntries = fEntries.filter((e) => e.employeeName === employeeName);
  }

  if (status && status !== "all") {
    fProjects = fProjects.filter((p) => p.status === status);
    fTasks = fTasks.filter((t) => t.status === status);
  }

  if (month && month !== "all") {
    fEntries = fEntries.filter((e) => e.date.startsWith(month));
  }

  if (dateRange.from && dateRange.to) {
    fEntries = fEntries.filter((e) => {
      const d = parseISO(e.date);
      return isWithinInterval(d, { start: dateRange.from!, end: dateRange.to! });
    });
  } else if (dateRange.from) {
    fEntries = fEntries.filter((e) => parseISO(e.date) >= dateRange.from!);
  } else if (dateRange.to) {
    fEntries = fEntries.filter((e) => parseISO(e.date) <= dateRange.to!);
  }

  // To maintain relational integrity when filtering top-down (e.g. employee filters entries, but we still want to show tasks that those entries belong to?)
  // The simplest is to compute metrics from the filtered datasets directly.
  return { fProjects, fTasks, fEntries };
}

// 2. Metrics & Aggregations
export function calculateDashboardMetrics(
  projects: Project[],
  tasks: ProjectTask[],
  entries: TimeEntry[]
) {
  // Stats
  const activeTasks = tasks.filter(t => t.status !== "Completed");
  const completedTasks = tasks.filter(t => t.status === "Completed");

  const estimatedHours = tasks.reduce((sum, t) => sum + t.allocatedHours, 0);
  const consumedHours = tasks.reduce((sum, t) => sum + t.consumedHours, 0);
  const remainingHours = tasks.reduce((sum, t) => sum + t.balanceHours, 0);

  const todayStr = format(new Date(), "yyyy-MM-dd");
  const todaysHours = entries
    .filter(e => e.date === todayStr)
    .reduce((sum, e) => sum + e.hoursWorked, 0);

  // Top Active Tasks
  const topActiveTasks = [...tasks]
    .sort((a, b) => b.consumedHours - a.consumedHours)
    .slice(0, 10);

  // Hours by Project (Bar Chart)
  const hoursByProjectMap = new Map<string, number>();
  entries.forEach(e => {
    hoursByProjectMap.set(e.projectName, (hoursByProjectMap.get(e.projectName) || 0) + e.hoursWorked);
  });
  const hoursByProject: ChartDataPoint[] = Array.from(hoursByProjectMap.entries())
    .map(([name, value]) => ({ name: name.length > 15 ? name.slice(0, 15) + "..." : name, value }))
    .sort((a, b) => b.value - a.value);

  // Hours by Task (Horizontal Bar Chart)
  const hoursByTaskMap = new Map<string, number>();
  entries.forEach(e => {
    hoursByTaskMap.set(e.taskName, (hoursByTaskMap.get(e.taskName) || 0) + e.hoursWorked);
  });
  const hoursByTask: ChartDataPoint[] = Array.from(hoursByTaskMap.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10); // Top 10 for chart readability

  // Task Distribution (Pie Chart) - we can just use hoursByTask data for pie chart
  const taskDistribution = [...hoursByTask];

  // Weekly Hours (Line Chart)
  const weeklyHours: WeeklyHoursData[] = [];
  for (let i = 7; i >= 0; i--) {
    const weekStart = startOfWeek(subWeeks(new Date(), i), { weekStartsOn: 1 });
    const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
    const hours = entries
      .filter((e) => {
        const d = parseISO(e.date);
        return d >= weekStart && d <= weekEnd;
      })
      .reduce((s, e) => s + e.hoursWorked, 0);
    weeklyHours.push({ week: format(weekStart, "MMM d"), hours });
  }

  // Monthly Hours (Area Chart)
  const monthlyHours: MonthlyHoursData[] = [];
  for (let i = 5; i >= 0; i--) {
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    const monthKey = format(date, "yyyy-MM");
    const hours = entries
      .filter((e) => e.date.startsWith(monthKey))
      .reduce((s, e) => s + e.hoursWorked, 0);
    monthlyHours.push({ month: format(date, "MMM yyyy"), hours });
  }

  // Recent Time Entries
  const recentEntries = [...entries]
    .sort((a, b) => new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime())
    .slice(0, 10);

  // Recent Activities
  const activities: ActivityItem[] = [
    ...entries.slice(0, 15).map((e) => ({
      id: e.id,
      type: "time_entry" as const,
      action: "Time logged",
      description: `${e.employeeName} logged ${e.hoursWorked}h on ${e.taskName}`,
      timestamp: e.createdDate,
    })),
    ...projects.slice(0, 5).map((p) => ({
      id: p.id,
      type: "project" as const,
      action: "Project created",
      description: `${p.projectName} for ${p.clientName}`,
      timestamp: p.createdDate,
    })),
    ...tasks.slice(0, 5).map((t) => ({
      id: t.id,
      type: "task" as const,
      action: "Task created",
      description: `${t.taskName} added to ${t.projectName}`,
      timestamp: t.createdDate,
    })),
  ]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 10);

  // Risk Tasks (<= 5 hours remaining, but more than 0 allocated and not completed)
  const upcomingRiskTasks = tasks.filter(t => 
    t.balanceHours <= 5 && 
    t.balanceHours >= 0 && 
    t.status !== "Completed" && 
    t.allocatedHours > 0
  );

  // Task Status (Donut Chart)
  const taskStatusCounts = {
    "Completed": tasks.filter(t => t.status === "Completed").length,
    "In Progress": tasks.filter(t => t.status === "In Progress").length,
    "Not Started": tasks.filter(t => t.status === "Not Started").length,
  };
  const taskStatusData: ChartDataPoint[] = [
    { name: "Completed", value: taskStatusCounts["Completed"] },
    { name: "In Progress", value: taskStatusCounts["In Progress"] },
    { name: "Not Started", value: taskStatusCounts["Not Started"] },
  ].filter(d => d.value > 0);

  // Productivity metrics
  // Average hours logged per day (across all days with entries)
  const uniqueDays = new Set(entries.map(e => e.date)).size;
  const avgHoursPerDay = uniqueDays > 0 ? consumedHours / uniqueDays : 0;
  
  // Average hours logged per task (tasks with > 0 consumed hours)
  const tasksWithTime = tasks.filter(t => t.consumedHours > 0).length;
  const avgHoursPerTask = tasksWithTime > 0 ? consumedHours / tasksWithTime : 0;

  // Average task completion %
  const pctSum = tasks.reduce((sum, t) => {
    if (t.allocatedHours === 0) return sum;
    return sum + Math.min((t.consumedHours / t.allocatedHours) * 100, 100);
  }, 0);
  const avgTaskCompletion = tasks.length > 0 ? pctSum / tasks.length : 0;

  return {
    stats: {
      totalProjects: projects.length,
      totalTasks: tasks.length,
      activeTasks: activeTasks.length,
      completedTasks: completedTasks.length,
      estimatedHours,
      consumedHours,
      remainingHours,
      todaysHours,
    },
    topActiveTasks,
    hoursByProject,
    hoursByTask,
    taskDistribution,
    weeklyHours,
    monthlyHours,
    recentEntries,
    activities,
    upcomingRiskTasks,
    taskStatusData,
    productivity: {
      avgHoursPerDay,
      avgHoursPerTask,
      avgTaskCompletion
    }
  };
}
