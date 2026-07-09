import { google, sheets_v4 } from "googleapis";
import { generateId } from "./utils";
import type { Project, TimeEntry, HoursWarning } from "./types";
import { env } from "./env";

const PROJECTS_SHEET = "Projects";
const TIME_ENTRIES_SHEET = "Time Entries";

const PROJECT_HEADERS = [
  "ID",
  "Project Name",
  "Client Name",
  "Description",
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
  "Project Name",
  "Employee Name",
  "Date",
  "Task Title",
  "Task Description",
  "Hours Worked",
  "Created Date",
];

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
              properties: {
                title: sheetName,
              },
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

function rowToProject(row: string[]): Project {
  return {
    id: row[0] || "",
    projectName: row[1] || "",
    clientName: row[2] || "",
    description: row[3] || "",
    allocatedHours: parseFloat(row[4]) || 0,
    clockedHours: parseFloat(row[5]) || 0,
    consumedHours: parseFloat(row[6]) || 0,
    balanceHours: parseFloat(row[7]) || 0,
    status: (row[8] as Project["status"]) || "Active",
    createdDate: row[9] || "",
  };
}

function projectToRow(project: Project): string[] {
  return [
    project.id,
    project.projectName,
    project.clientName,
    project.description,
    String(project.allocatedHours),
    String(project.clockedHours),
    String(project.consumedHours),
    String(project.balanceHours),
    project.status,
    project.createdDate,
  ];
}

function rowToTimeEntry(row: string[]): TimeEntry {
  return {
    id: row[0] || "",
    projectId: row[1] || "",
    projectName: row[2] || "",
    employeeName: row[3] || "",
    date: row[4] || "",
    taskTitle: row[5] || "",
    taskDescription: row[6] || "",
    hoursWorked: parseFloat(row[7]) || 0,
    createdDate: row[8] || "",
  };
}

function timeEntryToRow(entry: TimeEntry): string[] {
  return [
    entry.id,
    entry.projectId,
    entry.projectName,
    entry.employeeName,
    entry.date,
    entry.taskTitle,
    entry.taskDescription,
    String(entry.hoursWorked),
    entry.createdDate,
  ];
}

async function getProjectRows(): Promise<{ rowIndex: number; project: Project }[]> {
  await ensureHeaders(PROJECTS_SHEET, PROJECT_HEADERS);
  const sheets = await getSheets();
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: getSpreadsheetId(),
    range: `'${PROJECTS_SHEET}'!A2:J`,
  });
  const rows = response.data.values || [];
  return rows.map((row, index) => ({
    rowIndex: index + 2,
    project: rowToProject(row),
  }));
}

async function getTimeEntryRows(): Promise<
  { rowIndex: number; entry: TimeEntry }[]
> {
  await ensureHeaders(TIME_ENTRIES_SHEET, TIME_ENTRY_HEADERS);
  const sheets = await getSheets();
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: getSpreadsheetId(),
    range: `'${TIME_ENTRIES_SHEET}'!A2:I`,
  });
  const rows = response.data.values || [];
  return rows.map((row, index) => ({
    rowIndex: index + 2,
    entry: rowToTimeEntry(row),
  }));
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
  data: Omit<
    Project,
    "id" | "clockedHours" | "consumedHours" | "balanceHours" | "createdDate"
  >
): Promise<Project> {
  await ensureHeaders(PROJECTS_SHEET, PROJECT_HEADERS);
  const project: Project = {
    id: generateId(),
    ...data,
    clockedHours: 0,
    consumedHours: 0,
    balanceHours: data.allocatedHours,
    createdDate: new Date().toISOString(),
  };
  const sheets = await getSheets();
  await sheets.spreadsheets.values.append({
    spreadsheetId: getSpreadsheetId(),
    range: `'${PROJECTS_SHEET}'!A:J`,
    valueInputOption: "RAW",
    requestBody: { values: [projectToRow(project)] },
  });
  return project;
}

