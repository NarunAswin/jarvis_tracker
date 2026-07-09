"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  Users,
  FolderKanban,
  Calendar,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  exportProjectsToCSV,
  exportTimeEntriesToCSV,
  exportToExcel,
  exportToPDF,
  printReport,
} from "@/lib/export";
import { formatHours } from "@/lib/utils";
import type { Project, TimeEntry } from "@/lib/types";

export default function ReportsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(
    `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`
  );

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, eRes] = await Promise.all([
        fetch("/api/projects"),
        fetch(`/api/time-entries?month=${month}`),
      ]);
      if (pRes.ok) setProjects(await pRes.json());
      if (eRes.ok) setEntries(await eRes.json());
    } catch {
      toast.error("Failed to load report data");
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const employeeReport = entries.reduce(
    (acc, e) => {
      if (!acc[e.employeeName]) {
        acc[e.employeeName] = { hours: 0, entries: 0, projects: new Set() };
      }
      acc[e.employeeName].hours += e.hoursWorked;
      acc[e.employeeName].entries += 1;
      acc[e.employeeName].projects.add(e.projectName);
      return acc;
    },
    {} as Record<
      string,
      { hours: number; entries: number; projects: Set<string> }
    >
  );

  const projectReport = projects.map((p) => ({
    ...p,
    utilization:
      p.allocatedHours > 0
        ? Math.round((p.clockedHours / p.allocatedHours) * 100)
        : 0,
  }));

  const totalHours = entries.reduce((s, e) => s + e.hoursWorked, 0);

  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    return {
      value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
    };
  });

  const handleExportCSV = (type: string) => {
    if (type === "projects") exportProjectsToCSV(projects);
    else exportTimeEntriesToCSV(entries);
    toast.success("CSV exported");
  };

  const handleExportExcel = async (type: string) => {
    if (type === "projects") {
      await exportToExcel(
        projects.map((p) => ({
          "Project Name": p.projectName,
          Client: p.clientName,
          Allocated: p.allocatedHours,
          Clocked: p.clockedHours,
          Balance: p.balanceHours,
          Status: p.status,
        })),
        "projects-report"
      );
    } else if (type === "employees") {
      await exportToExcel(
        Object.entries(employeeReport).map(([name, data]) => ({
          Employee: name,
          "Total Hours": data.hours,
          Entries: data.entries,
          Projects: data.projects.size,
        })),
        "employee-report",
        "Employees"
      );
    } else {
      await exportToExcel(
        entries.map((e) => ({
          Date: e.date,
          Project: e.projectName,
          Employee: e.employeeName,
          Task: e.taskTitle,
          Hours: e.hoursWorked,
        })),
        "hours-report"
      );
    }
    toast.success("Excel exported");
  };

  const handleExportPDF = async () => {
    await exportToPDF(
      "Monthly Hours Report",
      ["Project", "Employee", "Task", "Hours", "Date"],
      entries.map((e) => [
        e.projectName,
        e.employeeName,
        e.taskTitle,
        String(e.hoursWorked),
        e.date,
      ]),
      "monthly-report"
    );
    toast.success("PDF exported");
  };

  return (
    <div>
      <Header
        title="Reports"
        description="Generate and export project and time reports"
      />

      <div className="space-y-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Select month" />
            </SelectTrigger>
            <SelectContent>
              {months.map((m) => (
                <SelectItem key={m.value} value={m.value}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => handleExportCSV("projects")}>
              <Download className="h-4 w-4" />
              CSV Projects
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleExportCSV("hours")}>
              <Download className="h-4 w-4" />
              CSV Hours
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleExportExcel("hours")}>
              <FileSpreadsheet className="h-4 w-4" />
              Excel
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportPDF}>
              <FileText className="h-4 w-4" />
              PDF
            </Button>
            <Button variant="outline" size="sm" onClick={() => printReport("report-content")}>
              <Printer className="h-4 w-4" />
              Print
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Clock className="h-4 w-4" />
                Total Hours
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{formatHours(totalHours)}h</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Users className="h-4 w-4" />
                Employees
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">
                {Object.keys(employeeReport).length}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Calendar className="h-4 w-4" />
                Entries
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{entries.length}</p>
            </CardContent>
          </Card>
        </div>

        <div id="report-content">
          <Tabs defaultValue="projects">
            <TabsList>
              <TabsTrigger value="projects">
                <FolderKanban className="mr-2 h-4 w-4" />
                Project Report
              </TabsTrigger>
              <TabsTrigger value="employees">
                <Users className="mr-2 h-4 w-4" />
                Employee Report
              </TabsTrigger>
              <TabsTrigger value="hours">
                <Clock className="mr-2 h-4 w-4" />
                Hours Report
              </TabsTrigger>
            </TabsList>

            <TabsContent value="projects">
              <Card>
                <CardContent className="p-0 pt-4">
                  {loading ? (
                    <Skeleton className="m-4 h-48" />
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Project</TableHead>
                          <TableHead>Client</TableHead>
                          <TableHead>Allocated</TableHead>
                          <TableHead>Clocked</TableHead>
                          <TableHead>Balance</TableHead>
                          <TableHead>Utilization</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {projectReport.map((p) => (
                          <TableRow key={p.id}>
                            <TableCell className="font-medium">
                              {p.projectName}
                            </TableCell>
                            <TableCell>{p.clientName}</TableCell>
                            <TableCell>{formatHours(p.allocatedHours)}h</TableCell>
                            <TableCell>{formatHours(p.clockedHours)}h</TableCell>
                            <TableCell
                              className={
                                p.balanceHours < 0 ? "text-destructive" : ""
                              }
                            >
                              {formatHours(p.balanceHours)}h
                            </TableCell>
                            <TableCell>{p.utilization}%</TableCell>
                            <TableCell>{p.status}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="employees">
              <Card>
                <CardContent className="p-0 pt-4">
                  {loading ? (
                    <Skeleton className="m-4 h-48" />
                  ) : Object.keys(employeeReport).length === 0 ? (
                    <p className="p-8 text-center text-muted-foreground">
                      No employee data for this month
                    </p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Employee</TableHead>
                          <TableHead>Total Hours</TableHead>
                          <TableHead>Entries</TableHead>
                          <TableHead>Projects</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {Object.entries(employeeReport)
                          .sort(([, a], [, b]) => b.hours - a.hours)
                          .map(([name, data]) => (
                            <TableRow key={name}>
                              <TableCell className="font-medium">{name}</TableCell>
                              <TableCell>{formatHours(data.hours)}h</TableCell>
                              <TableCell>{data.entries}</TableCell>
                              <TableCell>{data.projects.size}</TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="hours">
              <Card>
                <CardContent className="p-0 pt-4">
                  {loading ? (
                    <Skeleton className="m-4 h-48" />
                  ) : entries.length === 0 ? (
                    <p className="p-8 text-center text-muted-foreground">
                      No time entries for this month
                    </p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Project</TableHead>
                          <TableHead>Employee</TableHead>
                          <TableHead>Task</TableHead>
                          <TableHead>Hours</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {entries.map((e) => (
                          <TableRow key={e.id}>
                            <TableCell>{e.date}</TableCell>
                            <TableCell>{e.projectName}</TableCell>
                            <TableCell>{e.employeeName}</TableCell>
                            <TableCell>{e.taskTitle}</TableCell>
                            <TableCell>{formatHours(e.hoursWorked)}h</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
