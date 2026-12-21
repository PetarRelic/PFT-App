/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** MED-6: base address of the exercise pictures; empty means the web app itself. */
  readonly VITE_MEDIA_BASE_URL?: string;
}
