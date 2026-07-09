"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { timeEntrySchema, type TimeEntryFormData } from "@/lib/schemas";
import type { Project, ProjectTask, TimeEntry } from "@/lib/types";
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
import { Badge } from "@/components/ui/badge";
import { Loader2, AlertTriangle } from "lucide-react";
import { formatHours } from "@/lib/utils";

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
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [selectedTask, setSelectedTask] = useState<ProjectTask | null>(null);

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
      taskId: entry?.taskId || "",
      employeeName: entry?.employeeName || "",
      date: entry?.date || today,
      taskDescription: entry?.taskDescription || "",
      hoursWorked: entry?.hoursWorked || 1,
    },
  });

  const projectId = watch("projectId");
  const taskId = watch("taskId");
  const hoursWorked = watch("hoursWorked");

  // Fetch tasks when project changes
  useEffect(() => {
    if (!projectId) {
      setTasks([]);
      setSelectedTask(null);
      setValue("taskId", "");
      return;
    }
    setLoadingTasks(true);
    fetch(`/api/projects/${projectId}/tasks`)
      .then((r) => r.json())
      .then((data: ProjectTask[]) => {
        setTasks(data);
        // If editing and the task belongs to this project, keep it selected
        if (entry?.taskId && data.some((t) => t.id === entry.taskId)) {
          setSelectedTask(data.find((t) => t.id === entry.taskId) || null);
        } else {
          setValue("taskId", "");
          setSelectedTask(null);
        }
      })
      .catch(() => setTasks([]))
      .finally(() => setLoadingTasks(false));
  }, [projectId, entry?.taskId, setValue]);

  // Update selected task details when taskId changes
  useEffect(() => {
    const task = tasks.find((t) => t.id === taskId);
    setSelectedTask(task || null);
  }, [taskId, tasks]);

  const hoursNum = Number(hoursWorked) || 0;
  const wouldExceed =
    selectedTask && selectedTask.balanceHours < hoursNum && hoursNum > 0;
  const isNearLimit =
    selectedTask &&
    selectedTask.balanceHours <= selectedTask.allocatedHours * 0.2 &&
    selectedTask.balanceHours > 0;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* Project */}
      <div className="space-y-2">
        <Label>Project *</Label>
        <Select
          value={projectId}
          onValueChange={(v) => setValue("projectId", v)}
        >
          <SelectTrigger id="projectId">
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

      {/* Task */}
      <div className="space-y-2">
        <Label>Task *</Label>
        <Select
          value={taskId}
          onValueChange={(v) => setValue("taskId", v)}
          disabled={!projectId || loadingTasks}
        >
          <SelectTrigger id="taskId">
            <SelectValue
              placeholder={
                !projectId
                  ? "Select a project first"
                  : loadingTasks
                    ? "Loading tasks..."
                    : tasks.length === 0
                      ? "No tasks available"
                      : "Select task"
              }
            />
          </SelectTrigger>
          <SelectContent>
            {tasks.map((t) => (
              <SelectItem key={t.id} value={t.id}>
                <span className="flex items-center gap-2">
                  {t.taskName}
                  <span className="text-xs text-muted-foreground">
                    ({formatHours(t.balanceHours)}h left)
                  </span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.taskId && (
          <p className="text-sm text-destructive">{errors.taskId.message}</p>
        )}

        {/* Task balance info */}
        {selectedTask && (
          <div
            className={`flex items-center justify-between rounded-md border px-3 py-2 text-sm ${
              wouldExceed
                ? "border-destructive/50 bg-destructive/10"
                : isNearLimit
                  ? "border-amber-500/50 bg-amber-500/10"
                  : "border-border bg-muted/30"
            }`}
          >
            <div className="flex items-center gap-2">
              {(wouldExceed || isNearLimit) && (
                <AlertTriangle
                  className={`h-4 w-4 ${wouldExceed ? "text-destructive" : "text-amber-500"}`}
                />
              )}
              <span className={wouldExceed ? "text-destructive" : "text-muted-foreground"}>
                {selectedTask.taskName}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={wouldExceed ? "destructive" : isNearLimit ? "warning" : "secondary"}>
                {formatHours(selectedTask.balanceHours)}h remaining
              </Badge>
              <span className="text-xs text-muted-foreground">
                of {formatHours(selectedTask.allocatedHours)}h
              </span>
            </div>
          </div>
        )}
        {wouldExceed && (
          <p className="text-sm text-destructive">
            Cannot exceed task balance of {formatHours(selectedTask!.balanceHours)}h.
          </p>
        )}
      </div>

      {/* Employee + Date */}
      <div className="grid gap-4 md:grid-cols-2">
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
      </div>

      {/* Hours */}
      <div className="space-y-2">
        <Label htmlFor="hoursWorked">Hours Worked *</Label>
        <Input
          id="hoursWorked"
          type="number"
          step="0.25"
          min="0.25"
          max={selectedTask ? Math.min(24, selectedTask.balanceHours) : 24}
          {...register("hoursWorked")}
        />
        {errors.hoursWorked && (
          <p className="text-sm text-destructive">{errors.hoursWorked.message}</p>
        )}
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="taskDescription">Description</Label>
        <Textarea
          id="taskDescription"
          placeholder="What was done?"
          rows={3}
          {...register("taskDescription")}
        />
      </div>

      <div className="flex justify-end gap-3">
        <Button
          type="submit"
          disabled={isLoading || !!wouldExceed}
        >
          {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
          {entry ? "Update Entry" : "Log Time"}
        </Button>
      </div>
    </form>
  );
}
