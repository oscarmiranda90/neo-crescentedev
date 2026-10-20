# OLI mascot

Original Canvas 2D particle mascot by the OLI team (Oscar + Whady), reused from
[`Whadyjm/30X_blinka/packages/oli/src`](https://github.com/Whadyjm/30X_blinka/tree/main/packages/oli/src).
`particles.js` is copied unchanged. `renderer.js`, `renderer.d.ts` and `Oli.tsx` carry a
portfolio-only extension: an opt-in `birth` (OLI grows out of a mint core once `awake` is set,
then opens its eyes for the first time and calls `onBorn`) and a ref exposing `lookAt`.
Without `birth`, behaviour matches the original package. The source repo is not modified.
The renderer handles reduced motion (birth is skipped), viewport visibility and cleanup.

This portfolio celebrates OLI's result; it does not process invoices or execute payments.
