"use client"

import * as React from "react"
import { Plus, ArrowUp, Paperclip, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

const MAX_HEIGHT = 200
const LINE_HEIGHT = 24

interface DynamicTextareaProps {
  placeholder?: string
  onSubmit?: (value: string, files: File[]) => void
  onFileSelect?: (files: File[]) => void
  disabled?: boolean
  className?: string
  maxHeight?: number
}

function DynamicTextarea({
  placeholder = "Type a message...",
  onSubmit,
  onFileSelect,
  disabled = false,
  className,
  maxHeight = MAX_HEIGHT,
}: DynamicTextareaProps) {
  const [value, setValue] = React.useState("")
  const [files, setFiles] = React.useState<File[]>([])
  const [isMultiline, setIsMultiline] = React.useState(false)
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  const hiddenMeasureRef = React.useRef<HTMLTextAreaElement>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const containerRef = React.useRef<HTMLDivElement>(null)
  const cursorPosRef = React.useRef<number>(0)

  // Calculate the inline textarea width: container width minus
  // 2 buttons (32px each) minus gaps (8px each) minus container padding (16px)
  const getInlineTextareaWidth = React.useCallback(() => {
    const container = containerRef.current
    if (!container) return 400 // reasonable fallback
    // container inner width - 2 buttons(32px) - 2 gaps(8px) - padding(16px)
    return container.clientWidth - 32 - 32 - 8 - 8 - 16
  }, [])

  // Use a hidden offscreen textarea to measure content height.
  // The ghost is sized to match the inline textarea's actual available width,
  // so the overflow detection is accurate.
  const measure = React.useCallback(
    (text: string) => {
      const ghost = hiddenMeasureRef.current
      if (!ghost) return false
      ghost.style.width = `${getInlineTextareaWidth()}px`
      ghost.value = text
      ghost.style.height = "auto"
      const scrollHeight = ghost.scrollHeight
      const singleLineThreshold = LINE_HEIGHT + 4 // small tolerance
      return scrollHeight > singleLineThreshold
    },
    [getInlineTextareaWidth]
  )

  const adjustVisibleHeight = React.useCallback(() => {
    const textarea = textareaRef.current
    if (!textarea) return
    textarea.style.height = "auto"
    const newHeight = Math.min(textarea.scrollHeight, maxHeight)
    textarea.style.height = `${newHeight}px`
    textarea.style.overflowY = textarea.scrollHeight > maxHeight ? "auto" : "hidden"
  }, [maxHeight])

  // On every value change, measure and set mode, then adjust height
  React.useEffect(() => {
    const multiline = measure(value)
    setIsMultiline(multiline)
  }, [value, measure])

  // Re-measure on container resize (e.g. window resize)
  React.useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const ro = new ResizeObserver(() => {
      const multiline = measure(value)
      setIsMultiline(multiline)
    })
    ro.observe(container)
    return () => ro.disconnect()
  }, [value, measure])

  // After isMultiline changes (layout shift), re-measure the now-visible
  // textarea and restore focus + cursor position
  React.useEffect(() => {
    // Wait a tick for the DOM to update after conditional render
    requestAnimationFrame(() => {
      adjustVisibleHeight()
      const textarea = textareaRef.current
      if (!textarea) return
      textarea.focus()
      const pos = cursorPosRef.current
      textarea.setSelectionRange(pos, pos)
    })
  }, [isMultiline, adjustVisibleHeight])

  // Also adjust height whenever value changes (within the same mode)
  React.useEffect(() => {
    adjustVisibleHeight()
  }, [value, adjustVisibleHeight])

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

  const handleFileClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || [])
    if (selectedFiles.length > 0) {
      setFiles((prev) => [...prev, ...selectedFiles])
      onFileSelect?.(selectedFiles)
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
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
      {/* Hidden offscreen textarea used only for measurement */}
      <textarea
        ref={hiddenMeasureRef}
        aria-hidden
        tabIndex={-1}
        rows={1}
        className="pointer-events-none invisible fixed left-0 top-0 -z-50 resize-none text-sm leading-6 p-0 border-0"
      />

      {/* File attachment previews */}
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

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        multiple
        onChange={handleFileChange}
        tabIndex={-1}
      />

      {/*
        Layout modes:
        - Single line:  [+] [____textarea____] [->]   (one row)
        - Multi line:   [______textarea__________]     (full-width row above)
                        [+]                    [->]    (button row below)
      */}

      {/* Full-width textarea -- only rendered when multiline */}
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
            className={cn(
              "w-full resize-none bg-transparent text-sm leading-6 text-foreground placeholder:text-muted-foreground outline-none disabled:cursor-not-allowed",
              "scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent"
            )}
            style={{
              minHeight: `${LINE_HEIGHT + 2}px`,
              maxHeight: `${maxHeight}px`,
            }}
            aria-label="Message input"
          />
        </div>
      )}

      {/* Bottom row: buttons always here; inline textarea only when single-line */}
      <div className="flex items-end gap-2 p-2">
        {/* Plus / file-upload button */}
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
          /* Inline textarea sits between the buttons */
          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            rows={1}
            className="flex-1 resize-none bg-transparent text-sm leading-6 text-foreground placeholder:text-muted-foreground outline-none disabled:cursor-not-allowed py-1 overflow-hidden"
            style={{
              height: `${LINE_HEIGHT + 2}px`,
            }}
            aria-label="Message input"
          />
        ) : (
          /* Spacer pushes submit button to the right */
          <div className="flex-1" />
        )}

        {/* Submit button */}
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

export { DynamicTextarea }
export type { DynamicTextareaProps }
