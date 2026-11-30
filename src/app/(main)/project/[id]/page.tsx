"use client";

import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";
import EditProjectModal from "@/components/EditProjectModal";
import TaskModal, {
  TASK_PRIORITY_OPTIONS,
  TASK_STATUS_OPTIONS,
} from "@/components/TaskModal";
import { jsonApiService } from "@/services/jsonApiService";
import { Project, ProjectTask } from "@/types/project";
import { PATHNAME } from "@/utils/constants";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";

interface TasksResponse {
  tasks: ProjectTask[];
}

type ProjectDetailResponse = Project | { project: Project };

interface BadgeConfig {
  label: string;
  className: string;
}

const STATUS_BADGE_MAP: Record<string, BadgeConfig> = {
  active: {
    label: "Active",
    className: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20",
  },
  completed: {
    label: "Completed",
    className: "bg-blue-50 text-blue-700 ring-1 ring-blue-600/20",
  },
  done: {
    label: "Done",
    className: "bg-blue-50 text-blue-700 ring-1 ring-blue-600/20",
  },
  todo: {
    label: "To Do",
    className: "bg-slate-100 text-slate-700 ring-1 ring-slate-500/20",
  },
  in_progress: {
    label: "In Progress",
    className: "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20",
  },
  "in-progress": {
    label: "In Progress",
    className: "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20",
  },
  pending: {
    label: "Pending",
    className: "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20",
  },
};

const PRIORITY_BADGE_MAP: Record<string, BadgeConfig> = {
  low: {
    label: "Low Priority",
    className: "bg-slate-100 text-slate-700 ring-1 ring-slate-500/20",
  },
  medium: {
    label: "Medium Priority",
    className: "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20",
  },
  high: {
    label: "High Priority",
    className: "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20",
  },
};

function getBadge(
  value: string | undefined,
  badgeMap: Record<string, BadgeConfig>,
  fallbackLabel = "Unknown",
): BadgeConfig {
  const normalized = (value ?? "").trim().toLowerCase();
  if (badgeMap[normalized]) {
    return badgeMap[normalized];
  }
  return {
    label: value || fallbackLabel,
    className: "bg-gray-100 text-gray-700 ring-1 ring-gray-500/20",
  };
}

function formatDateTime(
  isoDate: string | undefined,
  includeTime = true,
): string {
  if (!isoDate) {
    return "-";
  }
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return "-";
  }
  if (!includeTime) {
    return parsed.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }
  return parsed.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Extracts normalized project detail from either `{ project }` or direct project response. */
function extractProjectDetail(
  data: ProjectDetailResponse | undefined,
): Project | null {
  if (!data) {
    return null;
  }
  if ("project" in data && data.project) {
    return data.project;
  }
  const project = data as Project;
  if (!project._id && !project.name) {
    return null;
  }
  return project;
}

/** Extracts normalized tasks array from `{ tasks }` or a direct array response. */
function extractTasks(
  data: TasksResponse | ProjectTask[] | undefined,
): ProjectTask[] {
  if (!data) {
    return [];
  }
  if (Array.isArray(data)) {
    return data;
  }
  return Array.isArray(data.tasks) ? data.tasks : [];
}

