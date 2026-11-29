# JEMS N JEWELS

A Next.js / TypeScript recreation of the supplied jewellery hero. Scroll through a live Three.js emerald, an open gold setting, an assembled necklace, and a campaign portrait. This is an illustrative design study, not a functioning store.

## Architecture

- `src/app`: document metadata, landing route, responsive visual tokens and styling.
- `src/features/hero`: public `Hero` component, pure scroll mapping, geometry construction, and a disposable WebGL adapter. No backend, database, account, or checkout is required.
- `public/images`: a generated campaign photograph. The 3D jewellery is built procedurally.

## Setup and local development

Use Node.js 22+ and npm. Run `npm ci`, then `npm run dev`. Open the local URL printed by Next.js. No environment variables are needed; see `.env.example`.

## Validation

`npm test` checks scroll boundaries and reversible transitions. `npm run typecheck`, `npm run lint`, and `npm run format:check` validate source. `npm run build` produces the static `out` directory. Browser checks cover desktop, mobile, chapter navigation, reverse scrolling, dialogs, and reduced motion.

## Deployment

The application uses Next.js static export. Serve `out` using any static host; Next.js server features are intentionally unused. Sites identity and static output live in `.openai/hosting.json`. Development uses the Next.js dev server; production uses the generated static files. Never deploy `node_modules` or `.next` as the static root.

## Contributing

Use a `codex/` feature branch and Conventional Commits. Keep changes within the hero feature or app styling as appropriate. Pull requests should include successful checks and responsive screenshots. The pre-commit hook runs lint-staged; CI enforces formatting, lint, types, domain tests, build, and high/critical dependency auditing.

## Reference and limitations

The reference is a 6.109-second video filming a laptop. Only the website inside the screen is recreated. The user selected scroll-driven pinning and live 3D, accepting jewellery detail differences. Original 3D assets, font files, and photography were not supplied. The campaign photograph was generated for this project. Reduced-motion and WebGL-unavailable visitors receive the static portrait. The reference's original scrolling mechanics cannot be determined from the clip.

The opening screen uses an animated Jems N Jewels wordmark while the first scene loads. It exits after the hero is ready and a short introduction, with a six-second maximum wait and a still wordmark for reduced-motion visitors.

## Arc Band product demo

Open `/products/arc-band` for the gold ring configurator. Purity (14K/18K/22K), colour, ring size and simulated INR rate updates recalculate the full estimate. `src/features/product/pricing.ts` owns the demo rate, size/weight rules, making charges, finishing costs and illustrative tax. All amounts are computed in integer paise. This is not a live market feed or a checkout. The user explicitly selected demo pricing.

The loading screen now fills a jewellery emblem at module, renderer and font-readiness milestones. The hero uses a richly coloured emerald with restrained white highlights.

The hero now seats the emerald before revealing the chain. The chain grows symmetrically from the bail along a fixed, collision-free path; the entire necklace shares one transform during the pullback. Scroll damping is independent of display refresh rate. The rendered pendant aligns to the photographed pendant before a coordinated crossfade.

## Vercel deployment

Import `jashdoshi/jewellery-demo` with Root Directory set to the repository root (`.`), where `package.json` and `vercel.json` live. The application is already at the GitHub repository root; do not set this to `atelier-elan`, `src`, or `public`.

The committed `vercel.json` explicitly selects the Next.js framework, runs `npm run build`, and resets the Output Directory to automatic detection. Keep the dashboard Output Directory override disabled; do not select `public`, which contains images but no application pages. Next.js handles the static export and its route metadata. Redeploy after changing dashboard settings or importing the configuration commit.

If images load but `/` and `/products/arc-band` return Vercel `NOT_FOUND`, verify the root directory and that the latest deployment includes `vercel.json` before debugging the hero animation.
