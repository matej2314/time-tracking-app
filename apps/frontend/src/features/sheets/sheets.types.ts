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

export type SheetsListResult = {
  items: CatalogSheet[];
  meta: {
    page: number;
    pageSize: 10 | 25 | 50 | 100;
    totalItems: number;
    totalPages: number;
  };
};
