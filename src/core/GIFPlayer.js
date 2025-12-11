export class GIFPlayer {
  constructor() {
    this.frames = []
    this.fps = 12
    this.canvas = null
    this.ctx = null
    this.timer = null
    this.index = 0
  }
  renderTo(canvas) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
  }
  play(frames, fps) {
    this.frames = frames || this.frames
    this.fps = Math.max(1, fps || this.fps)
    this.stop()
    this.index = 0
    const interval = 1000 / this.fps
    this.timer = setInterval(() => {
      if (!this.canvas || !this.ctx || !this.frames.length) return
      const frame = this.frames[this.index]
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
      this.ctx.imageSmoothingEnabled = false
      this.ctx.drawImage(frame.canvas, 0, 0, this.canvas.width, this.canvas.height)
      this.index = (this.index + 1) % this.frames.length
    }, interval)
  }
  pause() {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  }
  stop() {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  }
  async encodeGIF(frames, fps) {
    if (typeof GIF === 'undefined') throw new Error('gif.js not available')
    const gif = new GIF({ workers: 2, quality: 10, workerScript: 'https://cdnjs.cloudflare.com/ajax/libs/gif.js/0.2.0/gif.worker.js' })
    const delay = Math.round(1000 / Math.max(1, fps || this.fps))
    for (const f of frames) {
      gif.addFrame(f.canvas, { delay })
    }
    const blob = await new Promise(resolve => {
      gif.on('finished', resolve)
      gif.render()
    })
    return blob
  }
}
