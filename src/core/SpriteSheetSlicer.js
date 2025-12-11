import { Frame } from './Frame.js'

export class SpriteSheetSlicer {
  constructor() {}
  slice(imageBitmap, grid) {
    const frames = []
    const { tileW, tileH } = grid.tileSize(imageBitmap.width, imageBitmap.height)
    for (let r = 0; r < grid.rows; r++) {
      for (let c = 0; c < grid.cols; c++) {
        const sx = c * tileW
        const sy = r * tileH
        const sw = tileW
        const sh = tileH
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(sw)
        canvas.height = Math.round(sh)
        const ctx = canvas.getContext('2d')
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(imageBitmap, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height)
        frames.push(new Frame(canvas, r * grid.cols + c))
      }
    }
    return frames
  }
}
