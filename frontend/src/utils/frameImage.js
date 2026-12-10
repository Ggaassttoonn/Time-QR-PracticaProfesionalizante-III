// =============================================================================
// ARCHIVO: frontend/src/utils/frameImage.js
// FUNCION: Utilidad que encuadra, aplica zoom/desplazamiento y exporta imagenes
// en un canvas JPEG 1280x720 con relleno desenfocado antes de subirlas.
// =============================================================================
export async function frameImageFile(file, zoom = 1, offsetX = 0, offsetY = 0) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const canvasW = 1280
      const canvasH = 720
      const canvas = document.createElement('canvas')
      canvas.width = canvasW
      canvas.height = canvasH
      const ctx = canvas.getContext('2d')
      // Fondo cubierto (para evitar huecos al achicar)
      const bgScale = Math.max(canvasW / img.naturalWidth, canvasH / img.naturalHeight)
      const bgW = img.naturalWidth * bgScale
      const bgH = img.naturalHeight * bgScale
      const bgX = (canvasW - bgW) / 2
      const bgY = (canvasH - bgH) / 2
      ctx.filter = 'blur(18px) brightness(0.7)'
      ctx.drawImage(img, bgX, bgY, bgW, bgH)
      ctx.filter = 'none'
      // Imagen encuadrada
      const scale0 = Math.max(canvasW / img.naturalWidth, canvasH / img.naturalHeight)
      const drawW = img.naturalWidth * scale0 * zoom
      const drawH = img.naturalHeight * scale0 * zoom
      const x = (canvasW - drawW) / 2 + (offsetX / 100) * canvasW
      const y = (canvasH - drawH) / 2 + (offsetY / 100) * canvasH
      ctx.drawImage(img, x, y, drawW, drawH)
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('No se pudo procesar la imagen'))
          return
        }
        resolve(new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' }))
      }, 'image/jpeg', 0.92)
    }
    img.onerror = () => reject(new Error('No se pudo leer la imagen'))
    img.src = URL.createObjectURL(file)
  })
}
