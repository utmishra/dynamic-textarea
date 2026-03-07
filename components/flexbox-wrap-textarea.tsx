"use client"

import * as React from "react"
import { Plus, ArrowUp, Paperclip, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

const MAX_HEIGHT = 200
const LINE_HEIGHT = 24

interface FlexWrapTextareaProps {
  placeholder?: string
  onSubmit?: (value: string, files: File[]) => void
  disabled?: boolean
  className?: string
  maxHeight?: number
}

/**
 * Approach 2: CSS Flexbox Wrap
 *
 * A single <textarea> is always mounted. The container uses flex-wrap.
 * When content is single-line, the textarea has order:1 (between buttons).
 * When multiline, the textarea gets flex-basis:100% which forces it onto
 * its own row, and order:-1 pushes it above the buttons.
 *
 * Because the textarea is never unmounted, focus and cursor position
 * are naturally preserved — no ref swapping, no requestAnimationFrame hacks.
 *
 * Overflow detection: we still need JS to know when to flip the class.
 * Here we use a ResizeObserver on the textarea itself — when its
 * scrollHeight exceeds the single-line height, we toggle the mode.
 */
export function FlexWrapTextarea({
  placeholder = "Type a message...",
  onSubmit,
  disabled = false,
  className,
  maxHeight = MAX_HEIGHT,
}: FlexWrapTextareaProps) {
  const [value, setValue] = React.useState("")
  const [files, setFiles] = React.useState<File[]>([])
  const [isMultiline, setIsMultiline] = React.useState(false)
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  // Adjust height and detect overflow from the single always-mounted textarea
  const adjustAndDetect = React.useCallback(() => {
    const ta = textareaRef.current
    if (!ta) return

    // Temporarily force single-line height to get true scrollHeight
    ta.style.height = "auto"
    const scrollHeight = ta.scrollHeight
    const singleLine = LINE_HEIGHT + 2

    const multiline = scrollHeight > singleLine + 2 // small tolerance
    setIsMultiline(multiline)

    if (multiline) {
      const clamped = Math.min(scrollHeight, maxHeight)
      ta.style.height = `${clamped}px`
      ta.style.overflowY = scrollHeight > maxHeight ? "auto" : "hidden"
    } else {
      ta.style.height = `${singleLine}px`
      ta.style.overflowY = "hidden"
    }
  }, [maxHeight])

  React.useEffect(() => {
    adjustAndDetect()
  }, [value, adjustAndDetect])

  const handleSubmit = React.useCallback(() => {
    if ((!value.trim() && files.length === 0) || disabled) return
    onSubmit?.(value, files)
    setValue("")
    setFiles([])
    setIsMultiline(false)
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"
    }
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

      {/*
        The flex-wrap container:
        - Items: [plus btn order:2] [textarea order:1 or order:-1] [submit btn order:3]
        - Single-line: textarea order:2 sits between buttons, flex-basis:auto
        - Multi-line:  textarea order:-1 with flex-basis:100% forces its own row above
      */}
      <div className="flex flex-wrap items-end gap-x-2 p-2">
        {/* Plus button — always order-2 (second in row) */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="order-2 size-8 shrink-0 rounded-full text-muted-foreground hover:text-foreground hover:bg-accent"
          onClick={handleFileClick}
          disabled={disabled}
          aria-label="Attach file"
        >
          <Plus className="size-4" />
        </Button>

        {/* Textarea — single element, repositioned via order and flex-basis */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          rows={1}
          className={cn(
            "min-w-0 resize-none bg-transparent text-sm leading-6 text-foreground placeholder:text-muted-foreground outline-none disabled:cursor-not-allowed",
            isMultiline
              ? "order-1 basis-full px-1 pb-1"   // own row above buttons
              : "order-3 flex-1 py-1 overflow-hidden" // inline between buttons
          )}
          style={{
            maxHeight: isMultiline ? `${maxHeight}px` : undefined,
          }}
          aria-label="Message input"
        />

        {/* Submit button — always order-4 (last in row) */}
        <Button
          type="button"
          size="icon"
          className={cn(
            "order-4 size-8 shrink-0 rounded-full transition-all",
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

        {/* Invisible spacer — pushes submit button right when multiline */}
        {isMultiline && (
          <div className="order-3 flex-1" aria-hidden />
        )}
      </div>
    </div>
  )
}
