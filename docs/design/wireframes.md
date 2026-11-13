# Lo-fi Design: User Flows and Wireframes

Low-fidelity on purpose: these wireframes fix **layout, content and behaviour**, not colour or exact
spacing. Visual styling is defined separately in [design-system.md](design-system.md).

Conventions used below:

```
[ Button ]        clickable button
[x] / [ ]         toggle (done / not done)
(____________)    text input
<Select v>        dropdown
###               hard shadow (neo-brutalism "lift")
```

## 1. Sitemap

```
/login ----------+
/register -------+--> (authenticated) --> /            Dashboard (Today)
                                          /habits/:id  Habit detail
                                          /goals       Goals
```

- Unauthenticated users hitting any app route are redirected to `/login?redirect=<path>`.
- Authenticated users hitting `/login` or `/register` are redirected to `/`.

## 2. User flows

### F1. Sign up and first habit

```
Register -> (auto login) -> Dashboard (empty state)
         -> [ + New habit ] -> modal: name, type (Build / Break), start date
         -> habit appears in the matching column
```

### F2. Daily check-in (build habit)

```
Dashboard -> HabitCard "Read" -> [ ] Done today
          -> toggle becomes [x], streak +1 immediately (optimistic)
          -> week strip fills today's cell
          -> mis-click? toggle again to undo
```

### F3. Staying clean / relapse (break habit)

```
Dashboard -> HabitCard "Smoking" shows "DAY 6 CLEAN"
          -> [ I relapsed ] -> confirm dialog "Reset your clean streak?"
          -> confirm -> counter shows "DAY 0", longest streak is kept
          -> [ Undo ] in toast (deletes today's relapse log)
```

### F4. Review progress

```
Dashboard -> click habit name -> Habit detail
          -> 8-week history grid + weekly table (done / missed / rate)
          -> [ Edit ] / [ Delete ] (delete asks for confirmation)
```

### F5. Manage goals

```
Goals -> [ + New goal ] -> modal: title, linked habit <Select>, target days, deadline (optional)
      -> goal card with progress bar = current streak / target days
      -> [ Edit ] opens same modal pre-filled, [ Delete ] asks for confirmation
```

## 3. Wireframes (desktop, collapses to one column on mobile)

### 3.1 Login / Register

```
+--------------------------------------------------------------+
|                                                              |
|   HABIT SHAPER                                               |
|   Build the good. Break the bad.                             |
|                                                              |
|   +--------------------------------------------+###          |
|   |  LOG IN                                    |###          |
|   |                                            |###          |
|   |  Email                                     |###          |
|   |  (________________________________)        |###          |
|   |  Password                                  |###          |
|   |  (________________________________)        |###          |
|   |  ! inline error under the field            |###          |
|   |                                            |###          |
|   |  [        LOG IN        ]                  |###          |
|   |                                            |###          |
|   |  No account yet? Create one                |###          |
|   +--------------------------------------------+###          |
|    ############################################              |
+--------------------------------------------------------------+
```

Register is the same card with title "CREATE ACCOUNT", a "Confirm password" field and the link
"Already have an account? Log in".

### 3.2 App shell (all authenticated pages)

```
+--------------------------------------------------------------+
| HABIT SHAPER     [ Today ] [ Goals ]          you@mail  [Log out]
+--------------------------------------------------------------+
|                                                              |
|   page content                                               |
|                                                              |
+--------------------------------------------------------------+
  toasts stack bottom-right:  +----------------------+###
                              | Saved.        [Undo] |###
                              +----------------------+###
```

### 3.3 Dashboard (Today)

```
+--------------------------------------------------------------+
| TODAY  Fri, 13 Nov                         [ + New habit ]   |
|                                                              |
| BUILD                            | BREAK                     |
| ------------------------------   | ------------------------- |
| +----------------------------+## | +-----------------------+##
| | Read                 BUILD |## | | Smoking         BREAK |##
| | 12 day streak  best 20     |## | |                       |##
| | M  T  W  T  F  S  S        |## | |      DAY 6            |##
| | x  x  .  x  [ ]            |## | |      CLEAN            |##
| | 2 missed this week         |## | |   best 14 days        |##
| | [x] DONE TODAY             |## | | [ I relapsed ]        |##
| +----------------------------+## | +-----------------------+##
|                                  |                           |
| +----------------------------+## | +-----------------------+##
| | Meditate             BUILD |## | | Doomscrolling   BREAK |##
| | ...                        |## | | ...                   |##
| | [ ] MARK DONE              |## | |                       |##
| +----------------------------+## | +-----------------------+##
+--------------------------------------------------------------+
```

