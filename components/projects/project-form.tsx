"use client";

import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  projectSchema,
  projectStatuses,
  taskStatuses,
  type ProjectFormData,
} from "@/lib/schemas";
import type { Project, ProjectTask } from "@/lib/types";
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
import { Loader2, Plus, Trash2, ListTodo } from "lucide-react";

interface ProjectFormProps {
  project?: Project;
  existingTasks?: ProjectTask[];
  onSubmit: (data: ProjectFormData) => Promise<void>;
  isLoading?: boolean;
}

export function ProjectForm({
  project,
  existingTasks,
  onSubmit,
  isLoading,
}: ProjectFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    control,
    formState: { errors },
  } = useForm<ProjectFormData>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      projectName: project?.projectName || "",
      clientName: project?.clientName || "",
      description: project?.description || "",
      status: project?.status || "Active",
      tasks:
        existingTasks && existingTasks.length > 0
          ? existingTasks.map((t) => ({
              id: t.id,
              taskName: t.taskName,
              allocatedHours: t.allocatedHours,
            }))
          : [{ taskName: "", allocatedHours: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "tasks",
  });

  const status = watch("status");
  const watchedTasks = watch("tasks");
  const totalAllocated = watchedTasks?.reduce(
    (sum, t) => sum + (Number(t.allocatedHours) || 0),
    0
  );

  const handleFormSubmit = (data: ProjectFormData) => {
    return onSubmit(data);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      {/* Project Info */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="projectName">Project Name *</Label>
          <Input
            id="projectName"
            placeholder="Enter project name"
            {...register("projectName")}
          />
          {errors.projectName && (
            <p className="text-sm text-destructive">{errors.projectName.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="clientName">Client Name *</Label>
          <Input
            id="clientName"
            placeholder="Enter client name"
            {...register("clientName")}
          />
          {errors.clientName && (
            <p className="text-sm text-destructive">{errors.clientName.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          placeholder="Project description..."
          rows={2}
          {...register("description")}
        />
      </div>

      <div className="space-y-2">
        <Label>Status</Label>
        <Select
          value={status}
          onValueChange={(v) => setValue("status", v as ProjectFormData["status"])}
        >
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            {projectStatuses.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Tasks Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ListTodo className="h-4 w-4 text-primary" />
            <Label className="text-base font-semibold">Tasks *</Label>
            <Badge variant="secondary">{fields.length} tasks</Badge>
          </div>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span>Total: <strong className="text-foreground">{totalAllocated}h</strong></span>
          </div>
        </div>

        {errors.tasks && !Array.isArray(errors.tasks) && (
          <p className="text-sm text-destructive">{errors.tasks.message}</p>
        )}

        <div className="rounded-lg border bg-muted/20">
          {/* Header row */}
          <div className="grid grid-cols-[1fr_140px_40px] gap-3 border-b px-4 py-2 text-xs font-medium text-muted-foreground">
            <span>Task Name</span>
            <span>Allocated Hours</span>
            <span />
          </div>

          {/* Task rows */}
          <div className="divide-y">
            {fields.map((field, index) => (
              <div
                key={field.id}
                className="grid grid-cols-[1fr_140px_40px] items-center gap-3 px-4 py-3"
              >
                <div>
                  <input type="hidden" {...register(`tasks.${index}.id`)} />
                  <Input
                    id={`tasks.${index}.taskName`}
                    placeholder={`Task ${index + 1} name...`}
                    {...register(`tasks.${index}.taskName`)}
                    className="h-8"
                  />
                  {errors.tasks?.[index]?.taskName && (
                    <p className="mt-1 text-xs text-destructive">
                      {errors.tasks[index]?.taskName?.message}
                    </p>
                  )}
                </div>
                <div>
                  <Input
                    id={`tasks.${index}.allocatedHours`}
                    type="number"
                    step="0.5"
                    min="0.5"
                    placeholder="0"
                    {...register(`tasks.${index}.allocatedHours`)}
                    className="h-8"
                  />
                  {errors.tasks?.[index]?.allocatedHours && (
                    <p className="mt-1 text-xs text-destructive">
                      {errors.tasks[index]?.allocatedHours?.message}
                    </p>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  onClick={() => remove(index)}
                  disabled={fields.length === 1}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          {/* Add Task button */}
          <div className="border-t px-4 py-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-primary hover:text-primary"
              onClick={() => append({ taskName: "", allocatedHours: 0 })}
            >
              <Plus className="mr-1 h-4 w-4" />
              Add Task
            </Button>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <Button type="submit" disabled={isLoading}>
          {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
          {project ? "Update Project" : "Create Project"}
        </Button>
      </div>
    </form>
  );
}
