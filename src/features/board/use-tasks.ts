import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/app/providers/auth-context";
import { applyOptimisticMove } from "@/features/board/dnd-utils";
import { queryKeys } from "@/lib/api/query-keys";
import type {
  CreateTaskInput,
  MoveTaskInput,
  TasksResponse,
  UpdateTaskInput,
} from "@/lib/contracts";
import { PlainApiError } from "@/lib/schemas/api-error";

export function useProjectTasksQuery(projectId: string) {
  const { client, isAuthenticated } = useAuth();

  return useQuery({
    queryKey: queryKeys.tasks(projectId),
    queryFn: () => client.listTasks(projectId),
    enabled: isAuthenticated && projectId.length > 0,
  });
}

export function useCreateTaskMutation(projectId: string) {
  const { client } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateTaskInput) => client.createTask(projectId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tasks(projectId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects });
    },
  });
}

export function useUpdateTaskMutation(projectId: string) {
  const { client } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ taskId, input }: { taskId: string; input: UpdateTaskInput }) =>
      client.updateTask(taskId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tasks(projectId) });
    },
  });
}

export interface MoveTaskMutationOptions {
  onErrorMessage?: (message: string) => void;
}

export function useMoveTaskMutation(
  projectId: string,
  options?: MoveTaskMutationOptions,
) {
  const { client } = useAuth();
  const queryClient = useQueryClient();
  const tasksQueryKey = queryKeys.tasks(projectId);

  return useMutation({
    mutationFn: ({ taskId, input }: { taskId: string; input: MoveTaskInput }) =>
      client.moveTask(taskId, input),
    onMutate: async ({ taskId, input }) => {
      await queryClient.cancelQueries({ queryKey: tasksQueryKey });
      const previous = queryClient.getQueryData<TasksResponse>(tasksQueryKey);

      if (previous) {
        queryClient.setQueryData<TasksResponse>(tasksQueryKey, {
          tasks: applyOptimisticMove(previous.tasks, taskId, input),
        });
      }

      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(tasksQueryKey, context.previous);
      }

      const message =
        error instanceof PlainApiError
          ? error.message
          : "Tugas gagal dipindah. Coba lagi.";
      options?.onErrorMessage?.(message);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: tasksQueryKey });
    },
  });
}

export function useDeleteTaskMutation(projectId: string) {
  const { client } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (taskId: string) => client.deleteTask(taskId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tasks(projectId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects });
    },
  });
}
