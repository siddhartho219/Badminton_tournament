---
name: ramkanai-ui-motion
description: Use for any visual design, layout, animation or scroll-effect work on the Ramkanai badminton tournament site. Defines the design language, motion recipes, Bengali typography limits and the verification checklist.
---

# Ramkanai UI and motion

## Design language
Dark "broadcast scoreboard" meets badminton court. Confident, high contrast, sporty, not a template.
- Tokens live in `app/globals.css` (`bg`, `surface`, `surface-2`, `line`, `fg`, `muted`, `volt` #c8ff3a, `ember` #ff5d3a). Extend tokens there; never hard-code hex in components.
- Day accents (Wed blue, Fri red, Sat green, Sun purple) come from `DAYS` in `lib/config.ts`. Use them for day chips and section rules only.
- Faint court lines (`CourtBackdrop`) are the signature background. Big numerals use `.num` (Barlow Condensed). Bengali text uses Anek Bangla.
- Avoid: purple-gradient-on-white, generic card grids, emoji as icons, stock illustrations, glassmorphism everywhere, centered-everything layouts. Prefer strong type scale, asymmetry, thin rules, generous spacing.
- Every screen needs real loading, empty, error and "live" states. Tap targets >= 44px. Contrast >= 4.5:1.

## Motion recipes (use `motion/react`)
- Reveal on scroll: `whileInView` with `viewport={{ once: true }}`; stagger lists by index * 0.05s. Duration 0.4-0.6s, ease `[0.22, 1, 0.36, 1]`.
- Scroll-linked: `useScroll({ target, offset })` + `useTransform`. Keep to one hero scroll sequence per page.
- Shuttlecock flight: an inline SVG path; progress = scroll progress; place the shuttle with `path.getPointAtLength(progress * length)` and rotate to the path tangent. Static final frame when reduced motion.
- Bracket lines: SVG `pathLength` 0 -> 1 when in view.
- Standings re-order: `layout` / `layoutId` on rows so rank changes slide.
- Numbers: count up from 0 on first view; scoreboard digits roll (see `components/Scoreboard.tsx`).
- Live state: one pulse only (`.pulse`). Never more than one infinite animation visible at a time.
- Page transitions: keep subtle (opacity/translate <= 12px).

## Hard limits
- No per-character splitting of Bengali. No letter-spacing. Word/line animation only.
- `transform` and `opacity` only. No animating width/height/top/left, no layout thrash.
- Every effect must have a reduced-motion fallback that shows the final state with no movement.
- No new heavy animation libraries. `motion` is enough. Total added JS per route should stay small; check the build output.
- Do not make the data flow depend on animation (content must be readable if JS animation fails).

## Verification checklist (do it, do not claim it)
1. `npm run build` passes.
2. Playwright screenshots at 390x844 and 1280x800 for every changed page, saved under `docs/screenshots/`.
3. Emulate `prefers-reduced-motion: reduce` and confirm nothing moves and nothing is hidden.
4. Check no console errors, and Bengali conjuncts render intact (look at the screenshots).
5. Tab through the page: focus is visible, order is logical.
