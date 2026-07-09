"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { timeEntrySchema, type TimeEntryFormData } from "@/lib/schemas";
import type { Project, TimeEntry } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";

interface TimeEntryFormProps {
  entry?: TimeEntry;
  projects: Project[];
  onSubmit: (data: TimeEntryFormData) => Promise<void>;
  isLoading?: boolean;
  defaultProjectId?: string;
}

export function TimeEntryForm({
  entry,
  projects,
  onSubmit,
  isLoading,
  defaultProjectId,
}: TimeEntryFormProps) {
  const today = new Date().toISOString().split("T")[0];

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<TimeEntryFormData>({
    resolver: zodResolver(timeEntrySchema),
    defaultValues: {
      projectId: entry?.projectId || defaultProjectId || "",
      employeeName: entry?.employeeName || "",
      date: entry?.date || today,
      taskTitle: entry?.taskTitle || "",
      taskDescription: entry?.taskDescription || "",
      hoursWorked: entry?.hoursWorked || 1,
    },
  });

  const projectId = watch("projectId");

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>Project *</Label>
          <Select
            value={projectId}
            onValueChange={(v) => setValue("projectId", v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select project" />
            </SelectTrigger>
            <SelectContent>
              {projects.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.projectName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.projectId && (
            <p className="text-sm text-destructive">{errors.projectId.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="employeeName">Employee Name *</Label>
          <Input
            id="employeeName"
            placeholder="Enter employee name"
            {...register("employeeName")}
          />
          {errors.employeeName && (
            <p className="text-sm text-destructive">
              {errors.employeeName.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="date">Date *</Label>
          <Input
            id="date"
            type="date"
            max={today}
            {...register("date")}
          />
          {errors.date && (
            <p className="text-sm text-destructive">{errors.date.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="hoursWorked">Hours Worked *</Label>
          <Input
            id="hoursWorked"
            type="number"
            step="0.25"
            min="0.25"
            max="24"
            {...register("hoursWorked")}
          />
          {errors.hoursWorked && (
            <p className="text-sm text-destructive">
              {errors.hoursWorked.message}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="taskTitle">Task Title *</Label>
        <Input
          id="taskTitle"
          placeholder="What did you work on?"
          {...register("taskTitle")}
        />
        {errors.taskTitle && (
          <p className="text-sm text-destructive">{errors.taskTitle.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="taskDescription">Task Description</Label>
        <Textarea
          id="taskDescription"
          placeholder="Additional details..."
          rows={3}
          {...register("taskDescription")}
        />
      </div>

      <div className="flex justify-end gap-3">
        <Button type="submit" disabled={isLoading}>
          {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
          {entry ? "Update Entry" : "Log Time"}
        </Button>
      </div>
    </form>
  );
}
