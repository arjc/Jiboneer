function UsbPorts({ state, tick, flash, fileInputRef }) {
  return (
    <>
      <button
        aria-label="Load music folder"
        className="a usb-port ml-5"
        id="usb"
        onClick={() => {
          if (state.on) {
            tick(300)
            fileInputRef.current?.click()
          } else flash('')
        }}
        title="USB port: click to load a folder of music"
        type="button"
      >
        <i /><b />
      </button>
      <div aria-label="Auxiliary input" className="a aux ml-10 mt-4" />
    </>
  )
}

export default UsbPorts
