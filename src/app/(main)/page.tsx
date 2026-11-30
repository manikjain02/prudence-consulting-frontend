"use client";
import { jsonApiService } from "@/services/jsonApiService";
import { PATHNAME } from "@/utils/constants";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import React from "react";

interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  totalTasks: number;
  pendingTasks: number;
  completedTasks: number;
}

interface StatCardItem {
  label: string;
  value: number;
  subtitle: string;
  accentClass: string;
  icon: React.ReactNode;
}

/** Computes a clamped 0-100 percentage and guards against zero totals. */
function calculatePercentage(part: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return Math.min(100, Math.max(0, Math.round((part / total) * 100)));
}

function DashboardSkeleton() {
  return (
    <div
      className="flex flex-col gap-6"
      aria-busy="true"
      aria-label="Loading dashboard"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="animate-pulse rounded-xl border border-gray-200 bg-white p-5"
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="h-4 w-24 rounded bg-gray-200" />
              <div className="h-9 w-9 rounded-lg bg-gray-200" />
            </div>
            <div className="mb-2 h-8 w-16 rounded bg-gray-200" />
            <div className="h-3 w-28 rounded bg-gray-100" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <div
            key={index}
            className="animate-pulse rounded-xl border border-gray-200 bg-white p-5"
          >
            <div className="mb-4 h-5 w-36 rounded bg-gray-200" />
            <div className="mb-3 h-2.5 w-full rounded-full bg-gray-200" />
            <div className="h-4 w-48 rounded bg-gray-100" />
          </div>
        ))}
      </div>
    </div>
  );
}

interface BreakdownCardProps {
  title: string;
  description: string;
  percentage: number;
  barColorClass: string;
  primaryLabel: string;
  primaryValue: number;
  secondaryLabel: string;
  secondaryValue: number;
}

function BreakdownCard({
  title,
  description,
  percentage,
  barColorClass,
  primaryLabel,
  primaryValue,
  secondaryLabel,
  secondaryValue,
}: BreakdownCardProps) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-gray-900">{title}</h2>
          <p className="text-sm text-gray-500">{description}</p>
        </div>
        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-700 tabular-nums">
          {percentage}%
        </span>
      </div>

      <div className="mb-4 h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColorClass}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-600">
          {primaryLabel}:{" "}
          <strong className="font-semibold text-gray-900 tabular-nums">
            {primaryValue}
          </strong>
        </span>
        <span className="text-gray-600">
          {secondaryLabel}:{" "}
          <strong className="font-semibold text-gray-900 tabular-nums">
            {secondaryValue}
          </strong>
        </span>
      </div>
    </section>
  );
}

const DashboardPage = () => {
  const router = useRouter();
  const { data, isPending, isError, error, refetch, isFetching } =
    useQuery<DashboardStats>({
      queryKey: ["fetch/dashboard"],
      queryFn: async () => {
        return await jsonApiService.fetchResource({
          resource: "/dashboard",
        });
      },
    });

  const totalProjects = data?.totalProjects ?? 0;
  const activeProjects = data?.activeProjects ?? 0;
  const inactiveProjects = Math.max(0, totalProjects - activeProjects);
  const totalTasks = data?.totalTasks ?? 0;
  const pendingTasks = data?.pendingTasks ?? 0;
  const completedTasks = data?.completedTasks ?? 0;

  const activeProjectRate = calculatePercentage(activeProjects, totalProjects);
  const taskCompletionRate = calculatePercentage(completedTasks, totalTasks);

  const statCards: StatCardItem[] = [
    {
      label: "Total Projects",
      value: totalProjects,
      subtitle: `${inactiveProjects} inactive`,
      accentClass: "bg-slate-100 text-slate-700",
      icon: (
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"
          />
        </svg>
      ),
    },
    {
      label: "Active Projects",
      value: activeProjects,
      subtitle: `${activeProjectRate}% of total projects`,
      accentClass: "bg-emerald-50 text-emerald-700",
      icon: (
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"
          />
        </svg>
      ),
    },
    {
      label: "Total Tasks",
      value: totalTasks,
      subtitle: "Across all projects",
      accentClass: "bg-blue-50 text-blue-700",
      icon: (
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 7h6m-6 4h4"
          />
        </svg>
      ),
    },
    {
      label: "Pending Tasks",
      value: pendingTasks,
      subtitle: `${calculatePercentage(pendingTasks, totalTasks)}% remaining`,
      accentClass: "bg-amber-50 text-amber-700",
      icon: (
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 2" />
        </svg>
      ),
    },
    {
      label: "Completed Tasks",
      value: completedTasks,
      subtitle: `${taskCompletionRate}% completion rate`,
      accentClass: "bg-teal-50 text-teal-700",
      icon: (
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m9 12 2 2 4-4"
          />
        </svg>
      ),
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 py-3 text-gray-900">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Overview of your projects and task progress
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 shadow-xs transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg
              className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6"
              />
            </svg>
            Refresh
          </button>

          <button
            type="button"
            onClick={() => router.push(PATHNAME.project.index)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 shadow-xs transition-colors hover:bg-gray-50"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"
              />
            </svg>
            Projects
          </button>

          <button
            type="button"
            onClick={() => router.push(PATHNAME.project.add)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 5v14M5 12h14"
              />
            </svg>
            Add Project
          </button>
        </div>
      </header>

      {isPending ? (
        <DashboardSkeleton />
      ) : isError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-5 text-red-800"
        >
          <div>
            <h2 className="text-sm font-semibold">Unable to load dashboard</h2>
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
      ) : (
        <>
          <section
            aria-label="Key metrics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
          >
            {statCards.map((card) => (
              <article
                key={card.label}
                className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-gray-500">
                    {card.label}
                  </span>
                  <span
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${card.accentClass}`}
                  >
                    {card.icon}
                  </span>
                </div>
                <div className="mt-4">
                  <p className="text-3xl font-bold tracking-tight text-gray-900 tabular-nums">
                    {card.value}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">{card.subtitle}</p>
                </div>
              </article>
            ))}
          </section>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <BreakdownCard
              title="Project Activity"
              description="Share of projects currently active"
              percentage={activeProjectRate}
              barColorClass="bg-emerald-600"
              primaryLabel="Active"
              primaryValue={activeProjects}
              secondaryLabel="Inactive"
              secondaryValue={inactiveProjects}
            />
            <BreakdownCard
              title="Task Completion"
              description="Progress across all tracked tasks"
              percentage={taskCompletionRate}
              barColorClass="bg-blue-600"
              primaryLabel="Completed"
              primaryValue={completedTasks}
              secondaryLabel="Pending"
              secondaryValue={pendingTasks}
            />
          </div>
        </>
      )}
    </div>
  );
};

export default DashboardPage;
