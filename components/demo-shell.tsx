"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowLeft, Paperclip, X } from "lucide-react"

interface Message {
  id: number
  text: string
  files: string[]
}

interface DemoShellProps {
  title: string
  approach: string
  description: string
  children: (props: {
    onSubmit: (value: string, files?: File[]) => void
  }) => React.ReactNode
}

export function DemoShell({ title, approach, description, children }: DemoShellProps) {
  const [messages, setMessages] = React.useState<Message[]>([])

  const handleSubmit = (value: string, files?: File[]) => {
    setMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        text: value,
        files: files?.map((f) => f.name) ?? [],
      },
    ])
  }

  return (
    <div className="flex min-h-screen flex-col bg-background font-sans">
      <header className="sticky top-0 z-10 flex items-center gap-4 border-b border-border bg-background/80 px-6 py-3 backdrop-blur-sm">
        <Link
          href="/"
          className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          aria-label="Back to home"
        >
          <ArrowLeft className="size-4" />
        </Link>
        <div className="flex flex-col">
          <h1 className="text-sm font-semibold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="text-xs text-muted-foreground">{approach}</p>
        </div>
      </header>

      <main className="flex flex-1 flex-col">
        {/* Description banner */}
        <div className="border-b border-border bg-secondary/30 px-6 py-3">
          <p className="mx-auto max-w-2xl text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>

        {/* Messages area */}
        <div className="flex flex-1 flex-col items-center">
          <div className="flex w-full max-w-2xl flex-1 flex-col px-4">
            {messages.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 py-20">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-secondary">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-muted-foreground"
                  >
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <p className="text-sm font-medium text-foreground">
                    No messages yet
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Type below to test the textarea behavior
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3 py-6">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className="ml-auto flex max-w-[80%] flex-col gap-1"
                  >
                    {msg.files.length > 0 && (
                      <div className="flex flex-wrap justify-end gap-1">
                        {msg.files.map((name, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-xs text-secondary-foreground"
                          >
                            <Paperclip className="size-2.5 text-muted-foreground" />
                            {name}
                          </span>
                        ))}
                      </div>
                    )}
                    {msg.text && (
                      <div className="rounded-2xl rounded-br-md bg-foreground px-4 py-2.5 text-sm text-background">
                        {msg.text}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Input area */}
        <div className="sticky bottom-0 border-t border-border bg-background/80 px-4 py-3 backdrop-blur-sm">
          <div className="mx-auto w-full max-w-2xl">
            {children({ onSubmit: handleSubmit })}
            <p className="mt-2 text-center text-[11px] text-muted-foreground">
              {"Press Enter to send, Shift + Enter for a new line"}
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
