"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/header";
import { TimeEntryTable } from "@/components/time-entries/time-entry-table";
import { TimeEntryForm } from "@/components/time-entries/time-entry-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarView } from "@/components/time-entries/calendar-view";
import type { TimeEntryFormData } from "@/lib/schemas";
import type { Project, TimeEntry } from "@/lib/types";

function TimeEntriesContent() {
  const searchParams = useSearchParams();
  const defaultProjectId = searchParams.get("projectId") || undefined;

  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState(defaultProjectId || "all");
  const [monthFilter, setMonthFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(!!defaultProjectId);
  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [view, setView] = useState<"table" | "calendar">("table");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (projectFilter !== "all") params.set("projectId", projectFilter);
      if (monthFilter !== "all") params.set("month", monthFilter);
      if (search) params.set("search", search);

      const [entriesRes, projectsRes] = await Promise.all([
        fetch(`/api/time-entries?${params}`),
        fetch("/api/projects"),
      ]);
      if (entriesRes.ok) setEntries(await entriesRes.json());
      if (projectsRes.ok) setProjects(await projectsRes.json());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [search, projectFilter, monthFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchData, 300);
    return () => clearTimeout(timer);
  }, [fetchData]);

  const handleSubmit = async (data: TimeEntryFormData) => {
    setSubmitting(true);
    try {
      const url = editingEntry
        ? `/api/time-entries/${editingEntry.id}`
        : "/api/time-entries";
      const res = await fetch(url, {
        method: editingEntry ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Failed to save entry");

      if (result.warning) {
        toast.warning(
          `Warning: ${result.warning.projectName} exceeded allocation by ${result.warning.overBy.toFixed(1)}h`
        );
      } else {
        toast.success(editingEntry ? "Entry updated" : "Time logged successfully");
      }

      setDialogOpen(false);
      setEditingEntry(null);
      fetchData();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save entry");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/time-entries/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      if (data.warning) {
        toast.warning(
          `${data.warning.projectName} still over allocation by ${data.warning.overBy.toFixed(1)}h`
        );
      } else {
        toast.success("Entry deleted");
      }
      fetchData();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    }
  };

  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    return {
      value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
    };
  });

  return (
    <div>
      <Header
        title="Time Entries"
        description="Log and manage time entries across projects"
        searchPlaceholder="Search entries..."
        onSearch={setSearch}
      />

      <div className="space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <Select value={projectFilter} onValueChange={setProjectFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All Projects" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Projects</SelectItem>
                {projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.projectName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={monthFilter} onValueChange={setMonthFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All Months" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Months</SelectItem>
                {months.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={view}
              onValueChange={(v) => setView(v as "table" | "calendar")}
            >
              <SelectTrigger className="w-[130px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="table">Table View</SelectItem>
                <SelectItem value="calendar">Calendar View</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            onClick={() => {
              setEditingEntry(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Log Time
          </Button>
        </div>

        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="space-y-3 p-6">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12" />
                ))}
              </div>
            ) : view === "calendar" ? (
              <CalendarView entries={entries} />
            ) : (
              <TimeEntryTable
                entries={entries}
                onDelete={handleDelete}
                onEdit={(entry) => {
                  setEditingEntry(entry);
                  setDialogOpen(true);
                }}
              />
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingEntry(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingEntry ? "Edit Time Entry" : "Log Time Entry"}
            </DialogTitle>
          </DialogHeader>
          <TimeEntryForm
            entry={editingEntry || undefined}
            projects={projects}
            onSubmit={handleSubmit}
            isLoading={submitting}
            defaultProjectId={defaultProjectId}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function TimeEntriesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <Skeleton className="h-10 w-48" />
        </div>
      }
    >
      <TimeEntriesContent />
    </Suspense>
  );
}
