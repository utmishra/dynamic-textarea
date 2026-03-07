import Link from "next/link"

const approaches = [
  {
    id: "ghost",
    title: "Ghost Element",
    label: "Approach 1",
    description:
      "A hidden off-screen textarea mirrors the inline width and measures scrollHeight to detect overflow. Deterministic and avoids the measurement loop entirely.",
    pros: ["Deterministic measurement", "Cross-browser", "Stable ref"],
    cons: ["Extra hidden DOM element", "Manual width sync"],
  },
  {
    id: "flexbox-wrap",
    title: "CSS Flexbox Wrap",
    label: "Approach 2",
    description:
      "A single textarea stays mounted at all times. CSS flex-wrap and order properties reposition it between rows, avoiding unmount/remount and preserving focus.",
    pros: ["No unmount cycle", "Focus preserved", "Pure CSS layout shift"],
    cons: ["Needs JS for overflow detection", "Order tricks can be subtle"],
  },
  {
    id: "canvas-measure",
    title: "Canvas measureText",
    label: "Approach 3",
    description:
      "Uses the Canvas 2D API to measure rendered text width off-DOM. Compares measured width against available inline space to detect wrapping without causing reflows.",
    pros: ["No DOM reflows", "Works off-screen", "Fast measurement"],
    cons: ["Must handle line breaks manually", "Font matching required"],
  },
  {
    id: "field-sizing",
    title: "CSS field-sizing",
    label: "Approach 4",
    description:
      "Uses the experimental CSS field-sizing: content property to let the browser handle auto-sizing natively. Zero JavaScript measurement needed, with a ghost fallback.",
    pros: ["Zero JS measurement", "Native browser behavior", "Simplest code"],
    cons: ["Chromium-only (123+)", "Requires fallback for other browsers"],
  },
]

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-background font-sans">
      <header className="flex items-center justify-center border-b border-border px-6 py-6">
        <div className="flex flex-col items-center gap-1">
          <h1 className="text-lg font-semibold tracking-tight text-foreground">
            Dynamic Textarea
          </h1>
          <p className="text-xs text-muted-foreground">
            Four approaches to the single-line / multi-line layout problem
          </p>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center px-4 py-10">
        <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-2">
          {approaches.map((a) => (
            <Link
              key={a.id}
              href={`/${a.id}`}
              className="group flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 transition-all hover:border-ring/50 hover:shadow-md"
            >
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-secondary px-2 py-0.5 text-[10px] font-medium text-secondary-foreground">
                  {a.label}
                </span>
                <h2 className="text-sm font-semibold text-foreground">
                  {a.title}
                </h2>
              </div>

              <p className="text-xs leading-relaxed text-muted-foreground">
                {a.description}
              </p>

              <div className="mt-auto flex gap-6 border-t border-border pt-3">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-medium text-foreground">
                    Pros
                  </span>
                  {a.pros.map((p) => (
                    <span key={p} className="text-[11px] text-muted-foreground">
                      {p}
                    </span>
                  ))}
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-medium text-foreground">
                    Cons
                  </span>
                  {a.cons.map((c) => (
                    <span key={c} className="text-[11px] text-muted-foreground">
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1 text-xs text-muted-foreground transition-colors group-hover:text-foreground">
                <span>Try it</span>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  )
}
