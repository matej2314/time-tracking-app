export type CatalogEmployer = {
  id: string;
  name: string;
};

export type CatalogProject = {
  id: string;
  name: string;
  stack: string | null;
  githubUrl: string | null;
  employerId: string | null;
  employerName: string;
};
