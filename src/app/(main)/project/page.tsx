"use client";

import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";
import EditProjectModal from "@/components/EditProjectModal";
import { jsonApiService } from "@/services/jsonApiService";
import { Project } from "@/types/project";
import { PATHNAME } from "@/utils/constants";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";

interface ProjectsResponse {
  projects: Project[];
}

const STATUS_BADGE_MAP: Record<string, { label: string; className: string }> = {
  active: {
    label: "Active",
    className: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20",
  },
  completed: {
    label: "Completed",
    className: "bg-blue-50 text-blue-700 ring-1 ring-blue-600/20",
  },
};

function getStatusBadge(status: string) {
  const key = status.toLowerCase();
  if (STATUS_BADGE_MAP[key]) {
    return STATUS_BADGE_MAP[key];
  }
  return {
    label: status || "Unknown",
    className: "bg-gray-100 text-gray-700 ring-1 ring-gray-500/20",
  };
}

function formatDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return "-";
  }
  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function ProjectsSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
      aria-busy="true"
      aria-label="Loading projects"
    >
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-xl border border-gray-200 bg-white p-5"
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="h-5 w-36 rounded bg-gray-200" />
            <div className="h-5 w-16 rounded-full bg-gray-200" />
          </div>
          <div className="mb-4 space-y-2">
            <div className="h-4 w-full rounded bg-gray-100" />
            <div className="h-4 w-2/3 rounded bg-gray-100" />
          </div>
          <div className="h-3 w-40 rounded bg-gray-100" />
        </div>
      ))}
    </div>
  );
}

const ProjectsPage = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);

  const { data, isPending, isError, error, refetch, isFetching } = useQuery<
    ProjectsResponse | Project[]
  >({
    queryKey: ["fetch/projects"],
    queryFn: async () => {
      return await jsonApiService.fetchResource({
        resource: "/projects",
      });
    },
  });

  const {
    mutate: deleteProject,
    isPending: isDeletingProject,
    error: deleteProjectError,
    reset: resetDeleteProject,
  } = useMutation({
    mutationFn: async (projectId: string) => {
      return await jsonApiService.deleteResource({
        resource: "/projects",
        id: projectId,
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["fetch/projects"] }),
        queryClient.invalidateQueries({ queryKey: ["fetch/dashboard"] }),
      ]);
      setDeletingProject(null);
    },
  });

  const projects = Array.isArray(data)
    ? data
    : Array.isArray(data?.projects)
      ? data.projects
      : [];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 py-3 text-gray-900">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(PATHNAME.dashboard.index)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-xs transition-colors hover:bg-gray-50"
          >
            Back
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Projects
            </h1>
            <p className="mt-0.5 text-sm text-gray-500">
              {isPending
                ? "Loading your projects..."
                : `${projects.length} total ${projects.length === 1 ? "project" : "projects"}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 shadow-xs transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={() => router.push(PATHNAME.project.add)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700"
          >
            Add Project
          </button>
        </div>
      </header>

      {isPending ? (
        <ProjectsSkeleton />
      ) : isError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-5 text-red-800"
        >
          <div>
            <h2 className="text-sm font-semibold">Unable to load projects</h2>
            <p className="mt-0.5 text-sm text-red-700">
              {error instanceof Error ? error.message : "Something went wrong."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="cursor-pointer rounded-lg border border-red-300 bg-white px-3.5 py-1.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-100"
          >
            Try Again
          </button>
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 px-6 py-12 text-center">
          <h2 className="text-base font-semibold text-gray-900">
            No projects found
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Get started by creating your first project.
          </p>
          <button
            type="button"
            onClick={() => router.push(PATHNAME.project.add)}
            className="mt-4 cursor-pointer rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            Add Project
          </button>
        </div>
      ) : (
        <section
          aria-label="Projects list"
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {projects.map((project) => {
            const badge = getStatusBadge(project.status);
            return (
              <article
                key={project._id}
                className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-xs transition-all hover:border-emerald-300 hover:shadow-sm"
              >
                <Link
                  href={`${PATHNAME.project.index}/${project._id}`}
                  className="group block flex-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-base font-semibold text-gray-900 transition-colors group-hover:text-emerald-700">
                        {project.name}
                      </h2>
                      <span
                        className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-gray-600">
                      {project.description}
                    </p>
                  </div>

                  <dl className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 text-xs text-gray-500">
                    <div className="flex items-center gap-1">
                      <dt className="font-medium text-gray-600">Created:</dt>
                      <dd>{formatDate(project.createdAt)}</dd>
                    </div>
                    <div className="flex items-center gap-1">
                      <dt className="font-medium text-gray-600">Updated:</dt>
                      <dd>{formatDate(project.updatedAt)}</dd>
                    </div>
                  </dl>
                </Link>

                <div className="mt-3 flex items-center justify-end gap-2 border-t border-gray-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setEditingProject(project)}
                    className="cursor-pointer rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetDeleteProject();
                      setDeletingProject(project);
                    }}
                    className="cursor-pointer rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 transition-colors hover:bg-red-100"
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {editingProject && (
        <EditProjectModal
          key={editingProject._id}
          project={editingProject}
          onClose={() => setEditingProject(null)}
        />
      )}

      {deletingProject && (
        <ConfirmDeleteModal
          title="Delete Project"
          itemName={deletingProject.name}
          isPending={isDeletingProject}
          error={deleteProjectError}
          onConfirm={() => deleteProject(deletingProject._id)}
          onClose={() => setDeletingProject(null)}
        />
      )}
    </div>
  );
};

export default ProjectsPage;
