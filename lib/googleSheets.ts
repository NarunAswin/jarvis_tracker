import { google, sheets_v4 } from "googleapis";
import { generateId } from "./utils";
import type { Project, ProjectTask, TimeEntry, HoursWarning } from "./types";
import { env } from "./env";

// ─── Sheet Names ────────────────────────────────────────────────────────────
const PROJECTS_SHEET = "Projects";
const PROJECT_TASKS_SHEET = "ProjectTasks";
const TIME_ENTRIES_SHEET = "TimeEntries";

// ─── Headers ────────────────────────────────────────────────────────────────
const PROJECT_HEADERS = [
  "ID",
  "Project Name",
  "Client Name",
  "Description",
  "Estimated Hours",
  "Consumed Hours",
  "Remaining Hours",
  "Status",
  "Created Date",
];

const PROJECT_TASK_HEADERS = [
  "Task ID",
  "Project ID",
  "Project Name",
  "Task Name",
  "Allocated Hours",
  "Clocked Hours",
  "Consumed Hours",
  "Balance Hours",
  "Status",
  "Created Date",
];

const TIME_ENTRY_HEADERS = [
  "ID",
  "Project ID",
  "Task ID",
  "Project Name",
  "Task Name",
  "Employee Name",
  "Date",
  "Task Description",
  "Hours Worked",
  "Created Date",
];

// ─── Client & Cache ──────────────────────────────────────────────────────────
let sheetsClient: sheets_v4.Sheets | null = null;
const sheetIdCache = new Map<string, number>();

function getAuth() {
  return new google.auth.GoogleAuth({
    credentials: {
      client_email: env.GOOGLE_CLIENT_EMAIL,
      private_key: env.GOOGLE_PRIVATE_KEY,
      project_id: env.GOOGLE_PROJECT_ID,
    },
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
}

function getSpreadsheetId(): string {
  return env.GOOGLE_SHEET_ID;
}

async function getSheets(): Promise<sheets_v4.Sheets> {
  if (!sheetsClient) {
    const auth = getAuth();
    sheetsClient = google.sheets({ version: "v4", auth });
  }
  return sheetsClient;
}

async function getSheetId(sheetName: string): Promise<number> {
  if (sheetIdCache.has(sheetName)) {
    return sheetIdCache.get(sheetName)!;
  }
  const sheets = await getSheets();
  const response = await sheets.spreadsheets.get({
    spreadsheetId: getSpreadsheetId(),
  });
  const sheet = response.data.sheets?.find(
    (s) => s.properties?.title === sheetName
  );
  if (!sheet?.properties?.sheetId && sheet?.properties?.sheetId !== 0) {
    throw new Error(`Sheet "${sheetName}" not found in spreadsheet.`);
  }
  const id = sheet.properties.sheetId;
  sheetIdCache.set(sheetName, id);
  return id;
}

async function ensureSheetExists(sheetName: string): Promise<void> {
  const sheets = await getSheets();
  const response = await sheets.spreadsheets.get({
    spreadsheetId: getSpreadsheetId(),
  });
  const exists = response.data.sheets?.some(
    (s) => s.properties?.title === sheetName
  );
  if (!exists) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: getSpreadsheetId(),
      requestBody: {
        requests: [
          {
            addSheet: {
              properties: { title: sheetName },
            },
          },
        ],
      },
    });
    sheetIdCache.clear();
  }
}

async function ensureHeaders(
  sheetName: string,
  headers: string[]
): Promise<void> {
  await ensureSheetExists(sheetName);
  const sheets = await getSheets();
  const range = `'${sheetName}'!A1:${String.fromCharCode(64 + headers.length)}1`;
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: getSpreadsheetId(),
    range,
  });
  const existing = response.data.values?.[0];
  if (!existing || existing.length === 0) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: getSpreadsheetId(),
      range: `'${sheetName}'!A1`,
      valueInputOption: "RAW",
      requestBody: { values: [headers] },
    });
  }
}

async function deleteRow(sheetName: string, rowIndex: number): Promise<void> {
  const sheets = await getSheets();
  const sheetId = await getSheetId(sheetName);
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: getSpreadsheetId(),
    requestBody: {
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId,
              dimension: "ROWS",
              startIndex: rowIndex - 1,
              endIndex: rowIndex,
            },
          },
        },
      ],
    },
  });
}

