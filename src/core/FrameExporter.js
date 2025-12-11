export class FrameExporter {
  constructor() {}
  async downloadAll(frames) {
    const hasZip = typeof JSZip !== 'undefined'
    if (hasZip) {
      const blob = await this.zip(frames)
      saveAs(blob, 'frames.zip')
    } else {
      for (const f of frames) {
        const b = await f.toPNGBlob()
        const url = URL.createObjectURL(b)
        const a = document.createElement('a')
        a.href = url
        a.download = f.name
        document.body.appendChild(a)
        a.click()
        a.remove()
        URL.revokeObjectURL(url)
      }
    }
  }
  async zip(frames) {
    const zip = new JSZip()
    for (const f of frames) {
      const b = await f.toPNGBlob()
      zip.file(f.name, b)
    }
    const blob = await zip.generateAsync({ type: 'blob' })
    return blob
  }
  async zipGroups(groups, outputName = 'batch_frames.zip') {
    const zip = new JSZip()
    for (const g of groups) {
      const folder = zip.folder(g.name)
      for (const f of g.frames) {
        const b = await f.toPNGBlob()
        folder.file(f.name, b)
      }
    }
    const blob = await zip.generateAsync({ type: 'blob' })
    return { blob, name: outputName }
  }
}
