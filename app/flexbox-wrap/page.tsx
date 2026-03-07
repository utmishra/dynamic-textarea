"use client"

import { DemoShell } from "@/components/demo-shell"
import { FlexWrapTextarea } from "@/components/flexbox-wrap-textarea"

export default function FlexboxWrapPage() {
  return (
    <DemoShell
      title="CSS Flexbox Wrap"
      approach="Approach 2 — Single textarea repositioned via CSS order"
      description="A single <textarea> element stays mounted at all times. The container uses display:flex with flex-wrap:wrap. In single-line mode the textarea has order:3 and flex:1 (sitting between buttons). In multi-line mode it switches to order:1 with flex-basis:100%, forcing it onto its own row above the buttons. Because the DOM node never unmounts, focus, cursor position, and IME state are naturally preserved with zero JavaScript workarounds."
    >
      {({ onSubmit }) => (
        <FlexWrapTextarea
          placeholder="Type here to test the flexbox-wrap approach..."
          onSubmit={onSubmit}
        />
      )}
    </DemoShell>
  )
}
