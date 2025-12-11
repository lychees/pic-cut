export class BackgroundRemover {
  constructor() {}
  apply(canvas, options) {
    const ctx = canvas.getContext('2d')
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = img.data
    const tol = Math.max(0, options?.tolerance ?? 16)
    const feather = Math.max(0, options?.feather ?? 0)
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const a = data[i + 3]
      const whiteness = (r + g + b) / 3
      const threshold = 255 - tol
      if (whiteness >= threshold) {
        const factor = Math.min(1, (whiteness - threshold) / (tol || 1))
        const featherFactor = feather > 0 ? Math.min(1, factor * (1 + feather * 0.1)) : factor
        data[i + 3] = Math.max(0, Math.round(a * (1 - featherFactor)))
      }
    }
    ctx.putImageData(img, 0, 0)
  }
}
