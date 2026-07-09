"use client";

import Link from "next/link";
import {
  Pencil,
  Trash2,
  Eye,
  ArrowUpDown,
  ListTodo,
} from "lucide-react";
import type { Project } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Progress } from "@/components/ui/progress";
import { formatHours, getPercentage } from "@/lib/utils";

interface ProjectTableProps {
  projects: Project[];
  onDelete: (id: string) => Promise<void>;
  sortBy?: string;
  onSort?: (field: string) => void;
}

const statusVariant: Record<
  Project["status"],
  "default" | "secondary" | "success" | "warning" | "destructive"
> = {
  Active: "success",
  "On Hold": "warning",
  Completed: "default",
  Cancelled: "destructive",
};

export function ProjectTable({
  projects,
  onDelete,
  sortBy,
  onSort,
}: ProjectTableProps) {
  const SortHeader = ({ field, label }: { field: string; label: string }) => (
    <TableHead>
      <Button
        variant="ghost"
        size="sm"
        className="-ml-3 h-8"
        onClick={() => onSort?.(field)}
      >
        {label}
        <ArrowUpDown className="ml-1 h-3 w-3" />
      </Button>
    </TableHead>
  );

  if (projects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <p className="text-lg font-medium">No projects found</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Create your first project to get started.
        </p>
        <Button asChild className="mt-4">
          <Link href="/projects/new">Create Project</Link>
        </Button>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <SortHeader field="projectName" label="Project" />
          <SortHeader field="clientName" label="Client" />
          <SortHeader field="estimatedHours" label="Estimated" />
          <SortHeader field="consumedHours" label="Consumed" />
          <SortHeader field="remainingHours" label="Remaining" />
          <TableHead>Progress</TableHead>
          <SortHeader field="status" label="Status" />
          <TableHead className="w-[80px]">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {projects.map((project) => {
          const pct = getPercentage(project.consumedHours, project.estimatedHours);
          const isOver = project.remainingHours < 0;
          return (
            <TableRow key={project.id}>
              <TableCell>
                <Link
                  href={`/projects/${project.id}`}
                  className="font-medium hover:text-primary hover:underline"
                >
                  {project.projectName}
                </Link>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {project.clientName}
              </TableCell>
              <TableCell>{formatHours(project.estimatedHours)}h</TableCell>
              <TableCell>{formatHours(project.consumedHours)}h</TableCell>
              <TableCell
                className={isOver ? "font-medium text-destructive" : ""}
              >
                {formatHours(project.remainingHours)}h
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <Progress
                    value={Math.min(pct, 100)}
                    className="h-2 w-20"
                    indicatorClassName={
                      pct > 100
                        ? "bg-destructive"
                        : pct > 80
                          ? "bg-amber-500"
                          : undefined
                    }
                  />
                  <span className="text-xs text-muted-foreground">{pct}%</span>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant={statusVariant[project.status]}>
                  {project.status}
                </Badge>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" asChild>
                    <Link href={`/projects/${project.id}`}>
                      <Eye className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button variant="ghost" size="icon" asChild>
                    <Link href={`/projects/${project.id}/edit`}>
                      <Pencil className="h-4 w-4" />
                    </Link>
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete Project</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to delete &quot;{project.projectName}
                          &quot;? All tasks and time entries will be permanently
                          deleted.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => onDelete(project.id)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
