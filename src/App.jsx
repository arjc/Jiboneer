/* eslint react-hooks/refs: off -- Mutable media/canvas refs are read from handlers and animation callbacks. */
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import './App.css'
import StereoShell from './components/StereoShell.jsx'

const EQ_NAMES = ['FLAT', 'POWERFUL', 'VOCAL', 'NATURAL', 'TODOROKI']
const EQ_VALUES = [[0, 0, 0], [6, -1, 3], [-2, 4, 2], [3, 0, 2], [1, 2, 3]]
const AUDIO_FILE = /\.(mp3|wav|ogg|m4a|flac|aac)$/i

function getStereoLayout() {
  const rotated = window.matchMedia('(max-width: 640px) and (orientation: portrait)').matches
  const scale = rotated
    ? Math.min(1.7, (window.innerHeight - 24) / 780, (window.innerWidth - 24) / 240)
    : Math.min(1.7, (window.innerWidth - 24) / 780)
  return { rotated, scale }
}

function App() {
  const [revision, repaint] = useReducer((value) => value + 1, 0)
  const [stereoLayout, setStereoLayout] = useState(getStereoLayout)
  const [knobRotation, setKnobRotation] = useState(0)
  const [marquee, setMarquee] = useState('')
  const [marqueeDuration, setMarqueeDuration] = useState(0)
  const unitRef = useRef(null)
  const rotationRef = useRef(0)
  const canvasRef = useRef(null)
  const timeRef = useRef(null)
  const marqueeRef = useRef(null)
  const marqueeWindowRef = useRef(null)
  const fileInputRef = useRef(null)
  const audioRef = useRef(null)
  const audioContextRef = useRef(null)
  const analyserRef = useRef(null)
  const filtersRef = useRef([])
  const audioDataRef = useRef(null)
  const stateRef = useRef({
    on: 1, vol: 40, mute: 0, shuf: 0, rep: 0, mix: 1, sr: 0,
    eqi: 0, dim: 0, doff: 0, list: 0, li: 0, src: 'USB',
  })
  const tracksRef = useRef([])
  const indexRef = useRef(-1)
  const messageRef = useRef('')
  const messageTimerRef = useRef()
  const rotationAccumulatorRef = useRef(0)
  const levelRef = useRef(Array(34).fill(0))
  const peakRef = useRef(Array(34).fill(0))

  const update = useCallback(() => repaint(), [])

  const applyVolume = useCallback(() => {
    const audio = audioRef.current
    if (audio) {
      const state = stateRef.current
      audio.volume = state.mute ? 0 : (state.vol / 40) ** 2
    }
  }, [])

  const applyEqualizer = useCallback(() => {
    const state = stateRef.current
    EQ_VALUES[state.eqi].forEach((gain, index) => {
      const filter = filtersRef.current[index]
      if (filter) filter.gain.value = gain + (index === 2 && state.sr ? 4 : 0)
    })
  }, [])

  const initializeAudio = useCallback(() => {
    if (audioContextRef.current) return
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass || !audioRef.current) return

    const context = new AudioContextClass()
    const source = context.createMediaElementSource(audioRef.current)
    const filters = [['lowshelf', 120], ['peaking', 1500], ['highshelf', 8000]].map(([type, frequency]) => {
      const filter = context.createBiquadFilter()
      filter.type = type
      filter.frequency.value = frequency
      return filter
    })
    const analyser = context.createAnalyser()
    analyser.fftSize = 2048
    analyser.smoothingTimeConstant = 0.32
    analyser.minDecibels = -50
    analyser.maxDecibels = -25
    ;[source, ...filters, analyser, context.destination].reduce((previous, next) => {
      previous.connect(next)
      return next
    })
    audioContextRef.current = context
    filtersRef.current = filters
    analyserRef.current = analyser
    audioDataRef.current = new Uint8Array(analyser.frequencyBinCount)
    applyEqualizer()
  }, [applyEqualizer])

  const tick = useCallback((frequency = 700) => {
    if (!audioContextRef.current) initializeAudio()
    const context = audioContextRef.current
    if (!context) return

    const now = context.currentTime
    const connectWithEcho = (source, directLevel) => {
      const direct = context.createGain()
      direct.gain.value = directLevel
      source.connect(direct)
      direct.connect(context.destination)

      ;[[0.038, 0.2], [0.074, 0.12], [0.112, 0.06]].forEach(([delayTime, level]) => {
        const delay = context.createDelay()
        const damping = context.createBiquadFilter()
        const echo = context.createGain()
        delay.delayTime.value = delayTime
        damping.type = 'lowpass'
        damping.frequency.value = 1800
        echo.gain.value = level
        source.connect(delay)
        delay.connect(damping)
        damping.connect(echo)
        echo.connect(context.destination)
      })
    }

    const bassFrequency = Math.max(75, Math.min(150, frequency * 0.16))
    const bass = context.createOscillator()
    const bassEnvelope = context.createGain()
    bass.type = 'sine'
    bass.frequency.setValueAtTime(bassFrequency * 1.5, now)
    bass.frequency.exponentialRampToValueAtTime(bassFrequency, now + 0.07)
    bassEnvelope.gain.setValueAtTime(0.16, now)
    bassEnvelope.gain.exponentialRampToValueAtTime(0.001, now + 0.13)
    bass.connect(bassEnvelope)
    connectWithEcho(bassEnvelope, 1)
    bass.start(now)
    bass.stop(now + 0.14)

  }, [initializeAudio])

  const playTrack = useCallback((index) => {
    const audio = audioRef.current
    const tracks = tracksRef.current
    if (!audio || !tracks[index]) return
    indexRef.current = index
    stateRef.current.src = 'USB'
    stateRef.current.list = 0
    audio.src = tracks[index].url
    initializeAudio()
    audioContextRef.current?.resume()
    audio.play().catch(() => {})
    update()
  }, [initializeAudio, update])

  const flash = useCallback((message, duration = 1500) => {
    messageRef.current = message
    update()
    clearTimeout(messageTimerRef.current)
    messageTimerRef.current = setTimeout(() => {
      messageRef.current = ''
      update()
    }, duration)
  }, [update])

  const power = useCallback((on) => {
    const audio = audioRef.current
    stateRef.current.on = on
    if (!on) {
      audio?.pause()
      messageRef.current = ''
    } else if (indexRef.current >= 0 && stateRef.current.src === 'USB') {
      audio?.play().catch(() => {})
    }
    update()
  }, [update])

  const loadFiles = useCallback((files) => {
    const usable = files
      .filter((file) => /audio/i.test(file.type) || AUDIO_FILE.test(file.name))
      .sort((a, b) => {
        const pathA = a.webkitRelativePath || a.name
        const pathB = b.webkitRelativePath || b.name
        return pathA.localeCompare(pathB, undefined, { numeric: true, sensitivity: 'base' })
      })
    if (!usable.length) {
      flash('NO FILES')
      return
    }
    tracksRef.current.forEach((track) => URL.revokeObjectURL(track.url))
    tracksRef.current = usable.map((file) => ({
      name: file.name.replace(/\.[^.]+$/, ''),
      url: URL.createObjectURL(file),
    }))
    playTrack(0)
    flash('USB READ', 1300)
  }, [flash, playTrack])

  const nextIndex = useCallback((automatic) => {
    const state = stateRef.current
    const count = tracksRef.current.length
    if (state.rep === 2 && automatic) return indexRef.current
    if (state.shuf && count > 1) {
      let randomIndex
      do {
        randomIndex = Math.floor(Math.random() * count)
      } while (randomIndex === indexRef.current)
      return randomIndex
    }
    let next = indexRef.current + 1
    if (next >= count) {
      if (state.rep > 0 || !automatic) next = 0
      else return -1
    }
    return next
  }, [])

  const step = useCallback((direction) => {
    const state = stateRef.current
    const count = tracksRef.current.length
    if (state.list && count) {
      state.li = (state.li + direction + count) % count
      update()
    } else {
      state.vol = Math.max(0, Math.min(40, state.vol + direction))
      state.mute = 0
      applyVolume()
      flash(`VOL ${state.vol}`, 1200)
    }
  }, [applyVolume, flash, update])

  const requirePower = useCallback((callback) => () => {
    if (stateRef.current.on) callback()
  }, [])

  const actions = {
    src: () => {
      const state = stateRef.current
      if (!state.on) return power(1)
      if (indexRef.current < 0) return flash('USB/iPod/AUX')
      state.src = state.src === 'USB' ? 'AUX' : 'USB'
      if (state.src === 'AUX') audioRef.current?.pause()
      else audioRef.current?.play().catch(() => {})
      update()
    },
    ipod: requirePower(() => {
      stateRef.current.sr ^= 1
      applyEqualizer()
      flash(`S.Rtrv ${stateRef.current.sr ? '1' : 'OFF'}`)
    }),
    band: requirePower(() => {
      stateRef.current.eqi = (stateRef.current.eqi + 1) % EQ_NAMES.length
      applyEqualizer()
      flash(EQ_NAMES[stateRef.current.eqi])
    }),
    search: requirePower(() => {
      if (!tracksRef.current.length) return flash('NO FILES')
      const state = stateRef.current
      state.list = !state.list
      state.li = Math.max(indexRef.current, 0)
      update()
    }),
    doff: requirePower(() => {
      stateRef.current.doff ^= 1
      update()
    }),
    back: requirePower(() => {
      const state = stateRef.current
      if (state.list) {
        state.list = 0
        update()
      } else {
        flash(indexRef.current < 0 ? 'USB/iPod/AUX' : 'BACK')
      }
    }),
    prev: requirePower(() => {
      const audio = audioRef.current
      if (indexRef.current < 0 || !audio) return
      if (audio.currentTime > 3) audio.currentTime = 0
      else playTrack((indexRef.current - 1 + tracksRef.current.length) % tracksRef.current.length)
    }),
    next: requirePower(() => {
      if (indexRef.current >= 0) playTrack(nextIndex(false))
    }),
    up: requirePower(() => {
      const audio = audioRef.current
      if (!audio || indexRef.current < 0) return
      audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 10)
      flash('FWD 10s', 900)
    }),
    down: requirePower(() => {
      const audio = audioRef.current
      if (!audio || indexRef.current < 0) return
      audio.currentTime = Math.max(0, audio.currentTime - 10)
      flash('REW 10s', 900)
    }),
    mix: requirePower(() => {
      stateRef.current.mix ^= 1
      flash(`MIXTRAX ${stateRef.current.mix ? 'ON' : 'OFF'}`)
    }),
    pp: requirePower(() => {
      const audio = audioRef.current
      if (indexRef.current < 0 || !audio) return flash('NO FILES')
      if (stateRef.current.src === 'AUX') {
        stateRef.current.src = 'USB'
        update()
      }
      if (audio.paused) audio.play().catch(() => {})
      else audio.pause()
      flash(audio.paused ? 'PLAY' : 'PAUSE', 900)
    }),
    shuf: requirePower(() => {
      stateRef.current.shuf ^= 1
      flash(`RANDOM ${stateRef.current.shuf ? 'ON' : 'OFF'}`)
    }),
    rep: requirePower(() => {
      const state = stateRef.current
      state.rep = (state.rep + 1) % 3
      flash(['REPEAT OFF', 'REPEAT ALL', 'REPEAT ONE'][state.rep])
    }),
    knob: () => {
      const state = stateRef.current
      if (!state.on) return
      if (state.list) playTrack(state.li)
      else {
        state.mute ^= 1
        applyVolume()
        flash(state.mute ? 'MUTE' : `VOL ${state.vol}`, 1200)
      }
    },
  }

  const turnKnob = useCallback((delta) => {
    rotationRef.current += delta
    setKnobRotation(rotationRef.current)
    rotationAccumulatorRef.current += delta
    while (Math.abs(rotationAccumulatorRef.current) >= 9) {
      const direction = Math.sign(rotationAccumulatorRef.current)
      rotationAccumulatorRef.current -= direction * 9
      if (stateRef.current.on) {
        step(direction)
        tick(500)
      }
    }
  }, [step, tick])

  useEffect(() => {
    const audio = audioRef.current
    const handleEnded = () => {
      const next = nextIndex(true)
      if (next < 0) {
        audio.pause()
        audio.currentTime = 0
      } else {
        playTrack(next)
      }
    }
    const initializeOnGesture = () => {
      initializeAudio()
      audioContextRef.current?.resume()
    }
    const preventDragNavigation = (event) => event.preventDefault()
    const handleDrop = (event) => {
      event.preventDefault()
      if (stateRef.current.on) loadFiles([...event.dataTransfer.files])
    }

    audio.addEventListener('ended', handleEnded)
    window.addEventListener('pointerdown', initializeOnGesture)
    window.addEventListener('dragover', preventDragNavigation)
    window.addEventListener('drop', handleDrop)

    return () => {
      audio.removeEventListener('ended', handleEnded)
      window.removeEventListener('pointerdown', initializeOnGesture)
      window.removeEventListener('dragover', preventDragNavigation)
      window.removeEventListener('drop', handleDrop)
      clearTimeout(messageTimerRef.current)
      tracksRef.current.forEach((track) => URL.revokeObjectURL(track.url))
      audio.pause()
      audioContextRef.current?.close()
      audioContextRef.current = null
    }
  }, [initializeAudio, loadFiles, nextIndex, playTrack])

  useEffect(() => {
    const resize = () => setStereoLayout(getStereoLayout())
    window.addEventListener('resize', resize)
    window.addEventListener('orientationchange', resize)
    return () => {
      window.removeEventListener('resize', resize)
      window.removeEventListener('orientationchange', resize)
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return undefined
    let frame
    const draw = () => {
      frame = requestAnimationFrame(draw)
      const state = stateRef.current
      const analyser = analyserRef.current
      const data = audioDataRef.current
      const audio = audioRef.current
      const columnWidth = canvas.width / 34
      const rowHeight = canvas.height / 6
      const playing = Boolean(state.on && audio && !audio.paused && analyser && state.src === 'USB')
      let bass = 0

      if (playing && analyser && data) {
        analyser.getByteFrequencyData(data)
        for (let bin = 1; bin < 7; bin += 1) bass += data[bin]
        bass = (bass / (6 * 255)) ** 2
      }
      unitRef.current?.style.setProperty('--g', state.mix && state.on ? bass.toFixed(2) : '0')
      context.clearRect(0, 0, canvas.width, canvas.height)

      if (state.on && !state.doff) {
        const sampleRate = analyser?.context.sampleRate || 44100
        const binWidth = sampleRate / (analyser?.fftSize || 2048)
        const minFrequency = 35
        const maxFrequency = Math.min(16000, sampleRate / 2)
        for (let column = 0; column < 34; column += 1) {
          let value = 0
          if (playing && data) {
            const firstFrequency = minFrequency * ((maxFrequency / minFrequency) ** (column / 34))
            const lastFrequency = minFrequency * ((maxFrequency / minFrequency) ** ((column + 1) / 34))
            const firstBin = Math.max(1, Math.floor(firstFrequency / binWidth))
            const lastBin = Math.min(data.length, Math.max(firstBin + 1, Math.ceil(lastFrequency / binWidth)))
            let maximum = 0
            let energy = 0
            let bins = 0
            for (let bin = firstBin; bin < lastBin; bin += 1) {
              const magnitude = data[bin] || 0
              maximum = Math.max(maximum, magnitude)
              energy += magnitude * magnitude
              bins += 1
            }
            const rms = bins ? Math.sqrt(energy / bins) : 0
            const bandMagnitude = Math.max(rms, maximum * 0.68)
            const bassBoost = 1 + 0.75 * Math.max(0, 1 - column / 9)
            value = (bandMagnitude / 255) ** 1.1 * bassBoost
          }
          value = Math.min(1, value)
          levelRef.current[column] += (value - levelRef.current[column]) * (value > levelRef.current[column] ? 0.8 : 0.18)
          peakRef.current[column] = Math.max(levelRef.current[column], peakRef.current[column] - 0.03)
          const litSegments = Math.round(levelRef.current[column] * 6)
          const peakSegment = Math.min(5, Math.round(peakRef.current[column] * 6))
          for (let row = 0; row < 6; row += 1) {
            const lit = row < litSegments || (row === peakSegment && peakRef.current[column] > 0.05)
            context.fillStyle = lit ? '#f4f6ff' : 'rgba(255,255,255,.08)'
            context.fillRect(
              column * columnWidth + columnWidth * 0.12,
              (5 - row) * rowHeight + rowHeight * 0.08,
              columnWidth * 0.76,
              rowHeight * 0.84,
            )
          }
        }
      }

      const elapsed = state.on && indexRef.current >= 0 && state.src === 'USB'
        ? `${Math.floor((audio?.currentTime || 0) / 60)}:${String(Math.floor((audio?.currentTime || 0) % 60)).padStart(2, '0')}`
        : ''
      if (timeRef.current && timeRef.current.textContent !== elapsed) timeRef.current.textContent = elapsed
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    const text = messageRef.current
      || (stateRef.current.list && tracksRef.current.length
        ? `${String(stateRef.current.li + 1).padStart(3, '0')} ${tracksRef.current[stateRef.current.li].name}`
        : stateRef.current.src === 'AUX'
          ? 'AUX'
          : indexRef.current < 0
            ? 'JIBONEER V2.1 SELECT AUDIO FROM USB'
            : tracksRef.current[indexRef.current]?.name || 'USB/iPod/AUX')
    setMarquee(text)
  }, [revision])

  useLayoutEffect(() => {
    let frame
    frame = requestAnimationFrame(() => {
      const textWidth = marqueeRef.current?.offsetWidth || 0
      const windowWidth = marqueeWindowRef.current?.clientWidth || 0
      setMarqueeDuration(textWidth > windowWidth ? (textWidth + windowWidth) * 0.022 : 0)
    })
    return () => cancelAnimationFrame(frame)
  }, [marquee])

  const state = stateRef.current
  const trackName = tracksRef.current[indexRef.current]?.name || ''
  const toggleDimmer = () => {
    stateRef.current.dim ^= 1
    update()
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center overflow-x-hidden px-3 py-6">
      <StereoShell
        actions={actions}
        canvasRef={canvasRef}
        fileInputRef={fileInputRef}
        flash={flash}
        knobRotation={knobRotation}
        marquee={marquee}
        marqueeDuration={marqueeDuration}
        marqueeRef={marqueeRef}
        marqueeWindowRef={marqueeWindowRef}
        powerOff={() => power(0)}
        rotated={stereoLayout.rotated}
        scale={stereoLayout.scale}
        state={state}
        tick={tick}
        timeRef={timeRef}
        toggleDimmer={toggleDimmer}
        turnKnob={turnKnob}
        unitRef={unitRef}
      />
      <p className='pt-10 text-white font-mono'>
        Click usb flap on right to import folder. <br /> Rotate knob to control volume. <br /> Try holding the buttons.
      </p>
      <p className="mt-[18px] max-w-[560px] px-3 text-center text-[13px] leading-[1.5] text-[var(--hint)]">
        Open source under MIT.
        <br />
        by <a href="https://www.github.com/arjc"><u>Arjun</u></a>
      </p>
      <input
        accept="audio/*,.mp3"
        directory=""
        hidden
        multiple
        onChange={(event) => {
          loadFiles([...event.target.files])
          event.target.value = ''
        }}
        ref={fileInputRef}
        type="file"
        webkitdirectory=""
      />
      <audio ref={audioRef} />
      <span className="sr-only">{trackName}</span>
    </main>
  )
}

export default App