// ─── Row Converters ──────────────────────────────────────────────────────────
function rowToProject(row: string[]): Project {
  return {
    id: row[0] || "",
    projectName: row[1] || "",
    clientName: row[2] || "",
    description: row[3] || "",
    estimatedHours: parseFloat(row[4]) || 0,
    consumedHours: parseFloat(row[5]) || 0,
    remainingHours: parseFloat(row[6]) || 0,
    status: (row[7] as Project["status"]) || "Active",
    createdDate: row[8] || "",
  };
}

function projectToRow(project: Project): string[] {
  return [
    project.id,
    project.projectName,
    project.clientName,
    project.description,
    String(project.estimatedHours),
    String(project.consumedHours),
    String(project.remainingHours),
    project.status,
    project.createdDate,
  ];
}

function rowToProjectTask(row: string[]): ProjectTask {
  return {
    id: row[0] || "",
    projectId: row[1] || "",
    projectName: row[2] || "",
    taskName: row[3] || "",
    allocatedHours: parseFloat(row[4]) || 0,
    clockedHours: parseFloat(row[5]) || 0,
    consumedHours: parseFloat(row[6]) || 0,
    balanceHours: parseFloat(row[7]) || 0,
    status: (row[8] as ProjectTask["status"]) || "Not Started",
    createdDate: row[9] || "",
  };
}

function projectTaskToRow(task: ProjectTask): string[] {
  return [
    task.id,
    task.projectId,
    task.projectName,
    task.taskName,
    String(task.allocatedHours),
    String(task.clockedHours),
    String(task.consumedHours),
    String(task.balanceHours),
    task.status,
    task.createdDate,
  ];
}

function rowToTimeEntry(row: string[]): TimeEntry {
  return {
    id: row[0] || "",
    projectId: row[1] || "",
    taskId: row[2] || "",
    projectName: row[3] || "",
    taskName: row[4] || "",
    employeeName: row[5] || "",
    date: row[6] || "",
    taskDescription: row[7] || "",
    hoursWorked: parseFloat(row[8]) || 0,
    createdDate: row[9] || "",
  };
}

function timeEntryToRow(entry: TimeEntry): string[] {
  return [
    entry.id,
    entry.projectId,
    entry.taskId,
    entry.projectName,
    entry.taskName,
    entry.employeeName,
    entry.date,
    entry.taskDescription,
    String(entry.hoursWorked),
    entry.createdDate,
  ];
}

// ─── Row Fetchers ────────────────────────────────────────────────────────────
async function getProjectRows(): Promise<{ rowIndex: number; project: Project }[]> {
  await ensureHeaders(PROJECTS_SHEET, PROJECT_HEADERS);
  const sheets = await getSheets();
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: getSpreadsheetId(),
    range: `'${PROJECTS_SHEET}'!A2:I`,
  });
  const rows = response.data.values || [];
  return rows.map((row, index) => ({
    rowIndex: index + 2,
    project: rowToProject(row),
  }));
}

async function getProjectTaskRows(): Promise<{ rowIndex: number; task: ProjectTask }[]> {
  await ensureHeaders(PROJECT_TASKS_SHEET, PROJECT_TASK_HEADERS);
  const sheets = await getSheets();
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: getSpreadsheetId(),
    range: `'${PROJECT_TASKS_SHEET}'!A2:J`,
  });
  const rows = response.data.values || [];
  return rows.map((row, index) => ({
    rowIndex: index + 2,
    task: rowToProjectTask(row),
  }));
}

async function getTimeEntryRows(): Promise<{ rowIndex: number; entry: TimeEntry }[]> {
  await ensureHeaders(TIME_ENTRIES_SHEET, TIME_ENTRY_HEADERS);
  const sheets = await getSheets();
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: getSpreadsheetId(),
    range: `'${TIME_ENTRIES_SHEET}'!A2:J`,
  });
  const rows = response.data.values || [];
  return rows.map((row, index) => ({
    rowIndex: index + 2,
    entry: rowToTimeEntry(row),
  }));
}

// ─── Project CRUD ────────────────────────────────────────────────────────────
export async function getProjects(): Promise<Project[]> {
  const rows = await getProjectRows();
  return rows.map((r) => r.project).filter((p) => p.id);
}

export async function getProjectById(id: string): Promise<Project | null> {
  const rows = await getProjectRows();
  const found = rows.find((r) => r.project.id === id);
  return found?.project ?? null;
}

