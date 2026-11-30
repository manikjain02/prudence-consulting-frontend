"use client";

import Modal, { getApiErrorMessage } from "@/components/Modal";
import React from "react";

interface ConfirmDeleteModalProps {
  title: string;
  itemName: string;
  description?: string;
  isPending: boolean;
  error?: unknown;
  onConfirm: () => void;
  onClose: () => void;
}

/** Confirmation dialog for destructive project and task deletions. */
export default function ConfirmDeleteModal({
  title,
  itemName,
  description,
  isPending,
  error,
  onConfirm,
  onClose,
}: ConfirmDeleteModalProps) {
  return (
    <Modal title={title} onClose={onClose} disableClose={isPending}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-gray-600">
          {description ?? (
            <>
              Are you sure you want to delete{" "}
              <strong className="font-semibold text-gray-900">
                {itemName}
              </strong>
              ? This action cannot be undone.
            </>
          )}
        </p>

        {Boolean(error) && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            {getApiErrorMessage(error, "Delete request failed.")}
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
            type="button"
            onClick={onConfirm}
            disabled={isPending}
            className="cursor-pointer rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
