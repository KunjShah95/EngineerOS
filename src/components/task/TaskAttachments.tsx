"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, FileText, Loader2, Lock, Paperclip, Trash2, Upload, Video } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  getTaskFileUrl,
  useDeleteTaskFile,
  useTaskAttachments,
  useUploadTaskFile,
} from "@/hooks/useTaskAttachments";
import { formatBytes } from "@/lib/utils";
import type { TaskAttachment } from "@/types/database";

/**
 * Reference files on a task. RLS shows them only to workspace owners, the
 * assignee, the creator and the uploader, so other members see an empty list
 * (and the note says why).
 */
export function TaskAttachments({ taskId, workspaceId }: { taskId: string; workspaceId: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { data: files, isLoading, isError } = useTaskAttachments(taskId);
  const upload = useUploadTaskFile(taskId, workspaceId);
  const remove = useDeleteTaskFile(taskId);

  const handleFiles = async (list: FileList | null) => {
    if (!list) return;
    let ok = 0;
    for (const file of Array.from(list)) {
      try {
        await upload.mutateAsync(file);
        ok += 1;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : `Failed to upload ${file.name}`);
      }
    }
    if (ok > 0) toast.success(ok === 1 ? "File attached" : `${ok} files attached`);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="flex flex-wrap items-center gap-x-2 text-sm font-medium">
          <span className="inline-flex items-center gap-1.5">
            <Paperclip className="size-4" strokeWidth={1.5} />
            Reference files
            {files && files.length > 0 ? (
              <span className="text-xs text-faint">({files.length})</span>
            ) : null}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-normal text-faint">
            <Lock className="size-3" strokeWidth={1.5} aria-hidden />
            admins & assignee only
          </span>
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,video/*,application/pdf"
          className="hidden"
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={upload.isPending}
        >
          {upload.isPending ? (
            <Loader2 className="size-3.5 animate-spin" strokeWidth={1.5} />
          ) : (
            <Upload className="size-3.5" strokeWidth={1.5} />
          )}
          Attach
        </Button>
      </div>

      {isLoading ? (
        <p className="text-xs text-faint">Loading…</p>
      ) : isError ? (
        <p className="text-xs text-faint">Reference files aren&apos;t available on this workspace yet.</p>
      ) : !files || files.length === 0 ? (
        <p className="text-xs text-faint">
          Screenshots, screen recordings, mockups. Only admins, the assignee and the creator can see them.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-2">
          {files.map((f) => (
            <FileTile
              key={f.id}
              file={f}
              onDelete={() =>
                void remove
                  .mutateAsync({ id: f.id, storagePath: f.storage_path })
                  .catch(() => toast.error("Only admins and the uploader can delete this file"))
              }
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function FileTile({ file, onDelete }: { file: TaskAttachment; onDelete: () => void }) {
  const isImage = file.mime_type?.startsWith("image/") ?? false;
  const isVideo = file.mime_type?.startsWith("video/") ?? false;
  const [thumb, setThumb] = useState<string | null>(null);

  useEffect(() => {
    if (!isImage) return;
    let live = true;
    void getTaskFileUrl(file.storage_path).then((url) => {
      if (live) setThumb(url);
    });
    return () => {
      live = false;
    };
  }, [file.storage_path, isImage]);

  const open = () =>
    void getTaskFileUrl(file.storage_path).then((url) => {
      if (url) window.open(url, "_blank", "noopener");
      else toast.error("Couldn't open file");
    });

  const Icon = isVideo ? Video : FileText;

  return (
    <li className="group relative overflow-hidden rounded-lg bg-elevated shadow-card">
      <button
        type="button"
        onClick={open}
        className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        aria-label={`Open ${file.name}`}
      >
        <span className="grid aspect-video place-items-center overflow-hidden bg-surface-hover text-secondary">
          {thumb ? (
            // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
            <img src={thumb} alt="" className="size-full object-cover" />
          ) : (
            <Icon className="size-5" strokeWidth={1.5} />
          )}
        </span>
        <span className="flex items-center gap-1 px-2 py-1.5">
          <span className="min-w-0 flex-1 truncate text-xs font-medium" title={file.name}>
            {file.name}
          </span>
          <ExternalLink className="size-3 shrink-0 text-faint" strokeWidth={1.5} />
        </span>
        <span className="block px-2 pb-1.5 text-[10px] text-faint">
          {file.size_bytes != null ? formatBytes(file.size_bytes) : ""}
        </span>
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete ${file.name}`}
        className="absolute top-1.5 right-1.5 rounded-md bg-popover/90 p-1 text-faint opacity-0 shadow-card transition-opacity hover:text-danger focus-visible:opacity-100 group-hover:opacity-100"
      >
        <Trash2 className="size-3.5" strokeWidth={1.5} />
      </button>
    </li>
  );
}