export async function createProject(
  data: Omit<Project, "id" | "estimatedHours" | "consumedHours" | "remainingHours" | "createdDate">
): Promise<Project> {
  await ensureHeaders(PROJECTS_SHEET, PROJECT_HEADERS);
  const project: Project = {
    id: generateId(),
    ...data,
    estimatedHours: 0,
    consumedHours: 0,
    remainingHours: 0,
    createdDate: new Date().toISOString(),
  };
  const sheets = await getSheets();
  await sheets.spreadsheets.values.append({
    spreadsheetId: getSpreadsheetId(),
    range: `'${PROJECTS_SHEET}'!A:I`,
    valueInputOption: "RAW",
    requestBody: { values: [projectToRow(project)] },
  });
  return project;
}

export async function updateProject(
  id: string,
  data: Partial<Omit<Project, "id" | "estimatedHours" | "consumedHours" | "remainingHours" | "createdDate">>
): Promise<Project> {
  const rows = await getProjectRows();
  const found = rows.find((r) => r.project.id === id);
  if (!found) throw new Error("Project not found");

  const updated: Project = { ...found.project, ...data };

  // Recalculate from tasks
  const totals = await calculateProjectTotalsFromTasks(id);
  updated.estimatedHours = totals.estimatedHours;
  updated.consumedHours = totals.consumedHours;
  updated.remainingHours = totals.remainingHours;

  const sheets = await getSheets();
  await sheets.spreadsheets.values.update({
    spreadsheetId: getSpreadsheetId(),
    range: `'${PROJECTS_SHEET}'!A${found.rowIndex}:I${found.rowIndex}`,
    valueInputOption: "RAW",
    requestBody: { values: [projectToRow(updated)] },
  });
  return updated;
}

export async function deleteProject(id: string): Promise<void> {
  // Delete associated tasks and time entries first
  const tasks = await getTasksByProjectId(id);
  for (const task of tasks) {
    await deleteProjectTask(task.id);
  }

  const rows = await getProjectRows();
  const found = rows.find((r) => r.project.id === id);
  if (!found) throw new Error("Project not found");
  await deleteRow(PROJECTS_SHEET, found.rowIndex);
}

// ─── ProjectTask CRUD ────────────────────────────────────────────────────────
export async function getProjectTasks(): Promise<ProjectTask[]> {
  const rows = await getProjectTaskRows();
  return rows.map((r) => r.task).filter((t) => t.id);
}

export async function getTasksByProjectId(projectId: string): Promise<ProjectTask[]> {
  const rows = await getProjectTaskRows();
  return rows
    .map((r) => r.task)
    .filter((t) => t.id && t.projectId === projectId);
}

export async function getTaskById(taskId: string): Promise<ProjectTask | null> {
  const rows = await getProjectTaskRows();
  const found = rows.find((r) => r.task.id === taskId);
  return found?.task ?? null;
}

export async function createProjectTask(
  data: Omit<ProjectTask, "id" | "clockedHours" | "consumedHours" | "balanceHours" | "status" | "createdDate">
): Promise<ProjectTask> {
  await ensureHeaders(PROJECT_TASKS_SHEET, PROJECT_TASK_HEADERS);
  const task: ProjectTask = {
    id: generateId(),
    ...data,
    clockedHours: 0,
    consumedHours: 0,
    balanceHours: data.allocatedHours,
    status: "Not Started",
    createdDate: new Date().toISOString(),
  };
  const sheets = await getSheets();
  await sheets.spreadsheets.values.append({
    spreadsheetId: getSpreadsheetId(),
    range: `'${PROJECT_TASKS_SHEET}'!A:J`,
    valueInputOption: "RAW",
    requestBody: { values: [projectTaskToRow(task)] },
  });
  return task;
}

export async function updateProjectTask(
  taskId: string,
  data: Partial<Omit<ProjectTask, "id" | "projectId" | "projectName" | "clockedHours" | "consumedHours" | "balanceHours" | "createdDate">>
): Promise<ProjectTask> {
  const rows = await getProjectTaskRows();
  const found = rows.find((r) => r.task.id === taskId);
  if (!found) throw new Error("Task not found");

  const updated: ProjectTask = { ...found.task, ...data };
  // Recalculate balance based on new allocated hours
  updated.balanceHours = updated.allocatedHours - updated.clockedHours;

  const sheets = await getSheets();
  await sheets.spreadsheets.values.update({
    spreadsheetId: getSpreadsheetId(),
    range: `'${PROJECT_TASKS_SHEET}'!A${found.rowIndex}:J${found.rowIndex}`,
    valueInputOption: "RAW",
    requestBody: { values: [projectTaskToRow(updated)] },
  });

  // Sync project totals after task update
  await syncProjectFromTasks(found.task.projectId);

  return updated;
}

