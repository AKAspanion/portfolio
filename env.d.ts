/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** AdSense publisher ID, e.g. ca-pub-0000000000000000. */
  readonly VITE_ADSENSE_CLIENT?: string;
  /** The blog's Firebase web config, which is public. */
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_STORAGE_BUCKET?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// build/markdown.ts turns a Markdown file into its HTML.
declare module '*.md' {
  const html: string;
  export default html;
}
