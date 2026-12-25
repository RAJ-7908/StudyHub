import { PDFDocument } from 'pdf-lib'

export interface ProcessedFileResult {
  file: File
  originalBytes: number
  finalBytes: number
  savedPercent: number
  pageCount: number
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error(`Could not read image ${file.name}`))
    }
    img.src = url
  })
}

/**
 * Compresses a handwritten-note phone photo (typically 3-6 MB JPEG)
 * down to ~150-350 KB WebP so free storage holds 10x-15x more notes.
 */
export async function compressImageToWebP(
  file: File,
  maxWidth = 1600,
  quality = 0.78
): Promise<ProcessedFileResult> {
  const img = await loadImage(file)
  const scale = img.width > maxWidth ? maxWidth / img.width : 1
  const width = Math.max(1, Math.round(img.width * scale))
  const height = Math.max(1, Math.round(img.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D not supported in this browser.')

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(img, 0, 0, width, height)

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Image compression failed.'))),
      'image/webp',
      quality
    )
  })

  const baseName = file.name.replace(/\.[^.]+$/, '')
  const compressed = new File([blob], `${baseName}.webp`, { type: 'image/webp' })
  const savedPercent =
    file.size > 0 ? Math.max(0, Math.round(((file.size - compressed.size) / file.size) * 100)) : 0

  return {
    file: compressed.size < file.size ? compressed : file,
    originalBytes: file.size,
    finalBytes: Math.min(compressed.size, file.size),
    savedPercent,
    pageCount: 1,
  }
}

/**
 * Bundles multiple phone photos of handwritten notes into a single compressed PDF.
 */
export async function imagesToPdf(
  files: File[],
  title = 'StudyHub Notes'
): Promise<ProcessedFileResult> {
  const originalBytes = files.reduce((sum, f) => sum + f.size, 0)
  const pdfDoc = await PDFDocument.create()
  pdfDoc.setTitle(title)
  pdfDoc.setCreator('StudyHub Client-Side Compressor')

  for (const file of files) {
    const img = await loadImage(file)
    const maxW = 1400
    const scale = img.width > maxW ? maxW / img.width : 1
    const w = Math.max(1, Math.round(img.width * scale))
    const h = Math.max(1, Math.round(img.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) continue
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(img, 0, 0, w, h)

    const jpegBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.74)
    )
    if (!jpegBlob) continue

    const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer())
    const embedded = await pdfDoc.embedJpg(jpegBytes)
    const page = pdfDoc.addPage([w, h])
    page.drawImage(embedded, { x: 0, y: 0, width: w, height: h })
  }

  const pdfBytes = await pdfDoc.save()
  const safeName = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'notes'
  const buffer = pdfBytes.buffer.slice(
    pdfBytes.byteOffset,
    pdfBytes.byteOffset + pdfBytes.byteLength
  ) as ArrayBuffer
  const outFile = new File([buffer], `${safeName}.pdf`, { type: 'application/pdf' })
  const savedPercent =
    originalBytes > 0
      ? Math.max(0, Math.round(((originalBytes - outFile.size) / originalBytes) * 100))
      : 0

  return {
    file: outFile,
    originalBytes,
    finalBytes: outFile.size,
    savedPercent,
    pageCount: pdfDoc.getPageCount(),
  }
}

export async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return btoa(binary)
}
