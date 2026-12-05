import { decryptGoogleRefreshToken } from "@time-tracking/shared/crypto";
import type { PrismaClient } from "@time-tracking/db";
import type { SheetsGoogleAuth } from "@time-tracking/shared";

export async function resolveOwnerRefreshToken(
  prisma: PrismaClient,
  userId: string,
): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { googleRefreshToken: true },
  });
  if (!user?.googleRefreshToken) {
    throw new Error(
      `Sheets credentials missing for userId=${userId} (googleRefreshToken)`,
    );
  }
  try {
    return decryptGoogleRefreshToken(user.googleRefreshToken);
  } catch {
    throw new Error(
      `Sheets credentials undecryptable for userId=${userId} (check GOOGLE_TOKEN_ENCRYPTION_KEY)`,
    );
  }
}

/** Mock adapter ignores auth — skip DB/decrypt unless Google is selected. */
export async function resolveOwnerSheetsAuth(
  prisma: PrismaClient,
  userId: string,
): Promise<SheetsGoogleAuth | undefined> {
  const adapter = (process.env.SHEETS_ADAPTER ?? "mock").toLowerCase();
  if (adapter !== "google") {
    return undefined;
  }
  const refreshToken = await resolveOwnerRefreshToken(prisma, userId);
  return { refreshToken };
}
