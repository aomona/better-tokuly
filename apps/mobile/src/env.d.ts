interface ImportMetaEnv {
  readonly TOKULY_URL?: string;
  readonly TOKULY_APNS_ENV?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
