import { useRef, useState, useEffect } from 'react'
import { Bold, Italic, Underline, Strikethrough } from 'lucide-react'

export default function RichTextEditor({ value = '', onChange }) {
  const ref = useRef(null)
  const [color, setColor] = useState('#7B61FF')
  const [showColor, setShowColor] = useState(false)

  useEffect(() => {
    if (ref.current && value !== ref.current.innerHTML) {
      ref.current.innerHTML = value || ''
    }
  }, [value])

  const exec = (cmd, arg = null) => {
    ref.current?.focus()
    document.execCommand(cmd, false, arg)
    ref.current?.dispatchEvent(new Event('input', { bubbles: true }))
  }

  const wrapHighlight = () => {
    const sel = window.getSelection()
    if (sel && sel.rangeCount && !sel.isCollapsed) {
      const range = sel.getRangeAt(0)
      const span = document.createElement('span')
      span.className = 'hl'
      span.style.background = color
      try {
        range.surroundContents(span)
      } catch {
        /* selection may not be attached to DOM */
      }
      sel.removeAllRanges()
      ref.current?.dispatchEvent(new Event('input', { bubbles: true }))
    }
  }

  return (
    <div className="overflow-hidden rounded-lg border border-zinc-800 bg-[#121215]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-zinc-800 bg-zinc-900/80 px-2 py-1">
        {[
          { cmd: 'bold', Label: Bold, tag: 'B', title: 'Bold' },
          { cmd: 'italic', Label: Italic, tag: 'I', title: 'Italic' },
          { cmd: 'underline', Label: Underline, tag: 'U', title: 'Underline' },
          { cmd: 'strikeThrough', Label: Strikethrough, tag: 'S', title: 'Strikethrough' },
        ].map(({ cmd, Label, tag, title }) => (
          <button
            key={cmd}
            type="button"
            aria-label={title}
            onMouseDown={(e) => {
              e.preventDefault()
              exec(cmd)
            }}
            className="rounded p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
            title={tag}
          >
            <Label size={13} />
          </button>
        ))}
        <div className="mx-1 h-4 w-px bg-zinc-800" />
        <div className="relative">
          <button
            type="button"
            aria-label="Text highlight color"
            onClick={() => setShowColor((v) => !v)}
            className="rounded p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
            title="Text highlight"
          >
            <span
              className="block size-3 rounded-sm border border-zinc-700"
              style={{ background: color }}
            />
          </button>
          {showColor && (
            <div className="absolute left-0 top-full z-10 mt-1 flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#18181B] p-1.5 shadow-xl anim-scale">
              {['#8B5CF6', '#10B981', '#F59E0B', '#EF4444', '#3B82F6', '#71717A'].map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Highlight color ${c}`}
                  onClick={() => { setColor(c); setShowColor(false) }}
                  className="size-4 rounded transition-transform hover:scale-110"
                  style={{ background: c }}
                />
              ))}
            </div>
          )}
        </div>
        <span className="ml-auto text-[10px] text-zinc-500">Highlight</span>
      </div>

      {/* Editable area */}
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={(e) => onChange(e.currentTarget.innerHTML)}
        onMouseUp={wrapHighlight}
        className="editor-area min-h-[90px] px-3 py-2 text-[13px] leading-relaxed text-zinc-200 outline-none"
      />
    </div>
  )
}