function ProjectDetailSkeleton() {
  return (
    <div
      className="flex flex-col gap-6"
      aria-busy="true"
      aria-label="Loading project details"
    >
      <div className="animate-pulse rounded-xl border border-gray-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="h-7 w-52 rounded bg-gray-200" />
          <div className="h-6 w-20 rounded-full bg-gray-200" />
        </div>
        <div className="mb-6 space-y-2">
          <div className="h-4 w-full rounded bg-gray-100" />
          <div className="h-4 w-3/4 rounded bg-gray-100" />
        </div>
        <div className="grid grid-cols-1 gap-4 border-t border-gray-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-1.5">
              <div className="h-3 w-20 rounded bg-gray-100" />
              <div className="h-4 w-32 rounded bg-gray-200" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const ProjectDetailPage = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useParams<{ id?: string | string[] }>();
  const projectId =
    typeof params?.id === "string"
      ? params.id
      : Array.isArray(params?.id)
        ? (params.id[0] ?? "")
        : "";

  const [isEditingProject, setIsEditingProject] = useState(false);
  const [isDeletingProject, setIsDeletingProject] = useState(false);
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [editingTask, setEditingTask] = useState<ProjectTask | null>(null);
  const [deletingTask, setDeletingTask] = useState<ProjectTask | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const hasActiveFilters = Boolean(
    searchInput.trim() || statusFilter || priorityFilter,
  );

  const handleClearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("");
    setPriorityFilter("");
  };

  const { data, isPending, isError, error, refetch, isFetching } =
    useQuery<ProjectDetailResponse>({
      queryKey: ["fetch/project", projectId],
      queryFn: async () => {
        return await jsonApiService.fetchResource({
          resource: "/projects",
          id: projectId,
        });
      },
      enabled: Boolean(projectId),
    });

  const {
    data: tasksData,
    isPending: isTasksPending,
    isError: isTasksError,
    error: tasksError,
    refetch: refetchTasks,
    isFetching: isTasksFetching,
  } = useQuery<TasksResponse | ProjectTask[]>({
    queryKey: [
      "fetch/tasks",
      projectId,
      debouncedSearch,
      statusFilter,
      priorityFilter,
    ],
    queryFn: async ({ signal }) => {
      return await jsonApiService.fetchResource({
        resource: "/tasks",
        params: {
          project_id: projectId,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(priorityFilter ? { priority: priorityFilter } : {}),
        },
        signal,
      });
    },
    enabled: Boolean(projectId),
    placeholderData: keepPreviousData,
  });

  const {
    mutate: deleteProject,
    isPending: isDeleteProjectPending,
    error: deleteProjectError,
    reset: resetDeleteProject,
  } = useMutation({
    mutationFn: async () => {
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
      queryClient.removeQueries({ queryKey: ["fetch/project", projectId] });
      setIsDeletingProject(false);
      router.replace(PATHNAME.project.index);
    },
  });

  const {
    mutate: deleteTask,
    isPending: isDeleteTaskPending,
    error: deleteTaskError,
    reset: resetDeleteTask,
  } = useMutation({
    mutationFn: async (taskId: string) => {
      return await jsonApiService.deleteResource({
        resource: "/tasks",
        id: taskId,
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["fetch/tasks", projectId] }),
        queryClient.invalidateQueries({ queryKey: ["fetch/dashboard"] }),
      ]);
      setDeletingTask(null);
    },
  });

  const project = extractProjectDetail(data);
  const tasks = extractTasks(tasksData);
  const badge = getBadge(project?.status, STATUS_BADGE_MAP);

  const handleRefreshAll = () => {
    void Promise.all([refetch(), refetchTasks()]);
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-3 text-gray-900">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(PATHNAME.project.index)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-xs transition-colors hover:bg-gray-50"
          >
            Back
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              {project?.name || "Project Details"}
            </h1>
            <p className="mt-0.5 text-sm text-gray-500">
              Project overview and metadata
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={isFetching || isTasksFetching || !projectId}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 shadow-xs transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Refresh
          </button>

          {project && (
            <>
              <button
                type="button"
                onClick={() => setIsEditingProject(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 shadow-xs transition-colors hover:bg-gray-50"
              >
                Edit Project
              </button>
              <button
                type="button"
                onClick={() => {
                  resetDeleteProject();
                  setIsDeletingProject(true);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-sm font-medium text-red-700 shadow-xs transition-colors hover:bg-red-100"
              >
                Delete Project
              </button>
            </>
          )}
        </div>
      </header>

      {isPending ? (
        <ProjectDetailSkeleton />
      ) : isError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-5 text-red-800"
        >
          <div>
            <h2 className="text-sm font-semibold">
              Unable to load project details
            </h2>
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
      ) : !project ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-6 py-12 text-center">
          <h2 className="text-base font-semibold text-gray-900">
            Project not found
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            The requested project could not be found.
          </p>
          <button
            type="button"
            onClick={() => router.push(PATHNAME.project.index)}
            className="mt-4 cursor-pointer rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            Back to Projects
          </button>
        </div>
      ) : (
        <>
          <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  {project.name}
                </h2>
                <p className="mt-1 text-xs font-mono text-gray-500">
                  ID: {project._id}
                </p>
              </div>
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${badge.className}`}
              >
                {badge.label}
              </span>
            </div>

            <div className="mt-5">
              <h3 className="text-xs font-semibold tracking-wider text-gray-500 uppercase">
                Description
              </h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                {project.description || "No description provided."}
              </p>
            </div>

            <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-gray-100 pt-5 sm:grid-cols-3">
              <div>
                <dt className="text-xs font-medium text-gray-500">Status</dt>
                <dd className="mt-1 text-sm font-semibold text-gray-900 capitalize">
                  {project.status || "-"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500">
                  Created At
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {formatDateTime(project.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500">
                  Last Updated
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {formatDateTime(project.updatedAt)}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
              <div>
                <h3 className="text-base font-semibold text-gray-900">
                  Tasks {!isTasksPending && !isTasksError ? `(${tasks.length})` : ""}
                </h3>
                <p className="mt-0.5 text-xs text-gray-500">
                  Tasks linked to this project
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddingTask(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700"
              >
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 5v14M5 12h14"
                  />
                </svg>
                Add Task
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 border-b border-gray-100 pb-4">
              <div className="relative min-w-[200px] flex-1">
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search tasks by title..."
                  aria-label="Search tasks by title"
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Filter tasks by status"
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none"
              >
                <option value="">All Statuses</option>
                {TASK_STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <select
                value={priorityFilter}
                onChange={(event) => setPriorityFilter(event.target.value)}
                aria-label="Filter tasks by priority"
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none"
              >
                <option value="">All Priorities</option>
                {TASK_PRIORITY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
                >
                  Clear
                </button>
              )}

              {isTasksFetching && !isTasksPending && (
                <span className="text-xs text-gray-400">Updating...</span>
              )}
            </div>

            {isTasksPending ? (
              <div className="mt-4 space-y-3" aria-busy="true" aria-label="Loading tasks">
                {Array.from({ length: 2 }).map((_, index) => (
                  <div
                    key={index}
                    className="animate-pulse rounded-lg border border-gray-100 p-4"
                  >
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div className="h-4 w-40 rounded bg-gray-200" />
                      <div className="h-5 w-16 rounded-full bg-gray-200" />
                    </div>
                    <div className="h-3 w-2/3 rounded bg-gray-100" />
                  </div>
                ))}
              </div>
            ) : isTasksError ? (
              <div
                role="alert"
                className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800"
              >
                <p className="text-sm">
                  {tasksError instanceof Error
                    ? tasksError.message
                    : "Unable to load tasks."}
                </p>
                <button
                  type="button"
                  onClick={() => refetchTasks()}
                  className="cursor-pointer rounded-md border border-red-300 bg-white px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                >
                  Retry
                </button>
              </div>
            ) : tasks.length === 0 ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-gray-200 bg-gray-50 p-4">
                <p className="text-sm text-gray-500">
                  {hasActiveFilters
                    ? "No tasks match your search or filters."
                    : "No tasks added to this project yet."}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="cursor-pointer rounded-md border border-gray-300 bg-white px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            ) : (
              <ul
                className={`mt-4 divide-y divide-gray-100 transition-opacity ${
                  isTasksFetching ? "opacity-70" : "opacity-100"
                }`}
              >
                {tasks.map((task) => {
                  const taskBadge = getBadge(task.status, STATUS_BADGE_MAP);
                  const priorityBadge = getBadge(
                    task.priority,
                    PRIORITY_BADGE_MAP,
                  );

                  return (
                    <li
                      key={task._id}
                      className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-gray-900">
                            {task.title || task.name || "Untitled task"}
                          </p>
                          {task.description && (
                            <p className="mt-1 text-sm text-gray-600">
                              {task.description}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {task.priority && (
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${priorityBadge.className}`}
                            >
                              {priorityBadge.label}
                            </span>
                          )}
                          {task.status && (
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${taskBadge.className}`}
                            >
                              {taskBadge.label}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500">
                          {task.due_date && (
                            <span>
                              Due: {formatDateTime(task.due_date, false)}
                            </span>
                          )}
                          {task.updatedAt && (
                            <span>
                              Updated: {formatDateTime(task.updatedAt)}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingTask(task)}
                            className="cursor-pointer rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              resetDeleteTask();
                              setDeletingTask(task);
                            }}
                            className="cursor-pointer rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 transition-colors hover:bg-red-100"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}

      {isEditingProject && project && (
        <EditProjectModal
          key={project._id}
          project={project}
          onClose={() => setIsEditingProject(false)}
        />
      )}

      {isDeletingProject && project && (
        <ConfirmDeleteModal
          title="Delete Project"
          itemName={project.name}
          isPending={isDeleteProjectPending}
          error={deleteProjectError}
          onConfirm={() => deleteProject()}
          onClose={() => setIsDeletingProject(false)}
        />
      )}

      {isAddingTask && (
        <TaskModal
          key="create-task"
          projectId={projectId}
          onClose={() => setIsAddingTask(false)}
        />
      )}

      {editingTask && (
        <TaskModal
          key={editingTask._id}
          task={editingTask}
          projectId={projectId}
          onClose={() => setEditingTask(null)}
        />
      )}

      {deletingTask && (
        <ConfirmDeleteModal
          title="Delete Task"
          itemName={deletingTask.title || deletingTask.name || "this task"}
          isPending={isDeleteTaskPending}
          error={deleteTaskError}
          onConfirm={() => deleteTask(deletingTask._id)}
          onClose={() => setDeletingTask(null)}
        />
      )}
    </div>
  );
};

export default ProjectDetailPage;
