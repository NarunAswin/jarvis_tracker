import { z } from "zod";

export const projectStatuses = [
  "Active",
  "On Hold",
  "Completed",
  "Cancelled",
] as const;

export const projectSchema = z.object({
  projectName: z.string().min(1, "Project name is required"),
  clientName: z.string().min(1, "Client name is required"),
  description: z.string().optional().default(""),
  allocatedHours: z.coerce
    .number()
    .min(0, "Allocated hours must be zero or greater"),
  status: z.enum(projectStatuses).default("Active"),
});

export type ProjectFormData = z.infer<typeof projectSchema>;

export const timeEntrySchema = z
  .object({
    projectId: z.string().min(1, "Project is required"),
    employeeName: z.string().min(1, "Employee name is required"),
    date: z.string().min(1, "Date is required"),
    taskTitle: z.string().min(1, "Task title is required"),
    taskDescription: z.string().optional().default(""),
    hoursWorked: z.coerce
      .number()
      .gt(0, "Hours worked must be greater than zero")
      .max(24, "Cannot exceed 24 hours per entry"),
  })
  .refine(
    (data) => {
      const entryDate = new Date(data.date);
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      return entryDate <= today;
    },
    { message: "Cannot select a future date", path: ["date"] }
  );

export type TimeEntryFormData = z.infer<typeof timeEntrySchema>;
