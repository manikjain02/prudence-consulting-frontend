"use client";

import Modal, { getApiErrorMessage } from "@/components/Modal";
import { jsonApiService } from "@/services/jsonApiService";
import { Project } from "@/types/project";
import projectValidationSchema, { TProject } from "@/validationSchema/project";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import React from "react";
import { Controller, useForm } from "react-hook-form";
import z4 from "zod/v4";

type TProjectInput = z4.input<typeof projectValidationSchema>;

const PROJECT_STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
] as const;

interface EditProjectModalProps {
  project: Project;
  onClose: () => void;
}

/** Modal form for editing a project via `PATCH /projects/:id`. */
export default function EditProjectModal({
  project,
  onClose,
}: EditProjectModalProps) {
  const queryClient = useQueryClient();

  const { control, handleSubmit } = useForm<TProjectInput, unknown, TProject>({
    defaultValues: {
      name: project.name ?? "",
      description: project.description ?? "",
      status: project.status ?? "active",
    },
    resolver: zodResolver(projectValidationSchema),
  });

  const { mutate, isPending, isError, error } = useMutation({
    mutationFn: async (data: TProject) => {
      return await jsonApiService.updateResource({
        resource: "/projects",
        id: project._id,
        data,
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["fetch/projects"] }),
        queryClient.invalidateQueries({
          queryKey: ["fetch/project", project._id],
        }),
        queryClient.invalidateQueries({ queryKey: ["fetch/dashboard"] }),
      ]);
      onClose();
    },
  });

  const onSubmit = handleSubmit((data) => mutate(data));

  return (
    <Modal
      title="Edit Project"
      subtitle={`Updating ${project.name}`}
      onClose={onClose}
      disableClose={isPending}
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Controller
          name="name"
          control={control}
          render={({ field, fieldState }) => (
            <div className="flex flex-col gap-1">
              <label
                htmlFor="edit-project-name"
                className="text-sm font-medium text-gray-700"
              >
                Name
              </label>
              <input
                id="edit-project-name"
                value={field.value}
                onChange={field.onChange}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none"
                placeholder="Project name"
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
                htmlFor="edit-project-description"
                className="text-sm font-medium text-gray-700"
              >
                Description
              </label>
              <textarea
                id="edit-project-description"
                rows={3}
                value={field.value}
                onChange={field.onChange}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none"
                placeholder="Project description"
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
          name="status"
          control={control}
          render={({ field, fieldState }) => (
            <div className="flex flex-col gap-1">
              <label
                htmlFor="edit-project-status"
                className="text-sm font-medium text-gray-700"
              >
                Status
              </label>
              <select
                id="edit-project-status"
                value={field.value}
                onChange={field.onChange}
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none"
              >
                {PROJECT_STATUS_OPTIONS.map((option) => (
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

        {isError && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            {getApiErrorMessage(error, "Failed to update project.")}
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
            {isPending ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
