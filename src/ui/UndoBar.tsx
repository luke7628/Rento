import { useEffect, useRef } from 'react'

export interface UndoBarProps {
  message: string
  durationMs: number
  onUndo: () => void
  onDone: () => void
  className?: string
}

export function UndoBar({
  message,
  durationMs,
  onUndo,
  onDone,
  className = '',
}: UndoBarProps) {
  const onDoneRef = useRef(onDone)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])

  useEffect(() => {
    timerRef.current = window.setTimeout(() => {
      onDoneRef.current()
    }, durationMs)

    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current)
      }
    }
  }, [message, durationMs])

  const handleUndo = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    onUndo()
  }

  return (
    <div
      role="status"
      className={`rounded-md bg-primary text-on-primary overflow-hidden ${className}`.trim()}
    >
      <div className="px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
        <span className="font-body text-body-md text-on-primary tabular-nums">
          {message}
        </span>
        <button
          type="button"
          onClick={handleUndo}
          className="font-label text-label-lg text-on-primary underline underline-offset-4 shrink-0 cursor-pointer"
        >
          Undo
        </button>
      </div>
      <div className="w-full h-0.5 bg-light-surface-container-highest/30">
        <div
          key={`${message}-${durationMs}`}
          style={{
            animation: `undo-countdown ${durationMs}ms linear forwards`,
          }}
          className="h-full w-full origin-left bg-on-primary"
        />
      </div>
    </div>
  )
}
