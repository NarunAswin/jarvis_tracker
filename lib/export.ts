import type { Project, TimeEntry } from "./types";

export function exportToCSV(data: Record<string, unknown>[], filename: string) {
  if (data.length === 0) return;
  const headers = Object.keys(data[0]);
  const rows = data.map((row) =>
    headers
      .map((h) => {
        const val = String(row[h] ?? "");
        return val.includes(",") ? `"${val.replace(/"/g, '""')}"` : val;
      })
      .join(",")
  );
  const csv = [headers.join(","), ...rows].join("\n");
  downloadBlob(csv, `${filename}.csv`, "text/csv;charset=utf-8;");
}

export function exportProjectsToCSV(projects: Project[]) {
  exportToCSV(
    projects.map((p) => ({
      ID: p.id,
      "Project Name": p.projectName,
      "Client Name": p.clientName,
      Description: p.description,
      "Allocated Hours": p.allocatedHours,
      "Clocked Hours": p.clockedHours,
      "Consumed Hours": p.consumedHours,
      "Balance Hours": p.balanceHours,
      Status: p.status,
      "Created Date": p.createdDate,
    })),
    "projects-report"
  );
}

export function exportTimeEntriesToCSV(entries: TimeEntry[]) {
  exportToCSV(
    entries.map((e) => ({
      ID: e.id,
      "Project ID": e.projectId,
      "Project Name": e.projectName,
      "Employee Name": e.employeeName,
      Date: e.date,
      "Task Title": e.taskTitle,
      "Task Description": e.taskDescription,
      "Hours Worked": e.hoursWorked,
      "Created Date": e.createdDate,
    })),
    "time-entries-report"
  );
}

export async function exportToExcel(
  data: Record<string, unknown>[],
  filename: string,
  sheetName = "Report"
) {
  const XLSX = await import("xlsx");
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

export async function exportToPDF(
  title: string,
  headers: string[],
  rows: string[][],
  filename: string
) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text(title, 14, 20);
  autoTable(doc, {
    head: [headers],
    body: rows,
    startY: 30,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [59, 130, 246] },
  });
  doc.save(`${filename}.pdf`);
}

function downloadBlob(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function printReport(elementId: string) {
  const element = document.getElementById(elementId);
  if (!element) return;
  const printWindow = window.open("", "_blank");
  if (!printWindow) return;
  printWindow.document.write(`
    <html><head><title>Report</title>
    <style>
      body { font-family: Arial, sans-serif; padding: 20px; }
      table { width: 100%; border-collapse: collapse; margin-top: 20px; }
      th, td { border: 1px solid #ddd; padding: 8px; text-align: left; font-size: 12px; }
      th { background: #3b82f6; color: white; }
      h1 { color: #1e293b; }
    </style></head><body>${element.innerHTML}</body></html>
  `);
  printWindow.document.close();
  printWindow.print();
}