export async function deleteProjectTask(taskId: string): Promise<void> {
  // Delete all time entries for this task (cascade)
  const entryRows = await getTimeEntryRows();
  const taskEntries = entryRows.filter((r) => r.entry.taskId === taskId);

  // Delete in reverse order so row indices remain valid
  const sortedEntries = taskEntries.sort((a, b) => b.rowIndex - a.rowIndex);
  for (const { rowIndex } of sortedEntries) {
    await deleteRow(TIME_ENTRIES_SHEET, rowIndex);
  }

  const taskRows = await getProjectTaskRows();
  const found = taskRows.find((r) => r.task.id === taskId);
  if (!found) throw new Error("Task not found");

  const projectId = found.task.projectId;
  await deleteRow(PROJECT_TASKS_SHEET, found.rowIndex);

  // Re-sync project after deletion
  await syncProjectFromTasks(projectId);
}

// ─── Time Entry CRUD ─────────────────────────────────────────────────────────
export async function getTimeEntries(filters?: {
  projectId?: string;
  taskId?: string;
  employeeName?: string;
  month?: string;
}): Promise<TimeEntry[]> {
  const rows = await getTimeEntryRows();
  let entries = rows.map((r) => r.entry).filter((e) => e.id);

  if (filters?.projectId) {
    entries = entries.filter((e) => e.projectId === filters.projectId);
  }
  if (filters?.taskId) {
    entries = entries.filter((e) => e.taskId === filters.taskId);
  }
  if (filters?.employeeName) {
    const search = filters.employeeName.toLowerCase();
    entries = entries.filter((e) =>
      e.employeeName.toLowerCase().includes(search)
    );
  }
  if (filters?.month) {
    entries = entries.filter((e) => e.date.startsWith(filters.month!));
  }
  return entries.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}

export async function getTimeEntryById(id: string): Promise<TimeEntry | null> {
  const rows = await getTimeEntryRows();
  const found = rows.find((r) => r.entry.id === id);
  return found?.entry ?? null;
}

export async function getDailyHoursForEmployee(
  employeeName: string,
  date: string,
  excludeEntryId?: string
): Promise<number> {
  const entries = await getTimeEntries({ employeeName });
  return entries
    .filter((e) => e.date === date && e.id !== excludeEntryId)
    .reduce((sum, e) => sum + e.hoursWorked, 0);
}

export async function createTimeEntry(
  data: Omit<TimeEntry, "id" | "createdDate">
): Promise<{ entry: TimeEntry; warning?: HoursWarning }> {
  await ensureHeaders(TIME_ENTRIES_SHEET, TIME_ENTRY_HEADERS);

  // Validate task exists and check balance
  const task = await getTaskById(data.taskId);
  if (!task) throw new Error("Task not found");

  if (task.balanceHours < data.hoursWorked) {
    throw new Error(
      `Cannot log ${data.hoursWorked}h. Task "${task.taskName}" only has ${task.balanceHours.toFixed(1)}h remaining.`
    );
  }

  const dailyHours = await getDailyHoursForEmployee(data.employeeName, data.date);
  if (dailyHours + data.hoursWorked > 24) {
    throw new Error(
      `Total hours for ${data.date} would exceed 24 hours (${dailyHours + data.hoursWorked}h).`
    );
  }

  const entry: TimeEntry = {
    id: generateId(),
    ...data,
    createdDate: new Date().toISOString(),
  };

  const sheets = await getSheets();
  await sheets.spreadsheets.values.append({
    spreadsheetId: getSpreadsheetId(),
    range: `'${TIME_ENTRIES_SHEET}'!A:J`,
    valueInputOption: "RAW",
    requestBody: { values: [timeEntryToRow(entry)] },
  });

  const warning = await syncTaskHours(data.taskId);
  await syncProjectFromTasks(data.projectId);
  return { entry, warning };
}

