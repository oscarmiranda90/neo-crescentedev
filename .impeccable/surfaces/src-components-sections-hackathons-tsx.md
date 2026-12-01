---
version: 1
slug: "src-components-sections-hackathons-tsx"
primary_target: "src/components/sections/Hackathons.tsx"
related_targets: []
---

# Hackathons on crescente.dev

Mode: Experience. Local extension of the existing home page; retain its mint/black palette, bold type, solid borders, native buttons and bilingual behavior. Product and achievement facts come from Oscar's explicit request and the OLI repository. No visual-world replacement and no direction roll applies.

## Direction contract

THESIS: Give OLI's finalist achievement the prominence of a featured portfolio work, with the original mascot as the artifact visitors remember.
OWN-WORLD: Existing mint and ink palette, large sans typography, 2px borders and the existing button system. A single dark feature contrasts with the mint page.
STORY: Visitors see FINALISTAS for Venezuela in the Blinka challenge at30X, understand OLI's financial-agent purpose and open the project or code. Credit Oscar and Whady.
PLACEMENT: After Projects and immediately before Blog (updated at Oscar's request, 2026-10-23). Hackatones anchors a large accomplishment headline, Venezuela and event information. Product copy and original animated OLI share the body, with links and team credits below. Desktop and mobile navigation follow this page order.
FORM: Local extension, code-led; no seed applicable. The original OLI particle renderer celebrates and can be paused; reduced motion is respected.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Implementation constraints

Current result is finalist. A single typed value may change it to winner in both locales; no winner claim is live now. Preserve all pre-existing changes (RibEye, motion, philosophy, about, i18n, index.css). No added dependencies, invented benchmarks or real-payment claims. Reuse vector/canvas assets; no new raster provenance is required.

## Final implementation record — 2026-10-20

Shipped surface: `Hackathons.tsx` and `Hackathons.css`, immediately after Hero in `Home.tsx`, with Navbar and Hero anchors, additive EN/ES copy and `src/data/hackathons.ts`. OLI is presented as **FINALISTAS / FINALISTS for Venezuela**, BLINKA at 30X, with project/code links and Oscar + Whady credits. The existing mint/black system remains the authority: the section reuses its container, heading styles, buttons, border and radius variables, focus treatment and shared motion preference. The dark achievement feature and its supporting colors remain local to this surface; no global tokens were changed for it.

The result switch is `oliHackathon.result` in `src/data/hackathons.ts`: change `'finalist'` to `'winner'` only after confirmation. The section title, result story and Hero link resolve `hackathons.results.<result>` in both locale files, so this one value updates all result claims. Both variants were checked; the current value remains `'finalist'`. For a later achievement, add its factual record in that data module, add corresponding EN/ES keys, and render its own article in this section. Keep OLI's record and outcome intact; generalize to an array only when the next entry needs it.

Mascot provenance is recorded in `src/components/oli/README.md`: the OLI team's original Canvas 2D implementation comes from `Whadyjm/30X_blinka/packages/oli/src`; `Oli.tsx`, `renderer.js`, `renderer.d.ts` and `particles.js` were copied unchanged. The surface uses the celebrating state and shared pause/reduced-motion controls. No shipping raster was added; the PNGs below are review evidence.

Finish evidence supplied by implementation and independent review: production build passed; the original mascot's six tests passed; EN/ES finalist and winner states, widths 320/390/768/1024/1440, navigation, pause and reduced motion were checked, with zero JavaScript errors. The fresh reviewer returned **ship**, with no material findings. Screenshots are `.impeccable/review/desktop.png`, `mobile.png`, `desktop-section.png` and `mobile-section.png`; the changed-UI detector output at `/tmp/crescente-oli-review/detector.json` is `[]` (temporary local evidence). Documentation inspection confirmed the implementation's reuse of the incumbent system; these checks were not rerun during documentation.

This is an ordinary local extension. The earlier FINISH reference to creating `DESIGN.md` does not apply to this handoff: product/design root documents were absent, and this task preserves that state without introducing a new visual world or global documentation. No material system drift was identified in the changed surface. Existing shared work in About, Philosophy, FactoryScene, `src/index.css`, RibEye files/assets and unrelated locale content remains outside this record's ownership and was preserved. Hero, Navbar, Home and the locale files are shared integration points; their surrounding changes must also be preserved. This documentation pass only appended this record.

## User-approved refinement — 2026-10-20

Oscar approved the design and explicitly requested removing the page's visible pause buttons, adding the official 30X logo and linking Whady's GitHub profile. This preference supersedes the earlier FORM and implementation-record statements about visible pause controls: Home's FactoryScene and Hackathons now expose none, while preserving operating-system reduced motion. OLI uses its original renderer's reduced-motion support directly; the RibEye product route is unchanged by this refinement. Earlier pause-test and ship statements describe the preceding implementation, not a fresh verdict on this revision.

The footer now links the official 30X SVG to `https://30x.com/`. `src/assets/30x-logo.svg` preserves the downloaded bytes from `https://innovacion.colsubsidio.com/30x-ink.svg`; CSS displays the monochrome mark in white. Provenance is recorded in `src/assets/30x-logo.source.json`. Whady links to `https://github.com/Whadyjm` with `target="_blank"` and `rel="noopener noreferrer"`. `oliHackathon.team` now contains `oscar`, `whady` and `whadyUrl`, and `eventUrl` owns the event destination. The single result switch remains `'finalist'`; no win is claimed. No generated or shipping raster was added.

Refinement evidence: `/tmp/crescente-oli-review/build-refinement-final.log` records a passing production build. `/tmp/crescente-oli-review/refinement-checks.json` records no visible Home pause buttons, a loaded official logo, the Whady link, static reduced motion, no horizontal overflow at 320/390/768/1024/1440 and zero JavaScript errors; the implementation also reports EN/ES checks. The four screenshot paths listed above were refreshed to show the official logo. These are supplied implementation checks inspected during documentation, not tests rerun by this pass. The independent `impeccable_refinement_reviewer` returned **Ship**, with no material findings, after inspecting all four current captures, changed code, asset provenance, runtime record and build evidence. The review confirmed balanced desktop/mobile placement of the correct 30X mark, appropriate link semantics and focus treatment for Whady, no visible Home pause controls and preserved reduced motion. Existing shared work and the incumbent visual system remain preserved; this pass only updates this record.

Public destination correction (2026-10-20): Oscar specified the portfolio must use `https://oli-community.ultramare.dev`, since `oli30x.ultramare.dev` is reserved for judges. `oliHackathon.liveUrl` now points to Community. Verified HTTP200 and the rendered homepage link; no judges-domain anchor remains. This changes a destination only; no OLI deployment or judges resources were modified.

## Motion refinement — OLI is born — 2026-10-20

Oscar asked for full motion graphics with OLI born "from inside" the section, and for crescente.dev's black sun in place of the trophy. This request supersedes the earlier stillness contract for this surface only; no site-wide redesign. No pause/play controls were reintroduced.

Sequence (plays once when the feature's top passes ~65% of the viewport, a viewport-relative trigger so tall single-column cards on short or zoomed screens still play; the birth waits for the mascot to be ≥55% visible): the divider rules draw in, the black Star38 sun (Navbar's mark, on a mint disc) turns in, FINALISTAS rises letter by letter out of a mask, Venezuela/challenge lines wipe in, and the copy sharpens from blur. Mint dust scattered across the card then streams into OLI's core (`hackathonsField.ts`, one-shot canvas that clears itself). The core ignites and lights the surface, OLI's particle cloud spirals outward from it (inner shell first, cooling from mint to its cream body), its eyes appear closed and open for the first time with the "understanding" aha, then it switches to `celebrating`, whose original burst coincides with two shockwave rings, a letter wave across FINALISTAS and a full turn of the sun. After that only OLI's original loop and the sun's slow 36s turn remain; both pause offscreen, and OLI pauses on hidden tabs. Pointer-hover makes OLI look toward the cursor.

Content is hidden only while `data-motion="armed"`, which JS sets solely when motion is allowed. Reduced motion renders `data-motion="static"`: no field canvas, no birth, celebrating pose drawn once, all text visible and untransformed. The renderer extension is opt-in (`birth`/`awake`/`onBorn`), default behaviour equals the original; provenance updated in `src/components/oli/README.md`. Result switch, Community link, 30X logo and Whady credit unchanged.

Evidence: `npm run build` passed (tsbuildinfo restored); the six original mascot tests pass; detector `[]`. `/tmp/crescente-oli-review/motion-checks.json` records EN/ES, 320/390/768/1024/1440 without overflow, header fit with the sun, canvas changing across the birth, all content visible after it, static reduced motion, no trophy, black sun present, no pause buttons, zero JS errors; a second round confirmed the sequence completes at 320×240 (≈400% zoom) and 568×320. Video: `.impeccable/review/oli-birth.mp4`. Captures: `.impeccable/review/birth-desktop-frames.png` and `birth-mobile-frames.png` (frames 0–5.2s), `motion-desktop-section.png`, `motion-mobile-section.png` (end of sequence), and reduced-motion `desktop.png`, `mobile.png`, `desktop-section.png`, `mobile-section.png`.
