import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { PageHead } from "@/components/page-head";
import { EmployersPanel } from "@/features/catalog/employers-panel";
import type { CatalogEmployer } from "@/features/catalog/catalog.types";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export const metadata: Metadata = {
  title: "Pracodawcy",
};

export default async function EmployersPage(): Promise<ReactElement> {
  const jar = await cookies();
  const cookieHeader = cookieHeaderFrom(jar);
  const result = await proxyToApi("/employers", { cookieHeader });

  if (result.status === 401 || result.status >= 400) {
    redirect("/");
  }

  return (
    <>
      <PageHead title="Pracodawcy" />
      <div className="mx-auto w-full max-w-[var(--measure)] px-[clamp(1rem,3vw,2.2rem)] pt-6">
        <EmployersPanel initialEmployers={result.body as CatalogEmployer[]} />
      </div>
    </>
  );
}