export async function updateTimeEntry(
  id: string,
  data: Partial<Omit<TimeEntry, "id" | "createdDate">>
): Promise<{ entry: TimeEntry; warning?: HoursWarning }> {
  const rows = await getTimeEntryRows();
  const found = rows.find((r) => r.entry.id === id);
  if (!found) throw new Error("Time entry not found");

  const updated: TimeEntry = { ...found.entry, ...data };

  const dailyHours = await getDailyHoursForEmployee(
    updated.employeeName,
    updated.date,
    id
  );
  if (dailyHours + updated.hoursWorked > 24) {
    throw new Error(
      `Total hours for ${updated.date} would exceed 24 hours (${dailyHours + updated.hoursWorked}h).`
    );
  }

  const sheets = await getSheets();
  await sheets.spreadsheets.values.update({
    spreadsheetId: getSpreadsheetId(),
    range: `'${TIME_ENTRIES_SHEET}'!A${found.rowIndex}:J${found.rowIndex}`,
    valueInputOption: "RAW",
    requestBody: { values: [timeEntryToRow(updated)] },
  });

  const oldTaskId = found.entry.taskId;
  const oldProjectId = found.entry.projectId;

  const warning = await syncTaskHours(updated.taskId);
  await syncProjectFromTasks(updated.projectId);

  if (oldTaskId !== updated.taskId) {
    await syncTaskHours(oldTaskId);
  }
  if (oldProjectId !== updated.projectId) {
    await syncProjectFromTasks(oldProjectId);
  }

  return { entry: updated, warning };
}

export async function deleteTimeEntry(
  id: string
): Promise<{ projectId: string; taskId: string; warning?: HoursWarning }> {
  const rows = await getTimeEntryRows();
  const found = rows.find((r) => r.entry.id === id);
  if (!found) throw new Error("Time entry not found");

  const { projectId, taskId } = found.entry;
  await deleteRow(TIME_ENTRIES_SHEET, found.rowIndex);

  const warning = await syncTaskHours(taskId);
  await syncProjectFromTasks(projectId);
  return { projectId, taskId, warning };
}

// ─── Sync / Calculations ─────────────────────────────────────────────────────
export async function calculateProjectTotalsFromTasks(projectId: string): Promise<{
  estimatedHours: number;
  consumedHours: number;
  remainingHours: number;
}> {
  const tasks = await getTasksByProjectId(projectId);
  const estimatedHours = tasks.reduce((s, t) => s + t.allocatedHours, 0);
  const consumedHours = tasks.reduce((s, t) => s + t.consumedHours, 0);
  const remainingHours = tasks.reduce((s, t) => s + t.balanceHours, 0);
  return { estimatedHours, consumedHours, remainingHours };
}

export async function syncTaskHours(taskId: string): Promise<HoursWarning | undefined> {
  const taskRows = await getProjectTaskRows();
  const found = taskRows.find((r) => r.task.id === taskId);
  if (!found) return undefined;

  const entries = await getTimeEntries({ taskId });
  const clockedHours = entries.reduce((s, e) => s + e.hoursWorked, 0);
  const consumedHours = clockedHours;
  const balanceHours = found.task.allocatedHours - clockedHours;

  // Auto-update task status
  let status: ProjectTask["status"] = "Not Started";
  if (clockedHours > 0 && balanceHours > 0) status = "In Progress";
  else if (balanceHours <= 0 && clockedHours > 0) status = "Completed";

  const updatedTask: ProjectTask = {
    ...found.task,
    clockedHours,
    consumedHours,
    balanceHours,
    status,
  };

  const sheets = await getSheets();
  await sheets.spreadsheets.values.update({
    spreadsheetId: getSpreadsheetId(),
    range: `'${PROJECT_TASKS_SHEET}'!A${found.rowIndex}:J${found.rowIndex}`,
    valueInputOption: "RAW",
    requestBody: { values: [projectTaskToRow(updatedTask)] },
  });

  if (balanceHours < 0) {
    return {
      taskId,
      taskName: found.task.taskName,
      projectId: found.task.projectId,
      projectName: found.task.projectName,
      allocatedHours: found.task.allocatedHours,
      clockedHours,
      overBy: Math.abs(balanceHours),
    };
  }
  return undefined;
}

export async function syncProjectFromTasks(projectId: string): Promise<void> {
  const rows = await getProjectRows();
  const found = rows.find((r) => r.project.id === projectId);
  if (!found) return;

  const totals = await calculateProjectTotalsFromTasks(projectId);
  const updated: Project = {
    ...found.project,
    ...totals,
  };

  const sheets = await getSheets();
  await sheets.spreadsheets.values.update({
    spreadsheetId: getSpreadsheetId(),
    range: `'${PROJECTS_SHEET}'!A${found.rowIndex}:I${found.rowIndex}`,
    valueInputOption: "RAW",
    requestBody: { values: [projectToRow(updated)] },
  });
}

export async function getProjectsWithLowBalance(
  thresholdPercent = 10
): Promise<Project[]> {
  const projects = await getProjects();
  return projects.filter((p) => {
    if (p.estimatedHours <= 0) return false;
    const remaining = (p.remainingHours / p.estimatedHours) * 100;
    return remaining <= thresholdPercent && p.status === "Active";
  });
}
