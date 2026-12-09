import ControlButton from './ControlButton.jsx'
import VolumeKnob from './VolumeKnob.jsx'

function LeftControls({ actions, powerOff, state, tick, toggleDimmer, knobRotation, turnKnob }) {
  return (
    <>
      <ControlButton action={actions.src} label="Source and power" longAction={powerOff} position={{ left: 64, top: 72, width: 78, height: 28 }} red tick={tick}>
        SRC
      </ControlButton>
      <div className="a sm" style={{ left: 66, top: 103, color: '#ff5a4c' }}>OFF</div>
      <div className="a redl" style={{ left: 84, top: 110, width: 46 }} />
      <ControlButton action={actions.ipod} label="iPod / sound retriever" position={{ left: 70, top: 122, width: 68, height: 26 }} red tick={tick}>
        <i>iPod</i>
      </ControlButton>
      <div className='shape-shad'>
       <ControlButton shape="poly" action={actions.band} label="Band and equalizer" position={{ left: 64, top: 172, width: 76, height: 26 }} red tick={tick}>
        EQ
      </ControlButton>
 
      </div>
      
      <VolumeKnob
        mute={state.mute}
        onClick={actions.knob}
        onTurn={turnKnob}
        rotation={knobRotation}
        tick={tick}
      />

      <ControlButton action={actions.search} label="Open track list" position={{ left: 240, top: 80, width: 44, height: 25, zIndex: 6 }} red tick={tick}>
        <svg height="16" viewBox="0 0 16 16" width="16" fill="none" stroke="#ff5a4c" strokeWidth="2">
          <circle cx="6.5" cy="6.5" r="4.5" /><path d="M10 10l5 5" strokeLinecap="round" />
        </svg>
      </ControlButton>
      <ControlButton action={actions.doff} label="Display off" position={{ left: 262, top: 126, width: 32, height: 20, zIndex: 1 }} red tick={tick}>
        —
      </ControlButton>
      <div className="a sm" style={{ left: 298, top: 131 }}>DISP OFF</div>
      <ControlButton action={actions.back} label="Back and dimmer" longAction={toggleDimmer} position={{ left: 262, top: 165, width: 32, height: 20, zIndex: 1 }} red tick={tick}>
        <svg height="12" viewBox="0 0 14 12" width="14" fill="none" stroke="#ff5a4c" strokeLinecap="round" strokeWidth="2">
          <path d="M12 1v3a3 3 0 0 1-3 3H2M5 3L2 7l3 3" />
        </svg>
      </ControlButton>
      <div className="a sm" style={{ left: 298, top: 166 }}>DIMMER</div>
    </>
  )
}

export default LeftControls
