export type ProjectStatus = "Active" | "On Hold" | "Completed" | "Cancelled";

export interface Project {
  id: string;
  projectName: string;
  clientName: string;
  description: string;
  allocatedHours: number;
  clockedHours: number;
  consumedHours: number;
  balanceHours: number;
  status: ProjectStatus;
  createdDate: string;
}

export interface TimeEntry {
  id: string;
  projectId: string;
  projectName: string;
  employeeName: string;
  date: string;
  taskTitle: string;
  taskDescription: string;
  hoursWorked: number;
  createdDate: string;
}

export interface DashboardStats {
  totalProjects: number;
  allocatedHours: number;
  clockedHours: number;
  consumedHours: number;
  balanceHours: number;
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
  type: "project" | "time_entry";
  action: string;
  description: string;
  timestamp: string;
}

export interface HoursWarning {
  projectId: string;
  projectName: string;
  allocatedHours: number;
  clockedHours: number;
  overBy: number;
}
