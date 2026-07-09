export type ProjectStatus = "Active" | "On Hold" | "Completed" | "Cancelled";
export type TaskStatus = "Not Started" | "In Progress" | "Completed";

export interface Project {
  id: string;
  projectName: string;
  clientName: string;
  description: string;
  // Derived from tasks — no longer set directly
  estimatedHours: number;
  consumedHours: number;
  remainingHours: number;
  status: ProjectStatus;
  createdDate: string;
}

export interface ProjectTask {
  id: string;
  projectId: string;
  projectName: string;
  taskName: string;
  allocatedHours: number;
  clockedHours: number;
  consumedHours: number;
  balanceHours: number;
  status: TaskStatus;
  createdDate: string;
}

export interface TimeEntry {
  id: string;
  projectId: string;
  taskId: string;
  projectName: string;
  taskName: string;
  employeeName: string;
  date: string;
  taskDescription: string;
  hoursWorked: number;
  createdDate: string;
}

export interface DashboardStats {
  totalProjects: number;
  totalTasks: number;
  activeTasks: number;
  completedTasks: number;
  estimatedHours: number;
  consumedHours: number;
  remainingHours: number;
  todaysHours: number;
}

export interface ChartDataPoint {
  name: string;
  value: number;
  [key: string]: string | number;
}

export interface WeeklyHoursData {
  week: string;
  hours: number;
}

export interface MonthlyHoursData {
  month: string;
  hours: number;
}

export interface ActivityItem {
  id: string;
  type: "project" | "time_entry" | "task";
  action: string;
  description: string;
  timestamp: string;
}

export interface HoursWarning {
  taskId: string;
  taskName: string;
  projectId: string;
  projectName: string;
  allocatedHours: number;
  clockedHours: number;
  overBy: number;
}
