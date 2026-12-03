import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon'

const DISMISS_DRAG_PX = 80

export interface BottomSheetProps {
  open: boolean
  onClose: () => void
  title?: string
  showCloseButton?: boolean
  children: ReactNode
}

export function BottomSheet({
  open,
  ...rest
}: BottomSheetProps) {
  if (!open) return null
  return <BottomSheetDialog {...rest} />
}

function BottomSheetDialog({
  onClose,
  title,
  showCloseButton = false,
  children,
}: Omit<BottomSheetProps, 'open'>) {
  const titleId = useId()
  const [dragY, setDragY] = useState(0)
  const [dragging, setDragging] = useState(false)
  const startYRef = useRef<number | null>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return
    startYRef.current = e.clientY
    setDragging(true)
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (startYRef.current === null) return
    const delta = Math.max(0, e.clientY - startYRef.current)
    setDragY(delta)
  }

  const handlePointerEnd = () => {
    if (startYRef.current === null) return
    startYRef.current = null
    setDragging(false)
    if (dragY > DISMISS_DRAG_PX) {
      onClose()
    } else {
      setDragY(0)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div
        className="fixed inset-0 bg-light-on-surface/25 animate-backdrop-fade-in"
        aria-hidden="true"
        onClick={onClose}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        style={{
          transform: dragY > 0 ? `translateY(${dragY}px)` : undefined,
          transition: dragging ? 'none' : 'transform 200ms cubic-bezier(0.2, 0, 0, 1)',
        }}
        className="relative z-10 w-full max-w-[430px] max-h-[90dvh] flex flex-col bg-light-surface-container-lowest/95 backdrop-blur-md rounded-t-xl animate-sheet-slide-up pb-[max(24px,env(safe-area-inset-bottom))]"
      >
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          className="px-page-margin pt-gutter-sm pb-gutter-xs flex flex-col gap-gutter-sm shrink-0 touch-none select-none cursor-grab active:cursor-grabbing"
        >
          <div className="flex justify-center pt-gutter-xs">
            <div className="w-9 h-1 rounded-full bg-light-surface-container-highest" />
          </div>
          {title || showCloseButton ? (
            <div className="flex items-center justify-between gap-gutter-md min-h-8">
              {title ? (
                <h2
                  id={titleId}
                  className="font-headline text-headline-md text-light-on-surface"
                >
                  {title}
                </h2>
              ) : (
                <span />
              )}
              {showCloseButton ? (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="w-8 h-8 rounded-full bg-light-surface-container flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-high transition-colors duration-state-change cursor-pointer"
                >
                  <Icon name="close" size={18} />
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="overflow-y-auto px-page-margin pt-gutter-sm">{children}</div>
      </section>
    </div>,
    document.body,
  )
}
