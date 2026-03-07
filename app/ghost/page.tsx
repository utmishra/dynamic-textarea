"use client"

import { DemoShell } from "@/components/demo-shell"
import { DynamicTextarea } from "@/components/dynamic-textarea"

export default function GhostPage() {
  return (
    <DemoShell
      title="Ghost Element"
      approach="Approach 1 — Off-screen measurement textarea"
      description="A permanently mounted hidden textarea mirrors the exact inline width. On every keystroke its value is updated and scrollHeight is read to determine if content exceeds one line. Because the ghost never moves or unmounts, the measurement is deterministic and breaks the chicken-and-egg cycle. The visible textarea conditionally renders in either inline or full-width position based on the result."
    >
      {({ onSubmit }) => (
        <DynamicTextarea
          placeholder="Type here to test the ghost approach..."
          onSubmit={onSubmit}
        />
      )}
    </DemoShell>
  )
}
