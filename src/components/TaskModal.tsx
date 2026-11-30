"use client";

import Modal, { getApiErrorMessage } from "@/components/Modal";
import { jsonApiService } from "@/services/jsonApiService";
import { ProjectTask } from "@/types/project";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import React from "react";
import { Controller, useForm } from "react-hook-form";
import z4 from "zod/v4";

const taskUpdateSchema = z4.object({
  title: z4.string().trim().nonempty("Title is required"),
  description: z4.string().trim(),
  status: z4
    .string()
    .refine(
      (val) => val === "todo" || val === "in_progress" || val === "completed",
      { error: "Status must be To Do, In Progress, or Completed" },
    ),
  priority: z4
    .string()
    .refine((val) => val === "low" || val === "medium" || val === "high", {
      error: "Priority must be Low, Medium, or High",
    }),
  due_date: z4
    .string()
    .trim()
    .refine((val) => val === "" || /^\d{4}-\d{2}-\d{2}$/.test(val), {
      error: "Due date must be YYYY-MM-DD",
    }),
});

type TTaskInput = z4.input<typeof taskUpdateSchema>;
type TTaskOutput = z4.infer<typeof taskUpdateSchema>;

export const TASK_STATUS_OPTIONS = [
  { value: "todo", label: "To Do" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
] as const;

export const TASK_PRIORITY_OPTIONS = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
] as const;

interface TaskModalProps {
  task?: ProjectTask | null;
  projectId: string;
  onClose: () => void;
}

/** Modal form for creating (`POST /tasks`) or editing (`PATCH /tasks/:id`) a project task. */
export default function TaskModal({
  task,
  projectId,
  onClose,
}: TaskModalProps) {
  const queryClient = useQueryClient();
  const isEditMode = Boolean(task);

  const { control, handleSubmit } = useForm<TTaskInput, unknown, TTaskOutput>({
    defaultValues: {
      title: task?.title ?? task?.name ?? "",
      description: task?.description ?? "",
      status: task?.status ?? "todo",
      priority: task?.priority ?? "medium",
      due_date: task?.due_date ? task.due_date.slice(0, 10) : "",
    },
    resolver: zodResolver(taskUpdateSchema),
  });

  const { mutate, isPending, isError, error } = useMutation({
    mutationFn: async (data: TTaskOutput) => {
      const payload = {
        title: data.title,
        description: data.description,
        status: data.status,
        priority: data.priority,
        ...(data.due_date ? { due_date: data.due_date } : {}),
      };
      if (task) {
        return await jsonApiService.updateResource({
          resource: "/tasks",
          id: task._id,
          data: payload,
        });
      }
      return await jsonApiService.createResource({
        resource: "/tasks",
        data: { ...payload, project_id: projectId },
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["fetch/tasks", projectId],
        }),
        queryClient.invalidateQueries({ queryKey: ["fetch/dashboard"] }),
      ]);
      onClose();
    },
  });

  const onSubmit = handleSubmit((data) => mutate(data));

  return (
    <Modal
      title={isEditMode ? "Edit Task" : "Add Task"}
      subtitle={
        isEditMode
          ? `Updating ${task?.title ?? task?.name ?? "task"}`
          : "Create a new task for this project"
      }
      onClose={onClose}
      disableClose={isPending}
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Controller
          name="title"
          control={control}
          render={({ field, fieldState }) => (
            <div className="flex flex-col gap-1">
              <label
                htmlFor="edit-task-title"
                className="text-sm font-medium text-gray-700"
              >
                Title
              </label>
              <input
                id="edit-task-title"
                value={field.value}
                onChange={field.onChange}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none"
                placeholder="Task title"
              />
              {fieldState.error?.message && (
                <p className="text-xs text-red-600">
                  {fieldState.error.message}
                </p>
              )}
            </div>
          )}
        />

        <Controller
          name="description"
          control={control}
          render={({ field, fieldState }) => (
            <div className="flex flex-col gap-1">
              <label
                htmlFor="edit-task-description"
                className="text-sm font-medium text-gray-700"
              >
                Description
              </label>
              <textarea
                id="edit-task-description"
                rows={3}
                value={field.value}
                onChange={field.onChange}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none"
                placeholder="Task description"
              />
              {fieldState.error?.message && (
                <p className="text-xs text-red-600">
                  {fieldState.error.message}
                </p>
              )}
            </div>
          )}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Controller
            name="status"
            control={control}
            render={({ field, fieldState }) => (
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="edit-task-status"
                  className="text-sm font-medium text-gray-700"
                >
                  Status
                </label>
                <select
                  id="edit-task-status"
                  value={field.value}
                  onChange={field.onChange}
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none"
                >
                  {TASK_STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {fieldState.error?.message && (
                  <p className="text-xs text-red-600">
                    {fieldState.error.message}
                  </p>
                )}
              </div>
            )}
          />

          <Controller
            name="priority"
            control={control}
            render={({ field, fieldState }) => (
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="edit-task-priority"
                  className="text-sm font-medium text-gray-700"
                >
                  Priority
                </label>
                <select
                  id="edit-task-priority"
                  value={field.value}
                  onChange={field.onChange}
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none"
                >
                  {TASK_PRIORITY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {fieldState.error?.message && (
                  <p className="text-xs text-red-600">
                    {fieldState.error.message}
                  </p>
                )}
              </div>
            )}
          />
        </div>

        <Controller
          name="due_date"
          control={control}
          render={({ field, fieldState }) => (
            <div className="flex flex-col gap-1">
              <label
                htmlFor="edit-task-due-date"
                className="text-sm font-medium text-gray-700"
              >
                Due Date
              </label>
              <input
                id="edit-task-due-date"
                type="date"
                value={field.value}
                onChange={field.onChange}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none"
              />
              {fieldState.error?.message && (
                <p className="text-xs text-red-600">
                  {fieldState.error.message}
                </p>
              )}
            </div>
          )}
        />

        {isError && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            {getApiErrorMessage(
              error,
              isEditMode
                ? "Failed to update task."
                : "Failed to create task.",
            )}
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="cursor-pointer rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending
              ? isEditMode
                ? "Saving..."
                : "Adding..."
              : isEditMode
                ? "Save Changes"
                : "Add Task"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