- Week strip: `x` done, `.` missed, `[ ]` today (pending), blank = future or before start date.
- Clicking a habit name opens the detail page.
- Empty state per column:

```
| +----------------------------+## |
| | No habits to build yet.    |## |
| | Start small: 5 minutes     |## |
| | of reading counts.         |## |
| | [ + Add build habit ]      |## |
| +----------------------------+## |
```

### 3.4 New / Edit habit modal

```
+------------------------------------------+###
| NEW HABIT                        [ Close ]###
|                                          |###
| I want to...                             |###
| [ BUILD a habit ]  [ BREAK a habit ]     |###   <- segmented choice, selected one is filled
|                                          |###
| Name                                     |###
| (______________________________)         |###
| Description (optional)                   |###
| (______________________________)         |###
| Start date                               |###
| (2026-11-13)                             |###   <- defaults to today; for BREAK: "last day you did it + 1"
|                                          |###
|            [ Cancel ]  [ Save habit ]    |###
+------------------------------------------+###
```

Type cannot be changed after creation (it changes what logs mean), so in edit mode the choice is
shown read-only.

### 3.5 Habit detail

```
+--------------------------------------------------------------+
| < Back to today                                              |
|                                                              |
| READ                                   BUILD                 |
| Since 2026-09-01                  [ Edit ]  [ Delete ]       |
|                                                              |
| +-------------+## +-------------+## +-------------+##        |
| | CURRENT     |## | LONGEST     |## | THIS WEEK   |##        |
| | 12 days     |## | 20 days     |## | 2 missed    |##        |
| +-------------+## +-------------+## +-------------+##        |
|                                                              |
| LAST 8 WEEKS                                                 |
|        M  T  W  T  F  S  S                                   |
| W38    x  x  x  .  x  x  x                                   |
| W39    x  .  x  x  x  x  x                                   |
| ...                                                          |
| W46    x  x  .  x  [ ]                                       |
|                                                              |
| WEEKLY RATE                                                  |
| Week of     Done   Missed   Rate                             |
| 10 Nov      3      1        75%  [=======   ]                |
| 03 Nov      6      1        86%  [========  ]                |
| ...                                                          |
+--------------------------------------------------------------+
```

For BREAK habits the stat cards are "CLEAN NOW / LONGEST CLEAN / RELAPSES (8 WEEKS)", the grid marks
relapse days, and the weekly table shows relapses per week.

### 3.6 Goals

```
+--------------------------------------------------------------+
| GOALS                                        [ + New goal ]  |
|                                                              |
| +------------------------------------------+##               |
| | 30-day reading streak           BUILD    |##               |
| | Linked to: Read                          |##               |
| | [===========          ] 12 / 30 days     |##               |
| | Deadline: 2026-12-31                     |##               |
| |                    [ Edit ]  [ Delete ]  |##               |
| +------------------------------------------+##               |
|                                                              |
| +------------------------------------------+##               |
| | Smoke-free for 90 days          BREAK    |##               |
| | Linked to: Smoking                       |##               |
| | [===                  ] 6 / 90 days      |##               |
| |                    [ Edit ]  [ Delete ]  |##               |
| +------------------------------------------+##               |
+--------------------------------------------------------------+
```

- A goal reaching 100% shows an "ACHIEVED" badge.
- If the user has no habits yet, "New goal" shows: "Create a habit first, goals are linked to one."

### 3.7 Goal modal

```
+------------------------------------------+###
| NEW GOAL                         [ Close ]###
| Title                                    |###
| (______________________________)         |###
| Linked habit                             |###
| <Read (build)                        v>  |###
| Target streak (days)                     |###
| (30)                                     |###
| Deadline (optional)                      |###
| (__________)                             |###
|            [ Cancel ]  [ Save goal ]     |###
+------------------------------------------+###
```

### 3.8 Confirm dialog (delete / relapse)

```
+--------------------------------------+###
| Reset your clean streak?             |###
| Your current streak (6 days) will    |###
| go back to 0. Your best is kept.     |###
|                                      |###
|        [ Cancel ]  [ Yes, reset ]    |###
+--------------------------------------+###
```

## 4. UX rules

- Every destructive action (delete habit, delete goal, relapse) needs confirmation; relapse also
  offers Undo in the toast.
- Daily toggles are optimistic: UI updates instantly, rolls back with an error toast if the API fails.
- Forms validate inline on blur and on submit, using the same rules as the API.
- Loading shows a skeleton block, never a blank page. Errors show a retry button.
- Text labels instead of icons; every interactive element has a visible focus state.
- Mobile (< 768px): columns stack (Build first, then Break), navbar wraps, modals go full width.
