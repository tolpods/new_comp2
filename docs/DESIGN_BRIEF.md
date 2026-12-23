# DESIGN_BRIEF (taken from your v4 sample, "departure board")

**Scope.** Home page, admin portal and investor *login* only. Investor deck, voiceover, explorer, pod render unchanged.

**Colour.** `--bg #ebe6dc` `--soft #f6f2e9` `--sky #dde4d2` `--ink #232b1f` `--muted #62645a` `--faint #8a8878` `--rule #d5cfbf` `--green #5f7a56` `--green-dark #475d40` `--accent #987347` `--accent-dark #7a5a35` `--paper #faf7f0`. Departure board uses `--ink` as the page, gold `#d8b98a` as the single accent, panel `#1c241a`, hairline `#3a4535`, muted text `#b9c3ac`.

**Type.** Plus Jakarta Sans (headings, buttons, small caps labels, numerals), DM Sans (body), DM Mono only for code-like text. Scale: h1 clamp 3 to 5 rem / 800; h2 2 to 3 rem / 700; card titles 1.2 to 1.7 rem / 600-700; body 1 rem; labels 0.7 rem, uppercase, tracking 0.1 to 0.14 em, weight 600-700.

**Shape and surface.** 2 to 6 px radii, 1 px hairlines, no heavy shadows, one gold accent, no photos (only the existing pod render, small, on a sage panel with corner brackets). Flip-board airport codes, boarding-pass waitlist, outlined contact card.

**Motion.** Subtle only: 150 to 250 ms ease-out, blinking "coming soon" dot, press scale 0.97, `prefers-reduced-motion` respected.

**Accessibility target.** WCAG 2.2 AA: contrast checked for gold-on-ink and muted-on-ink, visible focus ring, skip link, one h1 per page, `lang="en"`.

**Licences to list.** Plus Jakarta Sans, DM Sans, DM Mono, Instrument Serif (all SIL OFL via Fontsource), three.js (MIT), jsPDF (MIT).
