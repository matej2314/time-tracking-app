import type { UserId } from "@time-tracking/shared";

export type AuthUser = {
  id: UserId;
  login: string;
};

export type AuthMeUser = AuthUser & {
  hasSheetsCredential: boolean;
  isAdmin: boolean;
};
