import { NextResponse } from "next/server";
import {
  getProjects,
  getTimeEntries,
  getProjectsWithLowBalance,
} from "@/lib/googleSheets";
import type {
  ActivityItem,
  ChartDataPoint,
  DashboardStats,
  MonthlyHoursData,
  WeeklyHoursData,
} from "@/lib/types";
import {
  startOfWeek,
  endOfWeek,
  format,
  subWeeks,
  parseISO,
} from "date-fns";

export async function GET() {
  try {
    const [projects, timeEntries, lowBalanceProjects] = await Promise.all([
      getProjects(),
      getTimeEntries(),
      getProjectsWithLowBalance(15),
    ]);

    const stats: DashboardStats = {
      totalProjects: projects.length,
      allocatedHours: projects.reduce((s, p) => s + p.allocatedHours, 0),
      clockedHours: projects.reduce((s, p) => s + p.clockedHours, 0),
      consumedHours: projects.reduce((s, p) => s + p.consumedHours, 0),
      balanceHours: projects.reduce((s, p) => s + p.balanceHours, 0),
    };

    const hoursByProject: ChartDataPoint[] = projects
      .filter((p) => p.clockedHours > 0)
      .map((p) => ({
        name:
          p.projectName.length > 15
            ? p.projectName.slice(0, 15) + "..."
            : p.projectName,
        value: p.clockedHours,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);

    const utilization: ChartDataPoint[] = projects
      .filter((p) => p.clockedHours > 0)
      .map((p) => ({
        name: p.projectName,
        value: p.clockedHours,
      }));

    const weeklyHours: WeeklyHoursData[] = [];
    for (let i = 7; i >= 0; i--) {
      const weekStart = startOfWeek(subWeeks(new Date(), i), {
        weekStartsOn: 1,
      });
      const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
      const hours = timeEntries
        .filter((e) => {
          const d = parseISO(e.date);
          return d >= weekStart && d <= weekEnd;
        })
        .reduce((s, e) => s + e.hoursWorked, 0);
      weeklyHours.push({
        week: format(weekStart, "MMM d"),
        hours,
      });
    }

    const monthlyHours: MonthlyHoursData[] = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthKey = format(date, "yyyy-MM");
      const hours = timeEntries
        .filter((e) => e.date.startsWith(monthKey))
        .reduce((s, e) => s + e.hoursWorked, 0);
      monthlyHours.push({
        month: format(date, "MMM yyyy"),
        hours,
      });
    }

    const activities: ActivityItem[] = [
      ...timeEntries.slice(0, 5).map((e) => ({
        id: e.id,
        type: "time_entry" as const,
        action: "Time logged",
        description: `${e.employeeName} logged ${e.hoursWorked}h on ${e.taskTitle}`,
        timestamp: e.createdDate,
      })),
      ...projects.slice(0, 3).map((p) => ({
        id: p.id,
        type: "project" as const,
        action: "Project created",
        description: `${p.projectName} for ${p.clientName}`,
        timestamp: p.createdDate,
      })),
    ]
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      )
      .slice(0, 8);

    const overAllocated = projects.filter((p) => p.balanceHours < 0);

    return NextResponse.json({
      stats,
      hoursByProject,
      utilization,
      weeklyHours,
      monthlyHours,
      activities,
      lowBalanceProjects,
      overAllocated,
      recentEntries: timeEntries.slice(0, 10),
    });
  } catch (error) {
    console.error("GET /api/dashboard error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch dashboard data" },
      { status: 500 }
    );
  }
}
