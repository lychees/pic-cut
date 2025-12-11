export class GridConfig {
  constructor() {
    this.rows = 1
    this.cols = 1
  }
  set(rows, cols) {
    this.rows = Math.max(1, parseInt(rows || 1, 10))
    this.cols = Math.max(1, parseInt(cols || 1, 10))
  }
  validate(imageW, imageH) {
    return imageW > 0 && imageH > 0 && this.rows > 0 && this.cols > 0
  }
  tileSize(imageW, imageH) {
    return { tileW: imageW / this.cols, tileH: imageH / this.rows }
  }
}
