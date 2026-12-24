/* eslint-disable spaced-comment */
/// <reference types="vite/client" />
/// <reference types="vitest" />

interface ImportMetaEnv {
  readonly VITE_API_ID: string;
  readonly VITE_API_HASH: string;
  readonly VITE_VERSION: string;
  readonly VITE_VERSION_FULL: string;
  readonly VITE_BUILD: string;
  readonly VITE_MTPROTO_WORKER: string;
  readonly VITE_MTPROTO_SW: string;
  readonly VITE_MTPROTO_HTTP: string;
  readonly VITE_MTPROTO_HTTP_UPLOAD: string;
  readonly VITE_MTPROTO_AUTO: string;
  readonly VITE_MTPROTO_HAS_HTTP: string;
  readonly VITE_MTPROTO_HAS_WS: string;
  readonly VITE_SAFARI_PROXY_WEBSOCKET: string;
  // which operagram-server this build talks to, and the RSA key its handshake
  // is encrypted to -- see @config/operagram
  readonly VITE_OPERAGRAM_SERVER?: string;
  readonly VITE_OPERAGRAM_EMBEDDED?: string;
  readonly VITE_OPERAGRAM_RSA_MODULUS?: string;
  // the OperaGram release (O<N>/O<N>.<M>) shown in the version line, see .env
  readonly VITE_OPERAGRAM_RELEASE?: string;
  // injected via `define` by vite.preview.config.ts; absent in every other build
  readonly VITE_PREVIEW?: boolean;
  // injected via `define` by vite.preview.config.ts when start-preview.sh is
  // invoked with --no-worker; Modes.noWorker honours it without ?noWorker=1.
  readonly VITE_NO_WORKER?: boolean;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
