# Ghost Textarea Implementation Guide (Standalone React)

This guide is intentionally framework-agnostic and can be applied to any React codebase (Vite, CRA, Next.js, Remix, etc.).

You do not need the original codebase or styling system to reproduce the behavior.

## Behavior Requirement

Implement deterministic switching between two layouts:
- Single-line mode: textarea appears inline between action buttons.
- Multi-line mode: textarea moves to a full-width row above the action buttons.

The switch must be based on real wrapped text height at the inline width.

## Why the Ghost Approach Works

A hidden off-screen textarea (the ghost) is always mounted and used only for measurement.

Benefits:
- Measurement does not depend on whichever visible layout is currently mounted.
- Width used for line wrapping is stable and explicit.
- You avoid layout feedback loops ("measure changes layout, layout changes measure").

## Minimal Drop-In Component (TypeScript React)

Use this as a baseline implementation. Replace button markup and CSS with your own design system.

```tsx
import * as React from "react"

type GhostSwitchTextareaProps = {
  placeholder?: string
  maxHeight?: number
  onSubmit?: (value: string) => void
}

const LINE_HEIGHT = 24
const DEFAULT_MAX_HEIGHT = 200

export function GhostSwitchTextarea({
  placeholder = "Type a message...",
  maxHeight = DEFAULT_MAX_HEIGHT,
  onSubmit,
}: GhostSwitchTextareaProps) {
  const [value, setValue] = React.useState("")
  const [isMultiline, setIsMultiline] = React.useState(false)

  const containerRef = React.useRef<HTMLDivElement>(null)
  const visibleTextareaRef = React.useRef<HTMLTextAreaElement>(null)
  const ghostRef = React.useRef<HTMLTextAreaElement>(null)
  const caretPosRef = React.useRef(0)

  const getInlineTextareaWidth = React.useCallback(() => {
    const container = containerRef.current
    if (!container) return 360

    // Measure your actual layout. This is only an example:
    // container width - left button - right button - gaps - horizontal padding
    const leftButton = 32
    const rightButton = 32
    const gaps = 16
    const horizontalPadding = 16
    return Math.max(120, container.clientWidth - leftButton - rightButton - gaps - horizontalPadding)
  }, [])

  const measureIsMultiline = React.useCallback(
    (text: string) => {
      const ghost = ghostRef.current
      if (!ghost) return false

      ghost.style.width = `${getInlineTextareaWidth()}px`
      ghost.value = text || ""
      ghost.style.height = "auto"

      const singleLineThreshold = LINE_HEIGHT + 4
      return ghost.scrollHeight > singleLineThreshold
    },
    [getInlineTextareaWidth]
  )

  const adjustVisibleHeight = React.useCallback(() => {
    const textarea = visibleTextareaRef.current
    if (!textarea) return

    textarea.style.height = "auto"
    const nextHeight = Math.min(textarea.scrollHeight, maxHeight)
    textarea.style.height = `${nextHeight}px`
    textarea.style.overflowY = textarea.scrollHeight > maxHeight ? "auto" : "hidden"
  }, [maxHeight])

  React.useEffect(() => {
    setIsMultiline(measureIsMultiline(value))
  }, [value, measureIsMultiline])

  React.useEffect(() => {
    const node = containerRef.current
    if (!node) return

    const ro = new ResizeObserver(() => {
      setIsMultiline(measureIsMultiline(value))
    })
    ro.observe(node)
    return () => ro.disconnect()
  }, [value, measureIsMultiline])

  React.useEffect(() => {
    // Restore height/focus/caret after conditional remount.
    requestAnimationFrame(() => {
      adjustVisibleHeight()
      const textarea = visibleTextareaRef.current
      if (!textarea) return
      textarea.focus()
      const pos = caretPosRef.current
      textarea.setSelectionRange(pos, pos)
    })
  }, [isMultiline, adjustVisibleHeight])

  React.useEffect(() => {
    adjustVisibleHeight()
  }, [value, adjustVisibleHeight])

  const submit = React.useCallback(() => {
    const trimmed = value.trim()
    if (!trimmed) return
    onSubmit?.(trimmed)
    setValue("")
    setIsMultiline(false)
    caretPosRef.current = 0
  }, [value, onSubmit])

  const onChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value)
    caretPosRef.current = e.target.selectionStart ?? e.target.value.length
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  const textareaBaseStyle: React.CSSProperties = {
    width: "100%",
    resize: "none",
    lineHeight: `${LINE_HEIGHT}px`,
    fontSize: 14,
    border: 0,
    outline: "none",
    background: "transparent",
    minHeight: LINE_HEIGHT + 2,
    maxHeight,
  }

  return (
    <div
      ref={containerRef}
      style={{
        border: "1px solid #d0d7de",
        borderRadius: 12,
        padding: 8,
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <textarea
        ref={ghostRef}
        aria-hidden
        tabIndex={-1}
        rows={1}
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          visibility: "hidden",
          pointerEvents: "none",
          zIndex: -1,
          padding: 0,
          border: 0,
          resize: "none",
          lineHeight: `${LINE_HEIGHT}px`,
          fontSize: 14,
        }}
      />

      {isMultiline && (
        <div style={{ padding: "0 4px" }}>
          <textarea
            ref={visibleTextareaRef}
            value={value}
            onChange={onChange}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder={placeholder}
            style={textareaBaseStyle}
          />
        </div>
      )}

      <div style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
        <button type="button" aria-label="Left action" style={{ width: 32, height: 32 }}>
          +
        </button>

        {!isMultiline ? (
          <textarea
            ref={visibleTextareaRef}
            value={value}
            onChange={onChange}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder={placeholder}
            style={textareaBaseStyle}
          />
        ) : (
          <div style={{ flex: 1 }} />
        )}

        <button type="button" onClick={submit} aria-label="Send" style={{ width: 32, height: 32 }}>
          ^
        </button>
      </div>
    </div>
  )
}
```

## Integration Steps for Any React App

1. Copy the component (or only the ghost measurement parts) into your UI module.
2. Replace inline styles and buttons with your own components.
3. Keep `LINE_HEIGHT` synchronized with your textarea CSS `line-height`.
4. Update `getInlineTextareaWidth` so it matches your actual single-line layout geometry.
5. Keep the ghost mounted permanently.
6. Keep the `ResizeObserver` effect to handle responsive layouts.

## Styling Independence Notes

- Exact colors, spacing, and typography can differ per codebase.
- Behavior stays correct as long as measurement styles match visible textarea text metrics.
- The visual structure can vary, but these invariants must remain:
  - Single-line layout has a narrower textarea width.
  - Multi-line layout has a full-width textarea row.
  - Mode switch uses ghost `scrollHeight` measured at single-line width.

## Validation Checklist

- Typing a short message keeps textarea inline.
- As soon as wrapping occurs, textarea jumps to full-width row.
- Deleting text back to one line returns to inline layout.
- Caret does not jump unexpectedly during mode switches.
- Resizing window or parent container recalculates mode correctly.

## Common Mistakes

- Measuring with full container width instead of inline width.
- Forgetting to mirror font size and line height on the ghost textarea.
- Unmounting/remounting the ghost textarea.
- Skipping caret restoration after conditional render.
