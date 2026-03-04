# Dynamic Expandable Input Component — Design Specification

## 1. Overview

A composable, single-row input bar that grows vertically upward as the user types,
keeping action buttons pinned to the bottom-left and bottom-right at all times.
Visually it resembles a chat composer (e.g. iMessage, Slack) but is generic enough
for any form surface.

---

## 2. Anatomy

```
┌──────────────────────────────────────────────────────────────────────┐
│  [+]   [  textarea — single line until content overflows  ]   [▶]   │
└──────────────────────────────────────────────────────────────────────┘
```

When content grows beyond one line:

```
┌──────────────────────────────────────────────────────────────────────┐
│         │  line 1 of user text                              │         │
│         │  line 2 of user text                              │         │
│  [+]   [  line 3 of user text (bottom of textarea)        ]   [▶]   │
└──────────────────────────────────────────────────────────────────────┘
   ↑                                                             ↑
 pinned                                                        pinned
```

Buttons never move. The container grows upward (achieved via flex-column-reverse
or absolute bottom-anchoring — see §6).

---

## 3. Component Parts

| Part              | Role                                                              |
|-------------------|-------------------------------------------------------------------|
| **Root container**| Wraps the whole bar; its height is the source of truth           |
| **Left slot**     | Fixed-width cell holding the Plus button (and optional extras)   |
| **Textarea**      | Auto-resizing content region; flex-grows horizontally             |
| **Right slot**    | Fixed-width cell holding the Submit button (and optional extras)  |
| **Plus button**   | Opens a file/attachment picker; always bottom-aligned            |
| **Submit button** | Submits the form; always bottom-aligned; disabled when empty     |

---

## 4. Visual Design

### 4.1 Dimensions & Spacing

| Token                   | Value         | Notes                                    |
|-------------------------|---------------|------------------------------------------|
| `--bar-padding-x`       | `12px`        | Left/right inner padding of root         |
| `--bar-padding-y`       | `8px`         | Top/bottom inner padding of root         |
| `--gap`                 | `8px`         | Space between left-slot, textarea, right-slot |
| `--btn-size`            | `36px`        | Width & height of both buttons (square)  |
| `--btn-radius`          | `50%`         | Circular buttons                         |
| `--textarea-min-height` | `36px`        | Collapsed (one-line) height              |
| `--textarea-max-height` | `200px`       | Cap before internal scroll activates     |
| `--bar-radius`          | `24px`        | Pill-shaped root container               |
| `--bar-border`          | `1px solid`   | Subtle outline                           |

### 4.2 Color Tokens

| Token                    | Light mode        | Dark mode         |
|--------------------------|-------------------|-------------------|
| `--color-bg`             | `#ffffff`         | `#1e1e1e`         |
| `--color-border`         | `#d1d5db`         | `#3f3f46`         |
| `--color-border-focus`   | `#6366f1`         | `#818cf8`         |
| `--color-text`           | `#111827`         | `#f4f4f5`         |
| `--color-placeholder`    | `#9ca3af`         | `#71717a`         |
| `--color-btn-plus-bg`    | `transparent`     | `transparent`     |
| `--color-btn-plus-icon`  | `#6b7280`         | `#a1a1aa`         |
| `--color-btn-submit-bg`  | `#6366f1`         | `#818cf8`         |
| `--color-btn-submit-icon`| `#ffffff`         | `#ffffff`         |
| `--color-btn-disabled-bg`| `#e5e7eb`         | `#3f3f46`         |

### 4.3 Typography

- **Font family**: inherit from body (system-ui / sans-serif preferred)
- **Font size**: `14px` (0.875rem)
- **Line height**: `20px` — used as the baseline unit for height calculations
- **Textarea resize**: `none` (CSS `resize: none`)

### 4.4 Focus Ring

When the textarea has focus the root container receives a class `is-focused`:
- Border color → `--color-border-focus`
- Box shadow → `0 0 0 3px rgba(99, 102, 241, 0.20)`
- Transition → `border-color 150ms ease, box-shadow 150ms ease`

---

## 5. Layout Model

The root container uses **flexbox** in the **row** direction:

