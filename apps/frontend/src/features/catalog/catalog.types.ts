export type CatalogEmployer = {
  id: string;
  name: string;
  note: string | null;
  projectCount: number;
};

export type CatalogProjectTask = {
  taskId: string;
  taskName: string;
  taskDescription: string | null;
};

export type CatalogProject = {
  id: string;
  name: string;
  stack: string | null;
  githubUrl: string | null;
  employerId: string | null;
  employerName: string;
  employerIsSystem: boolean;
  tasks: CatalogProjectTask[];
};
