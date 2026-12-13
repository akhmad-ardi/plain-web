export const queryKeys = {
  projects: ["projects"] as const,
  tasks: (projectId: string) => ["projects", projectId, "tasks"] as const,
};