```
root  { display: flex; flex-direction: row; align-items: flex-end; }
left  { flex: 0 0 auto; align-self: flex-end; }
mid   { flex: 1 1 auto; }          /* textarea wrapper */
right { flex: 0 0 auto; align-self: flex-end; }
```

`align-items: flex-end` on the root means all children sit on the **bottom baseline**
of the container. As the textarea grows, the root grows upward (its bottom edge is
fixed by document flow / position context), so the buttons stay anchored to the
bottom naturally without any JavaScript position logic.

> **Important**: The page layout must ensure the root container's **bottom edge is
> stable**. In a fixed chat bar at the bottom of the viewport, this happens
> automatically. In a mid-page form, use `margin-top: auto` on the bar inside a
> flex column so it is bottom-anchored.

---

## 6. Resize Behavior

### 6.1 Trigger

Resize fires on every `input` event of the `<textarea>`.

### 6.2 Algorithm (JavaScript)

```
function autoResize(textarea) {
  // 1. Collapse to natural minimum so scrollHeight re-computes correctly.
  textarea.style.height = 'auto';

  // 2. Clamp to [minHeight, maxHeight].
  const next = Math.min(
    Math.max(textarea.scrollHeight, MIN_HEIGHT),
    MAX_HEIGHT
  );

  // 3. Apply.
  textarea.style.height = next + 'px';

  // 4. Enable internal scroll only when capped.
  textarea.style.overflowY = next >= MAX_HEIGHT ? 'auto' : 'hidden';
}
```

### 6.3 Height constants

```
const LINE_HEIGHT  = 20;   // px — must match CSS
const PADDING_TB   = 16;   // px — combined top+bottom padding inside textarea
const MIN_HEIGHT   = LINE_HEIGHT + PADDING_TB;  // = 36px (one line)
const MAX_HEIGHT   = 200;  // px — ~9 lines
```

### 6.4 Edge cases

| Scenario                                  | Behavior                                              |
|-------------------------------------------|-------------------------------------------------------|
| User pastes 500 lines of text             | Textarea capped at `MAX_HEIGHT`; internal scroll on   |
| User deletes all content                  | Textarea collapses back to `MIN_HEIGHT`               |
| User presses Enter at max height          | Scroll follows cursor inside textarea                 |
| Text cleared via `form.reset()`           | Must also call `autoResize()` manually after reset    |
| Window resize changes available width     | No height change needed; textarea re-flows naturally  |

### 6.5 Animation

Height changes are **not** CSS-transitioned by default (it causes janky jumps mid-
keystroke). If a subtle animation is desired, apply only when the height *decreases*:

```css
.input-textarea.is-shrinking {
  transition: height 120ms ease-out;
}
```

Toggle `is-shrinking` in JS by comparing old vs. new height before applying.

---

## 7. Button Specifications

### 7.1 Plus Button (left)

| Property       | Value                                      |
|----------------|--------------------------------------------|
| Element        | `<button type="button">`                   |
| Icon           | `+` (Unicode U+002B) or SVG paperclip/plus |
| Size           | `36 × 36px`                               |
| Shape          | Circle (`border-radius: 50%`)              |
| Background     | Transparent                                |
| Hover state    | Background `rgba(0,0,0,0.06)` + scale 1.05|
| Active state   | Scale 0.95                                 |
| Action         | Triggers `<input type="file">` click       |
| Aria           | `aria-label="Attach file"`                 |
| Position       | `align-self: flex-end` (stays at bottom)   |

Accepted file types should be configurable via a prop/attribute (e.g.
`data-accept="image/*,.pdf"`). The hidden file input is a sibling of the root
outside the visible flow.

### 7.2 Submit Button (right)

| Property       | Value                                           |
|----------------|-------------------------------------------------|
| Element        | `<button type="submit">` or `type="button"`     |
| Icon           | Right-pointing arrow SVG (or ▶ unicode)         |
| Size           | `36 × 36px`                                    |
| Shape          | Circle                                          |
| Background     | `--color-btn-submit-bg` (indigo)               |
| Disabled state | Background `--color-btn-disabled-bg`; opacity 0.5; cursor not-allowed |
| Enabled when   | Textarea has ≥ 1 non-whitespace character, OR ≥ 1 file attached |
| Hover (enabled)| Brightness 110%; scale 1.05                    |
| Active (enabled)| Scale 0.95                                    |
| Aria           | `aria-label="Submit"`                          |
| Position       | `align-self: flex-end`                         |
| Keyboard       | Enter in textarea (without Shift) triggers submit |

