export class Frame {
  constructor(canvas, index) {
    this.canvas = canvas
    this.index = index
    this.blob = null
    this.name = `frame_${index}.png`
  }
  async toPNGBlob() {
    if (this.blob) return this.blob
    this.blob = await new Promise(resolve => this.canvas.toBlob(resolve, 'image/png'))
    return this.blob
  }
}
