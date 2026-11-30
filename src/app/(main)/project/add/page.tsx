"use client";

import { jsonApiService } from "@/services/jsonApiService";
import { PATHNAME } from "@/utils/constants";
import projectValidationSchema, { TProject } from "@/validationSchema/project";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import React from "react";
import { Controller, FormProvider, useForm } from "react-hook-form";
import z4 from "zod/v4";

type TProjectInput = z4.input<typeof projectValidationSchema>;

const PROJECT_STATUS_OPTIONS = [
  { value: "", label: "Select status" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
] as const;

interface FormFieldProps {
  id: string;
  label: string;
  errorMessage?: string;
  alignTop?: boolean;
  children: React.ReactNode;
}

function FormField({
  id,
  label,
  errorMessage,
  alignTop = false,
  children,
}: FormFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <div
        className={`flex flex-row gap-2 ${alignTop ? "items-start" : "items-center"}`}
      >
        <label
          htmlFor={id}
          className={`w-24 text-black ${alignTop ? "pt-1" : ""}`}
        >
          {label}
        </label>
        {children}
      </div>
      {errorMessage && <p className="text-xs text-red-600">{errorMessage}</p>}
    </div>
  );
}

const ProjectCreatePage = () => {
  const router = useRouter();
  const queryClient = useQueryClient();

  const projectFormMethod = useForm<TProjectInput, unknown, TProject>({
    defaultValues: {
      name: "",
      description: "",
      status: "", // active | completed
    },
    resolver: zodResolver(projectValidationSchema),
  });

  const { control, handleSubmit } = projectFormMethod;

  const { mutate, isPending, isError, error } = useMutation({
    mutationFn: async (data: TProject) => {
      return await jsonApiService.createResource({
        resource: "/projects",
        data,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["fetch/dashboard"] });
      router.replace(PATHNAME.dashboard.index);
    },
  });

  const handleCreateProject = handleSubmit((data) => mutate(data));

  return (
    <div className="p-2 text-black">
      <div className="mb-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.push(PATHNAME.dashboard.index)}
          className="cursor-pointer border border-gray-300 px-2 py-1 text-sm text-black"
        >
          Back
        </button>
        <h1 className="text-lg font-semibold text-black">Create Project</h1>
      </div>

      <form
        onSubmit={handleCreateProject}
        className="flex max-w-md flex-col gap-4"
      >
        <FormProvider {...projectFormMethod}>
          <Controller
            name="name"
            control={control}
            render={({ field: { value, onChange }, fieldState }) => (
              <FormField
                id="project-name"
                label="Name"
                errorMessage={fieldState.error?.message}
              >
                <input
                  id="project-name"
                  value={value}
                  onChange={onChange}
                  placeholder="Enter project name"
                  className="flex-1 border px-2 py-1 text-black"
                />
              </FormField>
            )}
          />

          <Controller
            name="description"
            control={control}
            render={({ field: { value, onChange }, fieldState }) => (
              <FormField
                id="project-description"
                label="Description"
                alignTop
                errorMessage={fieldState.error?.message}
              >
                <textarea
                  id="project-description"
                  value={value}
                  onChange={onChange}
                  rows={3}
                  placeholder="Enter project description"
                  className="flex-1 border px-2 py-1 text-black"
                />
              </FormField>
            )}
          />

          <Controller
            name="status"
            control={control}
            render={({ field: { value, onChange }, fieldState }) => (
              <FormField
                id="project-status"
                label="Status"
                errorMessage={fieldState.error?.message}
              >
                <select
                  id="project-status"
                  value={value}
                  onChange={onChange}
                  className="flex-1 border bg-white px-2 py-1 text-black"
                >
                  {PROJECT_STATUS_OPTIONS.map((option) => (
                    <option
                      key={option.value || "placeholder"}
                      value={option.value}
                      disabled={option.value === ""}
                    >
                      {option.label}
                    </option>
                  ))}
                </select>
              </FormField>
            )}
          />
        </FormProvider>

        {isError && (
          <p className="text-xs text-red-600">
            {error instanceof Error
              ? error.message
              : "Failed to create project"}
          </p>
        )}

        <div>
          <button
            type="submit"
            disabled={isPending}
            className="cursor-pointer border bg-green-600 px-3 py-1 text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "Creating..." : "Create Project"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ProjectCreatePage;
