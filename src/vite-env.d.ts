/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL that forwards to https://api.esv.org (needed on static hosts; see vite.config.ts). */
  readonly VITE_ESV_BASE?: string;
}
