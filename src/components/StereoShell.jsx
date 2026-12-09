import LeftControls from './LeftControls.jsx'
import StereoDisplay from './StereoDisplay.jsx'
import StereoSymbols from './StereoSymbols.jsx'
import TransportControls from './TransportControls.jsx'
import UsbPorts from './UsbPorts.jsx'

function StereoShell({
  actions,
  canvasRef,
  fileInputRef,
  flash,
  knobRotation,
  marquee,
  marqueeDuration,
  marqueeRef,
  marqueeWindowRef,
  powerOff,
  scale,
  state,
  tick,
  timeRef,
  toggleDimmer,
  turnKnob,
  unitRef,
}) {
  return (
    <>
      <StereoSymbols />
      <div
        className="relative h-[240px] w-[780px] shrink-0"
        style={{ width: `${780 * scale}px`, height: `${240 * scale}px` }}
      >
        
        <div
          className={`unit-shell absolute left-0 top-0 h-[240px] w-[780px] ${!state.on ? 'off' : ''} ${state.dim ? 'dim' : ''} ${state.doff ? 'doff' : ''}`}
          ref={unitRef}
          style={{ transform: `scale(${scale})`, transformOrigin: '0 0' }}
        >
          
          <div className="a face" />
          <div className="a wedge" />

          <LeftControls
            actions={actions}
            knobRotation={knobRotation}
            powerOff={powerOff}
            state={state}
            tick={tick}
            toggleDimmer={toggleDimmer}
            turnKnob={turnKnob}
          />

          <StereoDisplay
            canvasRef={canvasRef}
            marquee={marquee}
            marqueeDuration={marqueeDuration}
            marqueeRef={marqueeRef}
            marqueeWindowRef={marqueeWindowRef}
            state={state}
            timeRef={timeRef}
          />
          
          <UsbPorts fileInputRef={fileInputRef} flash={flash} state={state} tick={tick} />
          <TransportControls actions={actions} state={state} tick={tick} />

        </div>


      </div>
    </>
  )
}

export default StereoShell