---

## 8. Keyboard & Interaction Model

| Key                     | Behavior                                              |
|-------------------------|-------------------------------------------------------|
| `Enter`                 | Submit form (same as clicking Submit button)          |
| `Shift + Enter`         | Insert newline; textarea expands                      |
| `Tab`                   | Move focus: textarea → Submit → Plus → (back)        |
| `Escape`                | Clear textarea content and collapse to single line    |
| `Ctrl/Cmd + Enter`      | Alternative submit (configurable)                     |

---

## 9. Accessibility

- Root container: `role="group"` with `aria-label="Message composer"` (or
  equivalent for the app context).
- Textarea: has a visible or SR-only `<label>` associated via `for`/`id`.
- Textarea: `aria-multiline="true"` (inherent on `<textarea>` but explicit is fine).
- Submit button: `aria-disabled="true"` when in disabled state (prefer this over
  the HTML `disabled` attribute so focus remains reachable for screen readers).
- File upload: announces selected filename in an `aria-live="polite"` region.
- Focus ring: never suppressed — only styled (use `:focus-visible`).

---

## 10. Responsive Behavior

| Breakpoint        | Changes                                                         |
|-------------------|-----------------------------------------------------------------|
| `>= 640px`        | Default layout as described above                              |
| `< 640px`         | Root `border-radius` reduced to `16px`; padding-x → `8px`     |
| `< 400px`         | Button size reduced to `32px`; font-size → `13px`             |

The component is `width: 100%` and fits inside whatever container it is placed in.
Min-width of `240px` prevents impractical squishing.

---

## 11. State Machine

```
                 ┌─────────────┐
                 │   IDLE      │  (empty, collapsed, submit disabled)
                 └──────┬──────┘
                        │ user types / pastes
                        ▼
                 ┌─────────────┐
                 │  COMPOSING  │  (content present, submit enabled, may be expanded)
                 └──┬──────┬───┘
          submit ───┘      └─── escape / clear
                 │               │
                 ▼               ▼
          ┌──────────┐    ┌─────────────┐
          │SUBMITTING│    │    IDLE     │
          └──────────┘    └─────────────┘
                │
       success/error
                │
                ▼
          ┌─────────────┐
          │    IDLE     │  (textarea cleared, height reset)
          └─────────────┘
```

---

## 12. API / Props (framework-agnostic)

| Attribute / Prop       | Type       | Default          | Description                            |
|------------------------|------------|------------------|----------------------------------------|
| `placeholder`          | `string`   | `"Type a message…"` | Textarea placeholder text           |
| `max-height`           | `number`   | `200`            | px cap before internal scroll          |
| `accept`               | `string`   | `"*"`            | File types for the plus button         |
| `submit-on-enter`      | `boolean`  | `true`           | Enter key submits; Shift+Enter newline |
| `disabled`             | `boolean`  | `false`          | Disables the whole component           |
| `value`                | `string`   | `""`             | Controlled value                       |

Events emitted:

| Event            | Payload                              |
|------------------|--------------------------------------|
| `submit`         | `{ value: string, files: FileList }` |
| `change`         | `{ value: string }`                  |
| `file-select`    | `{ files: FileList }`                |

---

## 13. Implementation Notes

- **No external dependencies** required for the core component.
- The `autoResize` function should be called once on mount to handle pre-filled values.
- For SSR frameworks, avoid reading `scrollHeight` during server-side rendering;
  gate behind a `typeof window !== 'undefined'` guard.
- `box-sizing: border-box` must be set on the textarea for the height math to work
  correctly when vertical padding is applied.
- If the component is hidden (`display: none`) and then shown, call `autoResize()`
  again as `scrollHeight` returns `0` while hidden.
- To support RTL locales: use `margin-inline-start`/`end` instead of `left`/`right`
  for slot spacing; icon directionality follows `dir` attribute automatically for
  Unicode arrows but may need to be flipped for SVG icons.
