# Design System: "Tangerine & Grape" Neo-brutalism

Flat colour, thick plum-black outlines, hard offset shadows, chunky type, and small physical
animations that reward every check-in. Everything is plain CSS (Tailwind v4 tokens + a handful of
keyframes): no animation library, no icon set, no images.

Every token below maps 1:1 to a Tailwind v4 `@theme` variable in `apps/web/src/styles/index.css`.
Live preview: built from the same tokens (see `docs/agentic-development.md`, step 2).

## 1. Principles

1. **Two colours carry the meaning.** **Primary (Tangerine)** = building and the main action.
   **Secondary (Grape)** = breaking and secondary emphasis. Everything else is neutral or a state.
2. **Honest surfaces.** Interactive things have an ink border and a hard shadow, so they look
   pressable without icons.
3. **Physical feedback.** Hover lifts (shadow grows), press pushes flat (shadow 0), success pops.
4. **Stickers, not icons.** Badges are tilted "stickers" with text. No icon set, no emoji.
5. **Motion is a reward, not decoration.** Animate only what changed because of the user
   (a check-in, a reset, a new item). Only `transform` and `opacity` are animated, so it stays
   on the GPU and costs nothing on low-end phones.

## 2. Colour tokens

| Token                    | Hex       | Role                                                   |
| ------------------------ | --------- | ------------------------------------------------------ |
| `--color-ink`            | `#16121F` | Text, borders, shadows (plum-black, not pure black)    |
| `--color-paper`          | `#FFF6EC` | Page background (peach cream) with a faint dot grid    |
| `--color-surface`        | `#FFFFFF` | Cards, inputs, modals                                  |
| `--color-muted`          | `#5E5670` | Secondary text                                         |
| `--color-primary`        | `#FF7A3D` | **Tangerine**: build habits, primary buttons, logo     |
| `--color-primary-soft`   | `#FFE3D1` | Tint behind build cards and selected rows              |
| `--color-secondary`      | `#B69CFF` | **Grape**: break habits, secondary buttons, nav active |
| `--color-secondary-soft` | `#EDE5FF` | Tint behind break cards                                |
| `--color-accent`         | `#3DD6C6` | **Aqua**: goals, progress bars, focus ring             |
| `--color-success`        | `#C6F36B` | Done cells, success toast, achieved sticker            |
| `--color-danger`         | `#FF5C7A` | Delete, relapse confirm, error toast                   |

Text on every coloured surface is ink. Measured WCAG contrast of ink on each: primary 7.1,
secondary 8.1, accent 10.2, success 14.4, danger 6.2, paper 17.2, soft tints ≥ 15. Muted on
paper 6.5. All pass AA; all but danger pass AAA.

Paper pattern: `radial-gradient(color-mix(in srgb, var(--color-ink) 9%, transparent) 1px, transparent 1px)`
at `22px 22px`. One CSS line, no image.

## 3. Typography

| Token         | Value                                                    |
| ------------- | -------------------------------------------------------- |
| `--font-sans` | "Bricolage Grotesque", system-ui, "Segoe UI", sans-serif |
| `--font-mono` | "Space Mono", ui-monospace, Consolas, monospace          |

Bricolage Grotesque is a single variable font used for both display (800, tight tracking) and
body (450-500), so only two font families load.

| Role             | Size / weight                 | Example         |
| ---------------- | ----------------------------- | --------------- |
| Display (streak) | 56px mono, 700                | `DAY 6`         |
| H1 page title    | 40px, 800, uppercase, -0.02em | `TODAY`         |
| H2 card title    | 20px, 700                     | `Read`          |
| Body             | 16px, 500                     | descriptions    |
| Meta             | 14px, 500, muted              | `best 20 days`  |
| Button / sticker | 14px, 700, uppercase, +0.04em | `SAVE`, `BUILD` |

## 4. Shape, border, shadow

| Token                | Value                        | Use                       |
| -------------------- | ---------------------------- | ------------------------- |
| `--border-width`     | `3px` (`2px` on small items) | Every outline, ink colour |
| `--radius-base`      | `10px`                       | Cards, buttons, inputs    |
| `--radius-pill`      | `999px`                      | Stickers, progress bars   |
| `--shadow-brutal-sm` | `2px 2px 0 0 ink`            | Stickers, cells           |
| `--shadow-brutal`    | `4px 4px 0 0 ink`            | Buttons, inputs, cards    |
| `--shadow-brutal-lg` | `8px 8px 0 0 ink`            | Modals, hovered cards     |
| `--shadow-primary`   | `6px 6px 0 0 primary`        | Hero block offset layer   |
| `--shadow-secondary` | `6px 6px 0 0 secondary`      | Break hero offset layer   |

