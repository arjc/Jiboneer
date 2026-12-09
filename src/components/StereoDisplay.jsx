function StereoDisplay({ state, canvasRef, timeRef, marquee, marqueeDuration, marqueeRef, marqueeWindowRef }) {
  return (
    <>
      <div className="a glass" />
      <div className="a logo" style={{ left: 350, top: 58 }}>Jiboneer</div>
      <div className="a sm" style={{ left: 593, top: 62, fontSize: 9, letterSpacing: '.5px', fontWeight: 700 }}>MIXTRAX</div>
      <div className="a sm" style={{ left: 672, top: 54, fontSize: 7.5, color: '#cfcfd4' }}>MVH-X179UI</div>
      <div className="a lcd">
        <div className="lcdc">
          <div id="tm" ref={timeRef} />
          <canvas aria-label="Audio spectrum analyzer" height="72" id="spec" ref={canvasRef} width="510" />
          <div id="inds">
            <span className={`ind box${state.sr ? ' on' : ''}`}>S.Rtrv</span>
            <svg className={`ind${state.rep ? ' on' : ''}`} height="12" width="15"><use href="#rep" /></svg>
            <svg className={`ind${state.shuf ? ' on' : ''}`} height="12" width="15"><use href="#shf" /></svg>
          </div>
          <div id="txw" ref={marqueeWindowRef}>
            <span
              id="tx"
              key={marquee}
              ref={marqueeRef}
              style={marqueeDuration ? { animationDuration: `${marqueeDuration}s` } : { animation: 'none' }}
            >
              {marquee}
            </span>
          </div>
        </div>
      </div>
      <div className="a gloss" />
    </>
  )
}

export default StereoDisplay
