import { useEffect, useRef, type ReactNode, type CSSProperties } from 'react'
import {
  Crosshair,
  CircleDot,
  RectangleVertical,
  TriangleAlert,
  Hand,
  Pencil,
  X,
  Radio,
  Goal,
} from 'lucide-react'
import type { Action, Team } from './domain'
export const actionIcons = {
  Tiro: Crosshair,
  Gol: CircleDot,
  Espulsione: RectangleVertical,
  Occasione: TriangleAlert,
  Parata: Hand,
  Altro: Pencil,
}
export function ActionIcon({
  action,
  size = 20,
}: {
  action: Action
  size?: number
}) {
  const Icon = actionIcons[action]
  return <Icon size={size} aria-hidden="true" />
}
export function Mark() {
  return (
    <span className="mark" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  )
}
export function Badge({ team }: { team?: Team }) {
  return (
    <span
      className="crest"
      style={{ '--club': team?.color ?? '#738178' } as CSSProperties}
    >
      <Goal size={19} />
    </span>
  )
}
export function Modal({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          const rect = ref.current!.getBoundingClientRect()
          if (
            e.clientX < rect.left ||
            e.clientX > rect.right ||
            e.clientY < rect.top ||
            e.clientY > rect.bottom
          )
            close()
        }
      }}
    >
      <div className="modalhead">
        <h2>{title}</h2>
        <button className="icon" aria-label="Chiudi" onClick={close}>
          <X size={19} />
        </button>
      </div>
      <div className="modalbody">{children}</div>
    </dialog>
  )
}
export function Empty({
  title,
  children,
}: {
  title: string
  children?: ReactNode
}) {
  return (
    <div className="empty">
      <span className="emptyicon">
        <Radio size={23} />
      </span>
      <strong>{title}</strong>
      {children && <div>{children}</div>}
    </div>
  )
}
