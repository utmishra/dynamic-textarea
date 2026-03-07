"use client"

import * as React from "react"
import { Plus, ArrowUp, Paperclip, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

const MAX_HEIGHT = 200
const LINE_HEIGHT = 24

interface CanvasMeasureTextareaProps {
  placeholder?: string
  onSubmit?: (value: string, files: File[]) => void
  disabled?: boolean
  className?: string
  maxHeight?: number
}

/**
 * Approach 3: Canvas measureText
 *
 * Uses the Canvas 2D API to measure the pixel width of the current text
 * without touching the DOM at all. Each line (split by \n) is measured
 * individually. If any line's width exceeds the available inline space
 * (container width minus buttons/gaps/padding), the component switches
 * to multi-line mode.
 *
 * This approach avoids DOM reflows entirely for the overflow decision.
 * The visible textarea height is still adjusted via scrollHeight after
 * the layout mode is determined.
 *
 * Trade-off: must replicate the exact font used by the textarea into
 * the canvas context, and explicit \n line breaks must be handled manually.
 */
export function CanvasMeasureTextarea({
  placeholder = "Type a message...",
  onSubmit,
  disabled = false,
  className,
  maxHeight = MAX_HEIGHT,
}: CanvasMeasureTextareaProps) {
  const [value, setValue] = React.useState("")
  const [files, setFiles] = React.useState<File[]>([])
  const [isMultiline, setIsMultiline] = React.useState(false)
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const containerRef = React.useRef<HTMLDivElement>(null)
  const canvasCtxRef = React.useRef<CanvasRenderingContext2D | null>(null)
  const cursorPosRef = React.useRef<number>(0)

  // Lazily create a reusable canvas context
  const getCtx = React.useCallback(() => {
    if (!canvasCtxRef.current) {
      const canvas = document.createElement("canvas")
      canvasCtxRef.current = canvas.getContext("2d")
    }
    return canvasCtxRef.current!
  }, [])

  // Get the font string from the textarea's computed styles
  const getFont = React.useCallback(() => {
    const ta = textareaRef.current
    if (!ta) return "14px sans-serif"
    const cs = window.getComputedStyle(ta)
    return `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
  }, [])

  // Calculate available inline width (between the two buttons)
  const getInlineWidth = React.useCallback(() => {
    const container = containerRef.current
    if (!container) return 400
    // container - 2 buttons(32px) - 2 gaps(8px) - padding(16px)
    return container.clientWidth - 32 - 32 - 8 - 8 - 16
  }, [])

  // Measure whether any line of text exceeds the inline width
  const measureOverflow = React.useCallback(
    (text: string): boolean => {
      if (!text) return false
      const ctx = getCtx()
      ctx.font = getFont()
      const availableWidth = getInlineWidth()

      // Split by explicit newlines and check each line
      const lines = text.split("\n")
      for (const line of lines) {
        if (lines.length > 1) return true // explicit newline = multiline
        const metrics = ctx.measureText(line)
        const textWidth =
          (metrics.actualBoundingBoxLeft ?? 0) +
          (metrics.actualBoundingBoxRight ?? 0) || metrics.width
        if (textWidth > availableWidth) return true
      }
      return false
    },
    [getCtx, getFont, getInlineWidth]
  )

  // Adjust the visible textarea height after mode is determined
  const adjustHeight = React.useCallback(() => {
    const ta = textareaRef.current
    if (!ta) return
    ta.style.height = "auto"
    if (isMultiline) {
      const clamped = Math.min(ta.scrollHeight, maxHeight)
      ta.style.height = `${clamped}px`
      ta.style.overflowY = ta.scrollHeight > maxHeight ? "auto" : "hidden"
    } else {
      ta.style.height = `${LINE_HEIGHT + 2}px`
      ta.style.overflowY = "hidden"
    }
  }, [isMultiline, maxHeight])

  // Detect overflow on every value change
  React.useEffect(() => {
    const multiline = measureOverflow(value)
    setIsMultiline(multiline)
  }, [value, measureOverflow])

  // Re-check on resize
  React.useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const ro = new ResizeObserver(() => {
      const multiline = measureOverflow(value)
      setIsMultiline(multiline)
    })
    ro.observe(container)
    return () => ro.disconnect()
  }, [value, measureOverflow])

  // Adjust height after mode change + restore focus
  React.useEffect(() => {
    requestAnimationFrame(() => {
      adjustHeight()
      const ta = textareaRef.current
      if (!ta) return
      ta.focus()
      const pos = cursorPosRef.current
      ta.setSelectionRange(pos, pos)
    })
  }, [isMultiline, adjustHeight])

  React.useEffect(() => {
    adjustHeight()
  }, [value, adjustHeight])

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value)
    cursorPosRef.current = e.target.selectionStart ?? e.target.value.length
  }

  const handleSubmit = React.useCallback(() => {
    if ((!value.trim() && files.length === 0) || disabled) return
    onSubmit?.(value, files)
    setValue("")
    setFiles([])
    setIsMultiline(false)
    cursorPosRef.current = 0
    if (textareaRef.current) textareaRef.current.style.height = "auto"
  }, [value, files, disabled, onSubmit])

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault()
        handleSubmit()
      }
    },
    [handleSubmit]
  )

  const handleFileClick = () => fileInputRef.current?.click()

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || [])
    if (selected.length > 0) setFiles((prev) => [...prev, ...selected])
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const hasContent = value.trim().length > 0 || files.length > 0

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative flex w-full flex-col rounded-2xl border border-border bg-card shadow-sm transition-shadow focus-within:shadow-md focus-within:border-ring/50",
        disabled && "opacity-50 cursor-not-allowed",
        className
      )}
    >
      {/* File previews */}
      {files.length > 0 && (
        <div className="flex flex-wrap gap-2 px-3 pt-3 pb-1">
          {files.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              className="flex items-center gap-1.5 rounded-lg bg-secondary px-2.5 py-1 text-xs text-secondary-foreground"
            >
              <Paperclip className="size-3 text-muted-foreground" />
              <span className="max-w-[120px] truncate">{file.name}</span>
              <button
                type="button"
                onClick={() => removeFile(index)}
                className="ml-0.5 rounded-full p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                aria-label={`Remove ${file.name}`}
              >
                <X className="size-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        multiple
        onChange={handleFileChange}
        tabIndex={-1}
      />

      {/* Full-width textarea (multiline) */}
      {isMultiline && (
        <div className="px-3 pt-2">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            rows={1}
            className="w-full resize-none bg-transparent text-sm leading-6 text-foreground placeholder:text-muted-foreground outline-none disabled:cursor-not-allowed"
            style={{
              minHeight: `${LINE_HEIGHT + 2}px`,
              maxHeight: `${maxHeight}px`,
            }}
            aria-label="Message input"
          />
        </div>
      )}

      {/* Button row */}
      <div className="flex items-end gap-2 p-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 rounded-full text-muted-foreground hover:text-foreground hover:bg-accent"
          onClick={handleFileClick}
          disabled={disabled}
          aria-label="Attach file"
        >
          <Plus className="size-4" />
        </Button>

        {!isMultiline ? (
          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            rows={1}
            className="flex-1 resize-none bg-transparent text-sm leading-6 text-foreground placeholder:text-muted-foreground outline-none disabled:cursor-not-allowed py-1 overflow-hidden"
            style={{ height: `${LINE_HEIGHT + 2}px` }}
            aria-label="Message input"
          />
        ) : (
          <div className="flex-1" />
        )}

        <Button
          type="button"
          size="icon"
          className={cn(
            "size-8 shrink-0 rounded-full transition-all",
            hasContent
              ? "bg-foreground text-background hover:bg-foreground/90"
              : "bg-muted text-muted-foreground cursor-default"
          )}
          onClick={handleSubmit}
          disabled={disabled || !hasContent}
          aria-label="Send message"
        >
          <ArrowUp className="size-4" />
        </Button>
      </div>
    </div>
  )
}
