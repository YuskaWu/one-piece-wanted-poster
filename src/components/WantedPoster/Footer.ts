import type { Position } from './types'

import Text from './Text'

const FONT_FAMILY = "'Scheherazade New', serif"
// sizes are expressed in pixels of the original wanted image
const BASE_FONT_SIZE = 20
const MIN_FONT_SIZE = 13
const LINE_HEIGHT = 0.9
const PADDING = 5
// moves the text below the center of the area, away from the bounty and closer
// to the baseline of "MARINE"
const TEXT_OFFSET_Y = 8
const FEATHER = 5
const SAMPLE_ROWS = 4
const SMOOTHING = 12

// Optional text which replaces the disclaimer printed at the bottom left of
// wanted image. The disclaimer is part of the image, so it has to be covered
// with a patch of blank paper before rendering the text.
class Footer extends Text {
  #patch: HTMLCanvasElement | null = null
  #imageScale = 1
  fontScale = 1

  // The patch is the blank paper right above the area, mirrored vertically so
  // that colors match along the top edge.
  createPatch(image: HTMLImageElement, area: Position) {
    const { x, y, width, height } = area
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')!

    ctx.translate(0, height)
    ctx.scale(1, -1)
    ctx.drawImage(image, x, y - height, width, height, 0, 0, width, height)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    this.#matchBottomEdge(ctx, image, area)

    // fade out the edges to hide the seams
    ctx.globalCompositeOperation = 'destination-in'
    const fade = (length: number, isHorizontal: boolean) => {
      const gradient = isHorizontal
        ? ctx.createLinearGradient(0, 0, length, 0)
        : ctx.createLinearGradient(0, 0, 0, length)
      const stop = FEATHER / length
      gradient.addColorStop(0, 'transparent')
      gradient.addColorStop(stop, 'black')
      gradient.addColorStop(1 - stop, 'black')
      gradient.addColorStop(1, 'transparent')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, width, height)
    }
    fade(width, true)
    fade(height, false)

    this.#patch = canvas
  }

  // Gradually shift the colors of the patch, column by column, so that it also
  // matches the paper below the area.
  #matchBottomEdge(
    ctx: CanvasRenderingContext2D,
    image: HTMLImageElement,
    { x, y, width, height }: Position
  ) {
    const below = document.createElement('canvas')
    below.width = width
    below.height = SAMPLE_ROWS
    const belowCtx = below.getContext('2d')!
    belowCtx.drawImage(
      image,
      x,
      y + height,
      width,
      SAMPLE_ROWS,
      0,
      0,
      width,
      SAMPLE_ROWS
    )

    const patch = ctx.getImageData(0, 0, width, height)
    const target = belowCtx.getImageData(0, 0, width, SAMPLE_ROWS).data
    const edge = ctx.getImageData(
      0,
      height - SAMPLE_ROWS,
      width,
      SAMPLE_ROWS
    ).data

    for (let channel = 0; channel < 3; channel++) {
      const differences = Array.from({ length: width }, (_, column) => {
        let sum = 0
        for (let row = 0; row < SAMPLE_ROWS; row++) {
          const index = (row * width + column) * 4 + channel
          sum += target[index] - edge[index]
        }
        return sum / SAMPLE_ROWS
      })

      for (let column = 0; column < width; column++) {
        // average with the neighbor columns to avoid visible stripes
        const neighbors = differences.slice(
          Math.max(0, column - SMOOTHING),
          column + SMOOTHING + 1
        )
        const difference =
          neighbors.reduce((sum, value) => sum + value, 0) / neighbors.length

        for (let row = 0; row < height; row++) {
          const index = (row * width + column) * 4 + channel
          patch.data[index] += difference * (row / (height - 1))
        }
      }
    }

    ctx.putImageData(patch, 0, 0)
  }

  setPosition(position: Position, imageScale: number) {
    this.x = position.x
    this.y = position.y
    this.width = position.width
    this.height = position.height
    this.#imageScale = imageScale
  }

  // line breaks typed by user are kept, long lines are wrapped on words
  #wrap(maxWidth: number) {
    return this.text
      .trim()
      .split('\n')
      .flatMap((paragraph) => this.#wrapParagraph(paragraph, maxWidth))
  }

  #wrapParagraph(paragraph: string, maxWidth: number) {
    const lines: string[] = []
    let line = ''
    for (const word of paragraph.trim().split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word
      if (line && this.ctx.measureText(candidate).width > maxWidth) {
        lines.push(line)
        line = word
        continue
      }
      line = candidate
    }
    lines.push(line)
    return lines
  }

  render() {
    if (!this.#patch || !this.text.trim()) {
      return
    }

    const scale = this.#imageScale
    const padding = PADDING * scale
    const maxWidth = this.width - padding * 2
    const maxHeight = this.height - padding * 2

    this.ctx.save()
    this.ctx.drawImage(this.#patch, this.x, this.y, this.width, this.height)
    this.ctx.textAlign = 'left'
    this.ctx.textBaseline = 'middle'

    // start from the size chosen by user, then shrink the font until all lines
    // fit into the area
    let size = Math.round(BASE_FONT_SIZE * this.fontScale)
    let lines: string[]
    let maxLines: number
    for (;;) {
      this.ctx.font = `700 ${size * scale}px ${FONT_FAMILY}`
      lines = this.#wrap(maxWidth)
      maxLines = Math.floor(maxHeight / (size * LINE_HEIGHT * scale))
      if (lines.length <= maxLines || size <= MIN_FONT_SIZE) {
        break
      }
      size--
    }
    // the remaining text is squeezed into the last line
    if (lines.length > maxLines) {
      lines.push(lines.splice(maxLines - 1).join(' '))
    }

    const lineHeight = size * LINE_HEIGHT * scale
    const top =
      this.y +
      (this.height - lines.length * lineHeight) / 2 +
      TEXT_OFFSET_Y * scale
    lines.forEach((line, index) => {
      this.renderInk(
        line,
        this.x + padding,
        top + (index + 0.5) * lineHeight,
        maxWidth
      )
    })
    this.ctx.restore()
  }
}

export default Footer
