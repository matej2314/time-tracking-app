export type SheetStatus = "active" | "archived";

export type CatalogSheet = {
  id: string;
  status: SheetStatus;
  spreadsheetId: string;
  spreadsheetUrl: string;
  projectId: string | null;
  projectName: string | null;
  syncedAt: string | null;
  createdAt: string;
};