export async function updateProject(
  id: string,
  data: Partial<
    Omit<Project, "id" | "clockedHours" | "consumedHours" | "balanceHours" | "createdDate">
  >
): Promise<Project> {
  const rows = await getProjectRows();
  const found = rows.find((r) => r.project.id === id);
  if (!found) throw new Error("Project not found");

  const updated: Project = {
    ...found.project,
    ...data,
  };

  const hours = await calculateProjectHours(id);
  updated.clockedHours = hours.clockedHours;
  updated.consumedHours = hours.consumedHours;
  updated.balanceHours = updated.allocatedHours - hours.clockedHours;

  const sheets = await getSheets();
  await sheets.spreadsheets.values.update({
    spreadsheetId: getSpreadsheetId(),
    range: `'${PROJECTS_SHEET}'!A${found.rowIndex}:J${found.rowIndex}`,
    valueInputOption: "RAW",
    requestBody: { values: [projectToRow(updated)] },
  });
  return updated;
}

export async function deleteProject(id: string): Promise<void> {
  const rows = await getProjectRows();
  const found = rows.find((r) => r.project.id === id);
  if (!found) throw new Error("Project not found");
  await deleteRow(PROJECTS_SHEET, found.rowIndex);
}

export async function getTimeEntries(filters?: {
  projectId?: string;
  employeeName?: string;
  month?: string;
}): Promise<TimeEntry[]> {
  const rows = await getTimeEntryRows();
  let entries = rows.map((r) => r.entry).filter((e) => e.id);

  if (filters?.projectId) {
    entries = entries.filter((e) => e.projectId === filters.projectId);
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

  const dailyHours = await getDailyHoursForEmployee(
    data.employeeName,
    data.date
  );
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
    range: `'${TIME_ENTRIES_SHEET}'!A:I`,
    valueInputOption: "RAW",
    requestBody: { values: [timeEntryToRow(entry)] },
  });

  const warning = await syncProjectHours(data.projectId);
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
    range: `'${TIME_ENTRIES_SHEET}'!A${found.rowIndex}:I${found.rowIndex}`,
    valueInputOption: "RAW",
    requestBody: { values: [timeEntryToRow(updated)] },
  });

  const oldProjectId = found.entry.projectId;
  const warning = await syncProjectHours(updated.projectId);
  if (oldProjectId !== updated.projectId) {
    await syncProjectHours(oldProjectId);
  }
  return { entry: updated, warning };
}

export async function deleteTimeEntry(
  id: string
): Promise<{ projectId: string; warning?: HoursWarning }> {
  const rows = await getTimeEntryRows();
  const found = rows.find((r) => r.entry.id === id);
  if (!found) throw new Error("Time entry not found");

  const projectId = found.entry.projectId;
  await deleteRow(TIME_ENTRIES_SHEET, found.rowIndex);
  const warning = await syncProjectHours(projectId);
  return { projectId, warning };
}

export async function calculateProjectHours(projectId: string): Promise<{
  clockedHours: number;
  consumedHours: number;
}> {
  const entries = await getTimeEntries({ projectId });
  const clockedHours = entries.reduce((sum, e) => sum + e.hoursWorked, 0);
  return { clockedHours, consumedHours: clockedHours };
}

export async function syncProjectHours(
  projectId: string
): Promise<HoursWarning | undefined> {
  const rows = await getProjectRows();
  const found = rows.find((r) => r.project.id === projectId);
  if (!found) return undefined;

  const hours = await calculateProjectHours(projectId);
  const balanceHours = found.project.allocatedHours - hours.clockedHours;

  const updated: Project = {
    ...found.project,
    clockedHours: hours.clockedHours,
    consumedHours: hours.consumedHours,
    balanceHours,
  };

  const sheets = await getSheets();
  await sheets.spreadsheets.values.update({
    spreadsheetId: getSpreadsheetId(),
    range: `'${PROJECTS_SHEET}'!A${found.rowIndex}:J${found.rowIndex}`,
    valueInputOption: "RAW",
    requestBody: { values: [projectToRow(updated)] },
  });

  if (balanceHours < 0) {
    return {
      projectId,
      projectName: found.project.projectName,
      allocatedHours: found.project.allocatedHours,
      clockedHours: hours.clockedHours,
      overBy: Math.abs(balanceHours),
    };
  }
  return undefined;
}

export async function getProjectsWithLowBalance(
  thresholdPercent = 10
): Promise<Project[]> {
  const projects = await getProjects();
  return projects.filter((p) => {
    if (p.allocatedHours <= 0) return false;
    const remaining = (p.balanceHours / p.allocatedHours) * 100;
    return remaining <= thresholdPercent && p.status === "Active";
  });
}
