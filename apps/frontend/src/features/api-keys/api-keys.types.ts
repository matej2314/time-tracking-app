export type ApiKeyListItem = {
  keyId: string;
  keyName: string;
  createdAt: string;
};

export type ApiKeyCreated = ApiKeyListItem & {
  plaintext: string;
};
