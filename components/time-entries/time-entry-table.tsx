"use client";

import { Pencil, Trash2 } from "lucide-react";
import type { TimeEntry } from "@/lib/types";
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
import { formatDate, formatHours } from "@/lib/utils";

interface TimeEntryTableProps {
  entries: TimeEntry[];
  onDelete: (id: string) => Promise<void>;
  onEdit?: (entry: TimeEntry) => void;
}

export function TimeEntryTable({
  entries,
  onDelete,
  onEdit,
}: TimeEntryTableProps) {
  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <p className="text-lg font-medium">No time entries found</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Log your first time entry to get started.
        </p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Project</TableHead>
          <TableHead>Employee</TableHead>
          <TableHead>Task</TableHead>
          <TableHead>Hours</TableHead>
          <TableHead className="w-[100px]">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((entry) => (
          <TableRow key={entry.id}>
            <TableCell>{formatDate(entry.date)}</TableCell>
            <TableCell className="font-medium">{entry.projectName}</TableCell>
            <TableCell>{entry.employeeName}</TableCell>
            <TableCell>
              <div>
                <p className="font-medium">{entry.taskTitle}</p>
                {entry.taskDescription && (
                  <p className="text-xs text-muted-foreground line-clamp-1">
                    {entry.taskDescription}
                  </p>
                )}
              </div>
            </TableCell>
            <TableCell>{formatHours(entry.hoursWorked)}h</TableCell>
            <TableCell>
              <div className="flex items-center gap-1">
                {onEdit && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onEdit(entry)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                )}
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Time Entry</AlertDialogTitle>
                      <AlertDialogDescription>
                        Delete the entry for &quot;{entry.taskTitle}&quot; on{" "}
                        {formatDate(entry.date)}?
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => onDelete(entry.id)}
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
        ))}
      </TableBody>
    </Table>
  );
}
