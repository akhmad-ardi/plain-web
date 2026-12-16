import { LogOut, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { cn } from "cn";
import { useAuth } from "@/app/providers/auth-context";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggleButton } from "@/components/theme-toggle-button";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { toast } from "@/components/ui/toast-manager";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { AddProjectInline } from "@/features/projects/add-project-inline";
import { DeleteProjectDialog } from "@/features/projects/delete-project-dialog";
import { EditProjectDialog } from "@/features/projects/edit-project-dialog";
import {
  useDeleteProjectMutation,
  useProjectsQuery,
  useUpdateProjectMutation,
} from "@/features/projects/use-projects";
import type { Project, UpdateProjectInput } from "@/lib/contracts";

export function ProjectNavigation() {
  const { user, logout } = useAuth();
  const { projectId } = useParams();
  const navigate = useNavigate();

  const projectsQuery = useProjectsQuery();
  const updateProjectMutation = useUpdateProjectMutation();
  const deleteProjectMutation = useDeleteProjectMutation();

  const [projectToEdit, setProjectToEdit] = useState<Project | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);

  const projects = projectsQuery.data?.projects ?? [];

  const handleSaveRename = async (targetProjectId: string, input: UpdateProjectInput) => {
    await updateProjectMutation.mutateAsync({
      projectId: targetProjectId,
      input,
    });
    setProjectToEdit(null);
    toast.add({ title: "Nama proyek diperbarui", type: "success" });
  };

  const handleConfirmDelete = async () => {
    if (!projectToDelete) {
      return;
    }
    const deletedId = projectToDelete.id;
    const remaining = projects.filter((item) => item.id !== deletedId);

    await deleteProjectMutation.mutateAsync(deletedId);
    setProjectToDelete(null);
    toast.add({ title: "Proyek dihapus", type: "info" });

    if (projectId === deletedId) {
      const nextProject = remaining[0];
      navigate(nextProject ? `/projects/${nextProject.id}` : "/projects", { replace: true });
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <>
      <Sidebar
        collapsible="none"
        className="w-full shrink-0 flex-row flex-wrap items-center border-b border-line bg-bg md:w-[230px] md:flex-col md:flex-nowrap md:items-stretch md:justify-between md:border-r md:border-b-0 md:px-5 md:py-7"
      >
        <SidebarHeader className="order-1 py-3 pl-5 md:p-0">
          <Link to="/" aria-label="Beranda Plain" className="inline-flex rounded-ctl">
            <BrandLogo />
          </Link>
        </SidebarHeader>

        <SidebarFooter className="order-2 ml-auto flex-row items-center gap-1.5 py-2 pr-5 md:order-3 md:mt-6 md:ml-0 md:flex-col md:items-stretch md:gap-3 md:px-0 md:pt-0 md:pb-0">
          <Separator className="hidden md:block" />
          {user ? (
            <p className="hidden truncate text-[13px] leading-[1.4] text-muted md:block">
              {user.email}
            </p>
          ) : null}
          <div className="flex items-center justify-between gap-2">
            <ThemeToggleButton />
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleLogout}
                    aria-label="Keluar"
                    className="h-10 gap-1.5 px-2.5 md:h-7 md:flex-1 md:justify-center md:px-2.5 md:text-[13px]"
                  />
                }
              >
                <LogOut className="size-3.5" aria-hidden="true" />
                <span className="hidden md:inline">Keluar</span>
              </TooltipTrigger>
              <TooltipContent>Keluar dari akun</TooltipContent>
            </Tooltip>
          </div>
        </SidebarFooter>

        <SidebarContent className="order-3 w-full basis-full overflow-visible border-t border-line px-5 py-2.5 md:order-2 md:mt-6 md:flex-1 md:basis-auto md:border-t-0 md:p-0">
          <SidebarGroup>
            <SidebarGroupContent>
              <nav aria-label="Daftar proyek">
                <SidebarMenu className="flex-row items-center gap-2 overflow-x-auto md:flex-col md:items-stretch md:gap-1 md:overflow-visible">
                  {projects.map((project) => {
                    const isActive = project.id === projectId;

                    return (
                      <SidebarMenuItem
                        key={project.id}
                        className="flex shrink-0 items-center gap-1 md:w-full"
                      >
                        <SidebarMenuButton
                          isActive={isActive}
                          className={cn(
                            "w-auto flex-1 whitespace-nowrap md:w-full",
                            isActive
                              ? "border-line bg-surface font-semibold text-ink shadow-card"
                              : "text-muted",
                          )}
                          render={
                            <Link
                              to={`/projects/${project.id}`}
                              aria-current={isActive ? "true" : undefined}
                            />
                          }
                        >
                          <span className="truncate">{project.name}</span>
                          <SidebarMenuBadge>{project.task_count}</SidebarMenuBadge>
                        </SidebarMenuButton>

                        <DropdownMenu>
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <DropdownMenuTrigger
                                  render={
                                    <SidebarMenuAction
                                      showOnHover
                                      type="button"
                                      aria-label={`Aksi proyek ${project.name}`}
                                    />
                                  }
                                />
                              }
                            >
                              <MoreHorizontal className="size-3.5" aria-hidden="true" />
                            </TooltipTrigger>
                            <TooltipContent>Aksi proyek</TooltipContent>
                          </Tooltip>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setProjectToEdit(project)}>
                              <Pencil className="size-3.5" aria-hidden="true" />
                              <span>Ubah nama</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              variant="destructive"
                              onClick={() => setProjectToDelete(project)}
                            >
                              <Trash2 className="size-3.5" aria-hidden="true" />
                              <span>Hapus proyek</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </SidebarMenuItem>
                    );
                  })}

                  <SidebarMenuItem className="shrink-0 md:mt-2 md:w-full">
                    <AddProjectInline
                      onCreated={(created) => {
                        toast.add({ title: "Proyek dibuat", type: "success" });
                        navigate(`/projects/${created.id}`);
                      }}
                    />
                  </SidebarMenuItem>
                </SidebarMenu>
              </nav>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>

      <EditProjectDialog
        project={projectToEdit}
        isSaving={updateProjectMutation.isPending}
        onCancel={() => setProjectToEdit(null)}
        onSave={handleSaveRename}
      />

      <DeleteProjectDialog
        project={projectToDelete}
        isDeleting={deleteProjectMutation.isPending}
        onCancel={() => setProjectToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
