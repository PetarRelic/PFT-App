/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the API, for example https://pft-api.onrender.com. Empty means the same origin (local dev proxy). */
  readonly VITE_API_BASE_URL?: string;
}
