import { useRef } from 'react'

function VolumeKnob({ mute, rotation, onTurn, onClick, tick }) {
  const knobRef = useRef(null)
  const dragRef = useRef({ angle: null, moved: 0, startedAt: 0 })

  const angleForEvent = (event) => {
    const rect = knobRef.current.getBoundingClientRect()
    return Math.atan2(
      event.clientY - rect.top - rect.height / 2,
      event.clientX - rect.left - rect.width / 2,
    ) * 180 / Math.PI
  }

  return (
    <div
      aria-label={`Volume knob${mute ? ', muted' : ''}`}
      className="a knob"
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          tick(1100)
          onClick()
        } else if (event.key === 'ArrowUp' || event.key === 'ArrowRight') onTurn(9)
        else if (event.key === 'ArrowDown' || event.key === 'ArrowLeft') onTurn(-9)
      }}
      onPointerCancel={() => { dragRef.current.angle = null }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        dragRef.current = { angle: angleForEvent(event), moved: 0, startedAt: Date.now() }
      }}
      onPointerMove={(event) => {
        const drag = dragRef.current
        if (drag.angle === null) return
        const angle = angleForEvent(event)
        let delta = angle - drag.angle
        if (delta > 180) delta -= 360
        if (delta < -180) delta += 360
        drag.angle = angle
        drag.moved += Math.abs(delta)
        onTurn(delta)
      }}
      onPointerUp={() => {
        const drag = dragRef.current
        if (drag.angle === null) return
        drag.angle = null
        if (drag.moved < 4 && Date.now() - drag.startedAt < 400) {
          tick(1100)
          onClick()
        }
      }}
      onWheel={(event) => {
        event.preventDefault()
        onTurn(event.deltaY < 0 ? 9 : -9)
      }}
      ref={knobRef}
      role="button"
      style={{ left: 122, top: 56 }}
      tabIndex={0}
    >
      <div className="a ring" />
      <div className="a metal">
        <div className="a rot" style={{ transform: `rotate(${rotation}deg)` }} />
        {/* <div className="a cap" /> */}
        <div className="a sheen" />
      </div>
    </div>
  )
}

export default VolumeKnob
