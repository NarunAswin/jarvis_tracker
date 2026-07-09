"use client";

import { CheckCircle2, ExternalLink, Key, Sheet } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const envVars = [
  {
    name: "GOOGLE_PROJECT_ID",
    description: "Your Google Cloud project ID",
  },
  {
    name: "GOOGLE_CLIENT_EMAIL",
    description: "Service account email address",
  },
  {
    name: "GOOGLE_PRIVATE_KEY",
    description: "Service account private key (with \\n for newlines)",
  },
  {
    name: "GOOGLE_SHEET_ID",
    description: "The ID from your Google Spreadsheet URL",
  },
];

const sheetStructure = [
  {
    name: "Projects",
    columns: [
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
    ],
  },
  {
    name: "Time Entries",
    columns: [
      "ID",
      "Project ID",
      "Project Name",
      "Employee Name",
      "Date",
      "Task Title",
      "Task Description",
      "Hours Worked",
      "Created Date",
    ],
  },
];

export default function SettingsPage() {
  return (
    <div>
      <Header
        title="Settings"
        description="Google Sheets configuration and setup guide"
      />

      <div className="space-y-6 p-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Key className="h-5 w-5" />
              Environment Variables
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Create a <code className="rounded bg-muted px-1">.env.local</code>{" "}
              file in the project root with the following variables:
            </p>
            <div className="space-y-3">
              {envVars.map((v) => (
                <div
                  key={v.name}
                  className="flex items-start justify-between rounded-lg border p-3"
                >
                  <div>
                    <code className="text-sm font-medium">{v.name}</code>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {v.description}
                    </p>
                  </div>
                  <Badge variant="outline">Required</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sheet className="h-5 w-5" />
              Google Sheet Structure
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Create a Google Spreadsheet with two sheets named exactly as shown
              below. Share the spreadsheet with your service account email
              (Editor access).
            </p>
            {sheetStructure.map((sheet) => (
              <div key={sheet.name} className="rounded-lg border p-4">
                <h4 className="font-medium">{sheet.name}</h4>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {sheet.columns.map((col) => (
                    <Badge key={col} variant="secondary">
                      {col}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Setup Steps</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-3 text-sm">
              {[
                "Go to Google Cloud Console and create a project",
                "Enable the Google Sheets API",
                "Create a Service Account and download the JSON key",
                "Create a Google Spreadsheet with 'Projects' and 'Time Entries' sheets",
                "Share the spreadsheet with the service account email",
                "Copy credentials to .env.local and restart the dev server",
              ].map((step, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ExternalLink className="h-5 w-5" />
              Useful Links
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {[
              {
                label: "Google Cloud Console",
                url: "https://console.cloud.google.com/",
              },
              {
                label: "Google Sheets API Documentation",
                url: "https://developers.google.com/sheets/api",
              },
            ].map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-primary hover:underline"
              >
                <ExternalLink className="h-3 w-3" />
                {link.label}
              </a>
            ))}
          </CardContent>
        </Card>

        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>
            Google Sheets is the only database. No SQL or NoSQL databases are
            used. All data is stored and retrieved directly via the Google
            Sheets API.
          </span>
        </div>
      </div>
    </div>
  );
}
