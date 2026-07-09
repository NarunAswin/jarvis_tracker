"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/header";
import { ProjectForm } from "@/components/projects/project-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { ProjectFormData } from "@/lib/schemas";
import type { Project, ProjectTask } from "@/lib/types";

export default function EditProjectPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch(`/api/projects/${id}`),
      fetch(`/api/projects/${id}/tasks`),
    ])
      .then(async ([projRes, tasksRes]) => {
        if (!projRes.ok) throw new Error("Project not found");
        const p = await projRes.json();
        const t = tasksRes.ok ? await tasksRes.json() : [];
        setProject(p);
        setTasks(t);
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (data: ProjectFormData) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to update project");
      }
      toast.success("Project updated successfully");
      router.push(`/projects/${id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update project");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <Header title="Edit Project" description="Update project details" />

      <div className="p-6">
        <Button variant="ghost" asChild className="mb-4">
          <Link href={`/projects/${id}`}>
            <ArrowLeft className="h-4 w-4" />
            Back to Project
          </Link>
        </Button>

        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Edit Project Details</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-10" />
                ))}
              </div>
            ) : project ? (
              <ProjectForm
                project={project}
                existingTasks={tasks}
                onSubmit={handleSubmit}
                isLoading={saving}
              />
            ) : (
              <p className="text-muted-foreground">Project not found</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
