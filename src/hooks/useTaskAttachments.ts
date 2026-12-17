import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createClient } from "@/lib/supabase/client";
import type { TaskAttachment } from "@/types/database";

/**
 * Reference files on a task (images, videos, anything). They live in the
 * private "task-attachments" bucket at {workspace}/{task}/{file}, and RLS lets
 * only workspace owners, the assignee, the creator and the uploader see them.
 */

const BUCKET = "task-attachments";

/** 50 MB — the default Supabase per-object limit on the free tier. */
export const TASK_FILE_MAX_BYTES = 50 * 1024 * 1024;

export function taskAttachmentsKey(taskId: string | null) {
  return ["task_attachments", taskId ?? ""] as const;
}

export function useTaskAttachments(taskId: string | null) {
  return useQuery({
    queryKey: taskAttachmentsKey(taskId),
    queryFn: async (): Promise<TaskAttachment[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("task_attachments")
        .select("*")
        .eq("task_id", taskId!)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as TaskAttachment[];
    },
    enabled: Boolean(taskId),
    retry: false,
  });
}

/** Short-lived signed URL for a private object. */
export async function getTaskFileUrl(storagePath: string): Promise<string | null> {
  const supabase = createClient();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(storagePath, 3600);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

/** Upload one file and record it. Cleans up the object if the row insert fails. */
export async function uploadTaskFile(
  workspaceId: string,
  taskId: string,
  file: File
): Promise<TaskAttachment> {
  if (file.size > TASK_FILE_MAX_BYTES) {
    throw new Error(`${file.name} is larger than 50 MB`);
  }
  const supabase = createClient();
  const safeName = file.name.replace(/[^\w.\- ]/g, "_");
  const storagePath = `${workspaceId}/${taskId}/${crypto.randomUUID()}-${safeName}`;

  const { error: upError } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, file, { contentType: file.type || "application/octet-stream" });
  if (upError) throw upError;

  const { data, error } = await supabase
    .from("task_attachments")
    .insert({
      task_id: taskId,
      workspace_id: workspaceId,
      name: file.name,
      storage_path: storagePath,
      mime_type: file.type || null,
      size_bytes: file.size,
    })
    .select()
    .single();
  if (error) {
    await supabase.storage.from(BUCKET).remove([storagePath]);
    throw error;
  }
  return data as TaskAttachment;
}

export function useUploadTaskFile(taskId: string | null, workspaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      if (!taskId || !workspaceId) throw new Error("Missing task context");
      return uploadTaskFile(workspaceId, taskId, file);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskAttachmentsKey(taskId) });
    },
  });
}

export function useDeleteTaskFile(taskId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, storagePath }: { id: string; storagePath: string }) => {
      const supabase = createClient();
      const { error } = await supabase.from("task_attachments").delete().eq("id", id);
      if (error) throw error;
      await supabase.storage.from(BUCKET).remove([storagePath]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskAttachmentsKey(taskId) });
    },
  });
}
