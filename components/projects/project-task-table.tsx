"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronRight,
  Plus,
  Trash2,
  Clock,
  AlertTriangle,
} from "lucide-react";
import type { ProjectTask, TimeEntry } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { formatHours, formatDate, getPercentage } from "@/lib/utils";

interface ProjectTaskTableProps {
  projectId: string;
  tasks: ProjectTask[];
  entries: TimeEntry[];
  onDeleteTask?: (taskId: string) => Promise<void>;
  onDeleteEntry?: (entryId: string) => Promise<void>;
  onAddTaskClick?: () => void;
}

const taskStatusVariant: Record<
  ProjectTask["status"],
  "default" | "secondary" | "success" | "warning" | "destructive"
> = {
  "Not Started": "secondary",
  "In Progress": "warning",
  Completed: "success",
};

export function ProjectTaskTable({
  projectId,
  tasks,
  entries,
  onDeleteTask,
  onDeleteEntry,
  onAddTaskClick,
}: ProjectTaskTableProps) {
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());

  const toggleTask = (taskId: string) => {
    setExpandedTasks((prev) => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  };

  const getTaskEntries = (taskId: string) =>
    entries.filter((e) => e.taskId === taskId);

  const totalAllocated = tasks.reduce((s, t) => s + t.allocatedHours, 0);
  const totalConsumed = tasks.reduce((s, t) => s + t.consumedHours, 0);
  const totalBalance = tasks.reduce((s, t) => s + t.balanceHours, 0);

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center">
        <Clock className="mb-2 h-8 w-8 text-muted-foreground/50" />
        <p className="text-sm font-medium text-muted-foreground">No tasks yet</p>
        {onAddTaskClick && (
          <Button
            size="sm"
            variant="outline"
            className="mt-3"
            onClick={onAddTaskClick}
          >
            <Plus className="mr-1 h-4 w-4" />
            Add Task
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40">
            <TableHead className="w-8" />
            <TableHead>Task</TableHead>
            <TableHead className="text-right">Allocated</TableHead>
            <TableHead className="text-right">Consumed</TableHead>
            <TableHead className="text-right">Balance</TableHead>
            <TableHead className="w-40">Progress</TableHead>
            <TableHead>Status</TableHead>
            {onDeleteTask && <TableHead className="w-[60px]" />}
          </TableRow>
        </TableHeader>
        <TableBody>
          {tasks.map((task) => {
            const taskEntries = getTaskEntries(task.id);
            const isExpanded = expandedTasks.has(task.id);
            const pct = getPercentage(task.consumedHours, task.allocatedHours);
            const isOver = task.balanceHours < 0;
            const isNearLimit = pct >= 80 && !isOver;

            return (
              <React.Fragment key={task.id}>
                {/* Task row */}
                <TableRow
                  className="cursor-pointer hover:bg-muted/30"
                  onClick={() => toggleTask(task.id)}
                >
                  <TableCell className="text-muted-foreground">
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{task.taskName}</span>
                      {taskEntries.length > 0 && (
                        <Badge variant="outline" className="text-xs">
                          {taskEntries.length} entries
                        </Badge>
                      )}
                      {isOver && (
                        <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {formatHours(task.allocatedHours)}h
                  </TableCell>
                  <TableCell className="text-right">
                    {formatHours(task.consumedHours)}h
                  </TableCell>
                  <TableCell
                    className={`text-right font-medium ${isOver ? "text-destructive" : ""}`}
                  >
                    {formatHours(task.balanceHours)}h
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress
                        value={Math.min(pct, 100)}
                        className="h-2 w-24"
                        indicatorClassName={
                          isOver
                            ? "bg-destructive"
                            : isNearLimit
                              ? "bg-amber-500"
                              : undefined
                        }
                      />
                      <span className="text-xs text-muted-foreground">{pct}%</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={taskStatusVariant[task.status]}>
                      {task.status}
                    </Badge>
                  </TableCell>
                  {onDeleteTask && (
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7">
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Task</AlertDialogTitle>
                            <AlertDialogDescription>
                              Delete &quot;{task.taskName}&quot;? This will also delete{" "}
                              {taskEntries.length} time{" "}
                              {taskEntries.length === 1 ? "entry" : "entries"} and cannot
                              be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => onDeleteTask(task.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  )}
                </TableRow>

                {/* Expanded time entries */}
                {isExpanded && (
                  <TableRow key={`${task.id}-entries`}>
                    <TableCell
                      colSpan={onDeleteTask ? 8 : 7}
                      className="bg-muted/10 p-0"
                    >
                      {taskEntries.length === 0 ? (
                        <div className="flex items-center gap-2 px-10 py-4 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          No time entries for this task.
                          <Link
                            href={`/time-entries?projectId=${projectId}`}
                            className="text-primary hover:underline"
                          >
                            Log time
                          </Link>
                        </div>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow className="border-0 bg-muted/20">
                              <TableHead className="pl-10 text-xs">Date</TableHead>
                              <TableHead className="text-xs">Employee</TableHead>
                              <TableHead className="text-xs">Description</TableHead>
                              <TableHead className="text-right text-xs">Hours</TableHead>
                              {onDeleteEntry && (
                                <TableHead className="w-[60px] text-xs" />
                              )}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {taskEntries.map((entry) => (
                              <TableRow
                                key={entry.id}
                                className="border-0 hover:bg-muted/20"
                              >
                                <TableCell className="pl-10 text-sm text-muted-foreground">
                                  {formatDate(entry.date)}
                                </TableCell>
                                <TableCell className="text-sm">
                                  {entry.employeeName}
                                </TableCell>
                                <TableCell className="max-w-xs text-sm text-muted-foreground">
                                  <span className="line-clamp-1">
                                    {entry.taskDescription || "—"}
                                  </span>
                                </TableCell>
                                <TableCell className="text-right text-sm font-medium">
                                  {formatHours(entry.hoursWorked)}h
                                </TableCell>
                                {onDeleteEntry && (
                                  <TableCell>
                                    <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-6 w-6"
                                        >
                                          <Trash2 className="h-3 w-3 text-destructive" />
                                        </Button>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent>
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>
                                            Delete Time Entry
                                          </AlertDialogTitle>
                                          <AlertDialogDescription>
                                            Delete this time entry ({formatHours(entry.hoursWorked)}h on{" "}
                                            {formatDate(entry.date)})? This action cannot be undone.
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                                          <AlertDialogAction
                                            onClick={() => onDeleteEntry(entry.id)}
                                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                          >
                                            Delete
                                          </AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                                  </TableCell>
                                )}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                    </TableCell>
                  </TableRow>
                )}
              </React.Fragment>
            );
          })}

          {/* Totals row */}
          <TableRow className="border-t-2 bg-muted/30 font-semibold">
            <TableCell />
            <TableCell>Total ({tasks.length} tasks)</TableCell>
            <TableCell className="text-right">{formatHours(totalAllocated)}h</TableCell>
            <TableCell className="text-right">{formatHours(totalConsumed)}h</TableCell>
            <TableCell
              className={`text-right ${totalBalance < 0 ? "text-destructive" : ""}`}
            >
              {formatHours(totalBalance)}h
            </TableCell>
            <TableCell />
            <TableCell />
            {onDeleteTask && <TableCell />}
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
}
