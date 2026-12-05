# Deploy wedding on GitHub Pages

1. Upload/commit these files to the `main` branch of `tranvubao-dev/wedding`, preserving `.github/workflows/deploy.yml`.
2. Repository **Settings > Pages > Build and deployment > Source > GitHub Actions**.
3. Keep **Custom domain: bidtech.id.vn**.
4. Open **Actions > Deploy Wedding Vite Site**, ensure success.
5. Test `https://bidtech.id.vn/`. When certificate is ready, enable **Enforce HTTPS**.

The root `index.html` intentionally references `/src/main.tsx` for Vite source builds. Do not publish that file directly. GitHub Actions publishes `dist/` instead.

`vite.config.ts` uses `base: './'` for assets on both `bidtech.id.vn` and `tranvubao-dev.github.io/wedding/`.

Do not commit `node_modules`, `dist`, `.env` or secrets.

The custom domain is copied from `public/CNAME` into `dist/CNAME`. If changing domains, update both `CNAME` and `public/CNAME`; to use only the default GitHub Pages URL, remove both CNAME files and clear the custom domain in repository settings.

Before pushing, run `npm ci` and `npm run build`. The build includes TypeScript checks. Invitation links retain the current pathname, including `/wedding/`.

RSVP and wishes use Supabase. Complete [Supabase setup](SUPABASE_SETUP.md), including the GitHub Actions variable and secret, before deploying.

## Recovering from an artifact lookup failure

The workflow builds and uploads in `build`, then runs `deploy` with `needs: build`. Each build attempt uploads one artifact named `github-pages-<run-id>-<attempt>`, retained for seven days. Deployment uses the name and ID returned by that build, including when only the failed deploy job is rerun.

The deploy job verifies that the artifact exists, belongs to this run, and has not expired. It retries deployment up to twice, with 10- and 20-second delays, without uploading again. If all three attempts fail, the workflow remains failed. In-progress deployments are allowed to finish when a newer push arrives.

If `No artifacts named ... were found` appears even though **Upload website** succeeded, the artifact lookup service may not yet see the upload. The `punycode` deprecation warning is separate from that missing-artifact error. GitHub's [Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) documents the build/upload/deploy sequence.

After changing the workflow, push it to `main` to start a new run; rerunning an old run uses its old workflow revision. Alternatively, after the change reaches `main`, choose **Actions > Deploy Wedding Vite Site > Run workflow**. If the build artifact has expired or was deleted, start a new full workflow run instead of rerunning only `deploy`.
