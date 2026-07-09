import { z } from "zod";

export const projectStatuses = [
  "Active",
  "On Hold",
  "Completed",
  "Cancelled",
] as const;

export const taskStatuses = [
  "Not Started",
  "In Progress",
  "Completed",
] as const;

export const projectTaskSchema = z.object({
  id: z.string().optional(),
  taskName: z.string().min(1, "Task name is required"),
  allocatedHours: z.coerce
    .number()
    .gt(0, "Allocated hours must be greater than zero"),
});

export const projectSchema = z.object({
  projectName: z.string().min(1, "Project name is required"),
  clientName: z.string().min(1, "Client name is required"),
  description: z.string().optional().default(""),
  status: z.enum(projectStatuses).default("Active"),
  tasks: z
    .array(projectTaskSchema)
    .min(1, "At least one task is required"),
});

export type ProjectTaskFormData = z.infer<typeof projectTaskSchema>;
export type ProjectFormData = z.infer<typeof projectSchema>;

export const timeEntrySchema = z
  .object({
    projectId: z.string().min(1, "Project is required"),
    taskId: z.string().min(1, "Task is required"),
    employeeName: z.string().min(1, "Employee name is required"),
    date: z.string().min(1, "Date is required"),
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

// Schema for updating a project task (e.g. increasing allocated hours)
export const updateProjectTaskSchema = z.object({
  taskName: z.string().min(1).optional(),
  allocatedHours: z.coerce.number().gt(0).optional(),
  status: z.enum(taskStatuses).optional(),
});

export type UpdateProjectTaskFormData = z.infer<typeof updateProjectTaskSchema>;
