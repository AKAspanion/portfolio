# Decisions

<!-- GA-GENERATED:index -->

- [Every deploy carries AdSense](adsense-required-for-deploy.md) - A production deploy must have VITE_ADSENSE_CLIENT set; deploy.yml failing without it is intended. Leaving it empty is for local builds only.
- [The blog signs in through the site's own domain](blog-auth-domain.md) - VITE_FIREBASE_AUTH_DOMAIN is spanion.in, with its auth handler as an OAuth redirect URI, because redirect sign-in fails in some browsers when the auth domain is another site.
- [Blog posts are written in a TipTap editor and stored as JSON](blog-editor-json.md) - Posts are written in a WYSIWYG TipTap editor and saved as its structured JSON, which the public page turns into HTML through the same fixed set of elements — never as stored HTML.
- [Blog posts are managed in a Firebase-backed web manager](blog-firebase-manager.md) - The blog's posts are written and published in a web manager on the live site, signed in with the owner's Google account only, and stored in Firestore with images in Firebase Storage.
- [Anyone may open a blog image, only the owner may list them](blog-image-access.md) - storage.rules lets anyone get an image by its address, but only the owner list a post's folder, so knowing a post's id doesn't reveal a draft's images.
- [Blog images are WebP, or JPEG where the browser can't write WebP](blog-image-format.md) - Images are encoded as WebP in the browser before upload, and as JPEG on a white background where the browser gives no WebP, such as Safari.
- [The blog owner is identified by a verified Google email in the security rules](blog-owner-identity.md) - Only a verified Google sign-in with the owner's email may read drafts or write posts and images; the email is written into the Firestore and Storage rules, not looked up.
- [Each blog post is written in one language](blog-posts-single-language.md) - A post is written once, in English or Hindi, and shown as written whatever the site's language; the blog's own labels still follow the site language.
- [A Cloud Function serves the blog's public pages to crawlers and link previews](blog-seo-function.md) - The blog's public URLs and its sitemap and feed go through a Cloud Function that fills the site's empty shell, app.html, with each page's tags, structured data and article, so bots that don't run JavaScript see real content.
- [Consent through Google, privacy policy at /privacy](consent-and-privacy-policy.md) - Ad consent is left to Google's own AdSense consent message; the privacy policy it points to lives at /privacy in English and Hindi and is not linked from the site.
- [pnpm is the package manager](pnpm.md) - The project installs and runs scripts with pnpm, locally and in CI and deploys, at the version pinned by packageManager; the dependency overrides live in pnpm-workspace.yaml.
- [Public pages are rendered to HTML at build time](prerendered-pages.md) - vite build writes each public page to its own HTML file, and the browser starts the app fresh over it without hydrating, because theme, language and screen size are known only in the browser.
- [Consent through Google, privacy policy linked from the footer](privacy-policy-linked-from-footer.md) - Ad consent is left to Google's own AdSense consent message; the privacy policy lives at /privacy in English and Hindi and is linked from the footer of the home and project pages.
- [Component styles are scoped](scoped-component-styles.md) - Single-file components use <style scoped> only; the existing global <style> blocks are debt to convert.

<!-- GA-GENERATED:END -->
