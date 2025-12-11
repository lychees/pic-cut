import { ImageLoader } from '../core/ImageLoader.js'
import { GridConfig } from '../core/GridConfig.js'
import { SpriteSheetSlicer } from '../core/SpriteSheetSlicer.js'
import { BackgroundRemover } from '../core/BackgroundRemover.js'
import { FrameExporter } from '../core/FrameExporter.js'
import { GIFPlayer } from '../core/GIFPlayer.js'

export class UIController {
  constructor() {
    this.dom = {}
    this.loader = new ImageLoader()
    this.grid = new GridConfig()
    this.slicer = new SpriteSheetSlicer()
    this.remover = new BackgroundRemover()
    this.exporter = new FrameExporter()
    this.player = new GIFPlayer()
    this.frames = []
    this.processing = false
  }
  init() {
    this.dom.fileInput = document.getElementById('fileInput')
    this.dom.rowsInput = document.getElementById('rowsInput')
    this.dom.colsInput = document.getElementById('colsInput')
    this.dom.presetButtons = Array.from(document.querySelectorAll('.preset button'))
    this.dom.removeBg = document.getElementById('removeBg')
    this.dom.tolerance = document.getElementById('tolerance')
    this.dom.feather = document.getElementById('feather')
    this.dom.sliceBtn = document.getElementById('sliceBtn')
    this.dom.downloadBtn = document.getElementById('downloadBtn')
    this.dom.gifBtn = document.getElementById('gifBtn')
    this.dom.batchDownloadBtn = document.getElementById('batchDownloadBtn')
    this.dom.fpsInput = document.getElementById('fpsInput')
    this.dom.playBtn = document.getElementById('playBtn')
    this.dom.pauseBtn = document.getElementById('pauseBtn')
    this.dom.stopBtn = document.getElementById('stopBtn')
    this.dom.status = document.getElementById('status')
    this.dom.sourcePreview = document.getElementById('sourcePreview')
    this.dom.fileSelect = document.getElementById('fileSelect')
    this.dom.meta = document.getElementById('meta')
    this.dom.thumbs = document.getElementById('thumbs')
    this.dom.playCanvas = document.getElementById('playCanvas')
    this.dom.frameCanvas = document.getElementById('frameCanvas')
    this.dom.frameDownloadBtn = document.getElementById('frameDownloadBtn')
    this.dom.frameMeta = document.getElementById('frameMeta')
    this.player.renderTo(this.dom.playCanvas)
    this.bindEvents()
  }
  bindEvents() {
    this.dom.fileInput.addEventListener('change', async e => {
      this.files = Array.from(e.target.files || [])
      if (!this.files.length) return
      this.buildFileSelect()
      await this.loadPreviewFile(0)
      this.dom.batchDownloadBtn.disabled = this.files.length === 0
    })
    this.dom.presetButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const [r, c] = btn.dataset.grid.split('x').map(Number)
        this.dom.rowsInput.value = r
        this.dom.colsInput.value = c
      })
    })
    this.dom.batchDownloadBtn.addEventListener('click', async () => {
      const info = this.loader.getInfo()
      if (!info || !this.files?.length) return
      this.grid.set(this.dom.rowsInput.value, this.dom.colsInput.value)
      if (!this.grid.validate(info.width, info.height)) return
      this.setProcessingState(true, '批量切割中')
      try {
        const groups = []
        for (let i = 0; i < this.files.length; i++) {
          const file = this.files[i]
          this.dom.status.textContent = `处理 ${i + 1}/${this.files.length}: ${file.name}`
          const loader = new ImageLoader()
          const bmp = await loader.load(file)
          const frames = this.slicer.slice(bmp, this.grid)
          if (this.dom.removeBg.checked) {
            const tol = parseInt(this.dom.tolerance.value, 10)
            const feather = parseInt(this.dom.feather.value, 10)
            for (const f of frames) this.remover.apply(f.canvas, { tolerance: tol, feather })
          }
          const base = file.name.replace(/\.[^.]+$/, '')
          frames.forEach(f => { f.name = `${base}_frame_${f.index}.png` })
          groups.push({ name: base, frames })
          loader.dispose()
        }
        const { blob, name } = await this.exporter.zipGroups(groups, 'batch_frames.zip')
        saveAs(blob, name)
      } finally {
        this.setProcessingState(false)
      }
    })
    this.dom.sliceBtn.addEventListener('click', async () => {
      const info = this.loader.getInfo()
      if (!info) return
      this.grid.set(this.dom.rowsInput.value, this.dom.colsInput.value)
      if (!this.grid.validate(info.width, info.height)) return
      this.setProcessingState(true, '切割中')
      try {
        this.frames = this.slicer.slice(this.loader.getBitmap(), this.grid)
        if (this.dom.removeBg.checked) {
          const tol = parseInt(this.dom.tolerance.value, 10)
          const feather = parseInt(this.dom.feather.value, 10)
          for (const f of this.frames) this.remover.apply(f.canvas, { tolerance: tol, feather })
        }
        this.renderThumbnails(this.frames)
        if (this.frames.length) this.selectFrame(this.frames[0])
        this.dom.downloadBtn.disabled = false
        this.dom.gifBtn.disabled = false
        this.dom.playBtn.disabled = false
        this.dom.pauseBtn.disabled = false
        this.dom.stopBtn.disabled = false
        this.dom.status.textContent = `生成帧: ${this.frames.length}`
      } finally {
        this.setProcessingState(false)
      }
    })
    this.dom.downloadBtn.addEventListener('click', async () => {
      if (!this.frames.length) return
      this.setProcessingState(true, '打包下载')
      try {
        await this.exporter.downloadAll(this.frames)
      } finally {
        this.setProcessingState(false)
      }
    })
    this.dom.gifBtn.addEventListener('click', async () => {
      if (!this.frames.length) return
      this.setProcessingState(true, '生成GIF')
      try {
        const fps = parseInt(this.dom.fpsInput.value, 10)
        const blob = await this.player.encodeGIF(this.frames, fps)
        saveAs(blob, 'animation.gif')
      } catch (e) {
        this.dom.status.textContent = 'GIF 生成不可用'
      } finally {
        this.setProcessingState(false)
      }
    })
    this.dom.fileSelect.addEventListener('change', async () => {
      const idx = parseInt(this.dom.fileSelect.value, 10)
      await this.loadPreviewFile(idx)
    })
    this.dom.frameDownloadBtn.addEventListener('click', async () => {
      if (!this.selectedFrame) return
      const blob = await this.selectedFrame.toPNGBlob()
      saveAs(blob, this.selectedFrame.name)
    })
    this.dom.playBtn.addEventListener('click', () => {
      if (!this.frames.length) return
      const fps = parseInt(this.dom.fpsInput.value, 10)
      this.player.play(this.frames, fps)
    })
    this.dom.pauseBtn.addEventListener('click', () => this.player.pause())
    this.dom.stopBtn.addEventListener('click', () => this.player.stop())
  }
  buildFileSelect() {
    this.dom.fileSelect.innerHTML = ''
    this.files.forEach((f, i) => {
      const opt = document.createElement('option')
      opt.value = String(i)
      opt.textContent = f.name
      this.dom.fileSelect.appendChild(opt)
    })
    this.dom.fileSelect.disabled = false
    this.dom.fileSelect.value = '0'
  }
  async loadPreviewFile(index) {
    const file = this.files[index]
    if (!file) return
    this.setProcessingState(true, '加载预览')
    try {
      await this.loader.load(file)
      this.dom.sourcePreview.src = this.loader.getUrl()
      const info = this.loader.getInfo()
      this.dom.meta.textContent = `尺寸: ${info.width}×${info.height}（${file.name}）`
      this.dom.sliceBtn.disabled = false
      this.clearGeneratedViews()
    } catch (err) {
      this.dom.status.textContent = '加载失败'
    } finally {
      this.setProcessingState(false)
    }
  }
  clearGeneratedViews() {
    this.frames = []
    this.dom.thumbs.innerHTML = ''
    this.selectedFrame = null
    this.dom.frameMeta.textContent = ''
    this.dom.frameDownloadBtn.disabled = true
    this.dom.playBtn.disabled = true
    this.dom.pauseBtn.disabled = true
    this.dom.stopBtn.disabled = true
    this.dom.gifBtn.disabled = true
  }
  renderThumbnails(frames) {
    this.dom.thumbs.innerHTML = ''
    for (const f of frames) {
      const thumb = document.createElement('canvas')
      thumb.width = f.canvas.width
      thumb.height = f.canvas.height
      const ctx = thumb.getContext('2d')
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(f.canvas, 0, 0)
      thumb.addEventListener('click', () => this.selectFrame(f))
      this.dom.thumbs.appendChild(thumb)
    }
  }
  selectFrame(frame) {
    this.selectedFrame = frame
    const canvas = this.dom.frameCanvas
    canvas.width = frame.canvas.width
    canvas.height = frame.canvas.height
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingEnabled = false
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(frame.canvas, 0, 0)
    this.dom.frameMeta.textContent = `帧: ${frame.index} 尺寸: ${canvas.width}×${canvas.height}`
    this.dom.frameDownloadBtn.disabled = false
  }
  setProcessingState(state, text) {
    this.processing = state
    this.dom.status.textContent = state ? (text || '处理中') : ''
  }
}
