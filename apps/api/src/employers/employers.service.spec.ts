import { jest } from "@jest/globals";
import { ConflictException, NotFoundException } from "@nestjs/common";
import { EmployersService } from "./employers.service";

type EmployerRow = {
  id: string;
  userId: string;
  name: string;
  note: string | null;
  isSystem: boolean;
};

function createHarness() {
  const employers: EmployerRow[] = [];
  let idSeq = 1;
  const nextId = (): string =>
    `11111111-1111-4111-8111-${String(idSeq++).padStart(12, "0")}`;

  const projectCountByEmployer = new Map<string, number>();

  const prisma = {
    employer: {
      findMany: jest.fn(
        async ({
          where,
          include,
        }: {
          where: { userId: string; isSystem?: boolean };
          include?: { _count: { select: { projects: true } } };
        }) =>
          employers
            .filter(
              (e) =>
                e.userId === where.userId &&
                (where.isSystem === undefined || e.isSystem === where.isSystem),
            )
            .map((e) =>
              include?._count
                ? {
                    ...e,
                    _count: {
                      projects: projectCountByEmployer.get(e.id) ?? 0,
                    },
                  }
                : e,
            ),
      ),
      findFirst: jest.fn(
        async ({
          where,
          include,
        }: {
          where: { id: string; userId: string; isSystem?: boolean };
          include?: { _count: { select: { projects: true } } };
        }) => {
          const row = employers.find(
            (e) =>
              e.id === where.id &&
              e.userId === where.userId &&
              (where.isSystem === undefined || e.isSystem === where.isSystem),
          );
          if (!row) return null;
          if (include?._count) {
            return {
              ...row,
              _count: {
                projects: projectCountByEmployer.get(row.id) ?? 0,
              },
            };
          }
          return row;
        },
      ),
      create: jest.fn(
        async ({
          data,
        }: {
          data: {
            userId: string;
            name: string;
            note?: string | null;
            isSystem?: boolean;
          };
        }) => {
          const row: EmployerRow = {
            id: nextId(),
            userId: data.userId,
            name: data.name,
            note: data.note ?? null,
            isSystem: data.isSystem ?? false,
          };
          employers.push(row);
          return row;
        },
      ),
      update: jest.fn(
        async ({
          where,
          data,
          include,
        }: {
          where: { id: string };
          data: { name: string; note?: string | null };
          include?: { _count: { select: { projects: true } } };
        }) => {
          const row = employers.find((e) => e.id === where.id);
          if (!row) throw new Error("missing");
          row.name = data.name;
          if (data.note !== undefined) {
            row.note = data.note;
          }
          if (include?._count) {
            return {
              ...row,
              _count: {
                projects: projectCountByEmployer.get(row.id) ?? 0,
              },
            };
          }
          return row;
        },
      ),
      delete: jest.fn(async ({ where }: { where: { id: string } }) => {
        const idx = employers.findIndex((e) => e.id === where.id);
        if (idx < 0) throw new Error("missing");
        employers.splice(idx, 1);
      }),
    },
  };

  const service = new EmployersService(prisma as never);
  return { service, employers, projectCountByEmployer };
}

describe("employer_create_and_list_returns_created", () => {
  it("create then list contains entry", async () => {
    const { service } = createHarness();
    const created = await service.create("user-1", "Acme");
    expect(created.note).toBeNull();
    const list = await service.list("user-1");
    expect(list).toEqual([created]);
    expect(list[0]?.note).toBeNull();
  });
});

describe("employer_note_normalize", () => {
  it("create with padded note trims; update empty clears to null", async () => {
    const { service } = createHarness();
    const created = await service.create("user-1", "Acme", "  x  ");
    expect(created.note).toBe("x");

    const kept = await service.update("user-1", created.id, "Acme Renamed");
    expect(kept.note).toBe("x");
    expect(kept.name).toBe("Acme Renamed");

    const updated = await service.update("user-1", created.id, "Acme", "");
    expect(updated.note).toBeNull();

    const list = await service.list("user-1");
    expect(list[0]?.note).toBeNull();
  });
});

describe("employer_list_hides_system_self", () => {
  it("list and get exclude isSystem employer", async () => {
    const { service, employers } = createHarness();
    const crud = await service.create("user-1", "Acme");
    employers.push({
      id: "11111111-1111-4111-8111-000000009999",
      userId: "user-1",
      name: "self",
      note: null,
      isSystem: true,
    });

    const list = await service.list("user-1");
    expect(list.map((e) => e.id)).toEqual([crud.id]);

    await expect(
      service.get("user-1", "11111111-1111-4111-8111-000000009999"),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe("employer_delete_with_projects_returns_409", () => {
  it("rejects delete when projects exist", async () => {
    const { service, employers, projectCountByEmployer } = createHarness();
    const created = await service.create("user-1", "Acme");
    projectCountByEmployer.set(created.id, 1);
    await expect(service.remove("user-1", created.id)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(employers).toHaveLength(1);
  });
});

describe("employer_isolation_per_userId", () => {
  it("list and get do not expose another users employer", async () => {
    const { service } = createHarness();
    const owned = await service.create("user-1", "Acme");
    await service.create("user-2", "Other Co");

    const listFor1 = await service.list("user-1");
    expect(listFor1.map((e) => e.id)).toEqual([owned.id]);

    await expect(service.get("user-2", owned.id)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