Signature detail: the page title and featured cards use a **double offset**: ink shadow plus a
colour shadow further out (`4px 4px 0 ink, 8px 8px 0 primary`), which makes the two brand colours
visible even on neutral screens.

## 5. Spacing and layout

- 4px base scale (Tailwind default): 4, 8, 12, 16, 24, 32, 48.
- Content max width 1120px, 16px side gutter on mobile, 24px on desktop.
- Card padding 20px; gap between cards 24px (room for the 4px shadow plus hover lift).
- Breakpoint `md` (768px): dashboard goes from 1 to 2 columns.

## 6. Interaction states

| State          | Treatment                                                         |
| -------------- | ----------------------------------------------------------------- |
| Rest           | border + `shadow-brutal`                                          |
| Hover          | `translate(-2px,-2px)` + `shadow-brutal-lg`; stickers wiggle once |
| Active (press) | `translate(4px,4px)` + shadow none                                |
| Focus-visible  | 3px `--color-accent` outline, 3px offset                          |
| Disabled       | 50% opacity, no shadow, no transform, `cursor-not-allowed`        |
| Loading        | label becomes "Saving...", button disabled, stripe shimmer        |
| Error (input)  | danger border, message below, `aria-invalid`, one short shake     |

## 7. Motion catalogue

All durations are short, all use `transform`/`opacity`, all are removed under
`prefers-reduced-motion: reduce`.

| Name        | Trigger                        | Animation                                                          | Duration   |
| ----------- | ------------------------------ | ------------------------------------------------------------------ | ---------- |
| `rise`      | List/card mounts               | `translateY(14px) -> 0`, staggered 60ms per card (opacity stays 1) | 360ms      |
| `press`     | Any button                     | translate to shadow + shadow 0                                     | 90ms       |
| `pop`       | Mark done                      | scale `1 -> 1.12 -> 1` with overshoot on the button                | 320ms      |
| `burst`     | Mark done                      | 10 small ink-bordered squares fly out in brand colours and fade    | 600ms      |
| `tick`      | Streak number changes          | old number slides up and out, new one slides in from below         | 260ms      |
| `fill`      | Week cell becomes done         | scale `0.4 -> 1` with overshoot                                    | 280ms      |
| `shake`     | Relapse confirmed / form error | `translateX` ±6px three times                                      | 360ms      |
| `countdown` | Relapse confirmed              | clean counter counts down to 0 (rAF, ~500ms)                       | 500ms      |
| `bar`       | Progress bar mounts or changes | `scaleX(0 -> value)` from the left                                 | 700ms      |
| `toast-in`  | Toast appears                  | slide in from right + slight rotate                                | 240ms      |
| `modal-in`  | Modal opens                    | `scale(.94) -> 1` + backdrop fade                                  | 200ms      |
| `marquee`   | Auth page / app header strip   | slogan strip scrolls continuously                                  | 28s linear |
| `wiggle`    | Sticker hover                  | rotate `-3deg -> 3deg -> -3deg`                                    | 400ms      |

Implementation: keyframes live in `index.css`; components opt in with a class. `burst` and
`countdown` are ~30 lines of plain TS in one small hook, no library.

## 8. Component inventory (atomic design)

| Level     | Components                                                                                                                              |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Atoms     | Button (primary / secondary / danger / ghost), Input, Textarea, Select, Label, Sticker (badge), Card, Checkbox, Spinner                 |
| Molecules | FormField, StreakCounter (with `tick`), DayCell, HabitTypeSticker, WeekStrip, ProgressBar, Toast, EmptyState, SegmentedControl, Marquee |
| Organisms | Navbar, HabitCard, HabitForm, GoalCard, GoalForm, WeeklyStatsTable, HabitHistoryGrid, Modal, ConfirmDialog, ToastViewport, Burst        |
| Templates | AuthLayout, AppLayout                                                                                                                   |
| Pages     | LoginPage, RegisterPage, DashboardPage, HabitDetailPage, GoalsPage                                                                      |

Button variants:

| Variant   | Background             | Use                               |
| --------- | ---------------------- | --------------------------------- |
| primary   | `--color-primary`      | Main action on a screen           |
| secondary | `--color-secondary`    | Second action, break-habit action |
| neutral   | `--color-surface`      | Cancel, edit                      |
| danger    | `--color-danger`       | Delete, confirm relapse           |
| ghost     | transparent, no shadow | Navbar links                      |
