export class ImageLoader {
  constructor() {
    this.imageBitmap = null
    this.objectUrl = null
  }
  async load(file) {
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl)
    this.objectUrl = URL.createObjectURL(file)
    const img = await new Promise((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = reject
      image.src = this.objectUrl
    })
    this.imageBitmap = await createImageBitmap(img)
    return this.imageBitmap
  }
  getUrl() {
    return this.objectUrl
  }
  getInfo() {
    if (!this.imageBitmap) return null
    return { width: this.imageBitmap.width, height: this.imageBitmap.height }
  }
  getBitmap() {
    return this.imageBitmap
  }
  dispose() {
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl)
    this.objectUrl = null
    this.imageBitmap = null
  }
}
