import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const projectRoot = fileURLToPath(new URL('../', import.meta.url))
const imageDirectory = path.join(projectRoot, 'public', 'img')
const sourcePath = path.join(imageDirectory, 'banner.avif')

await mkdir(imageDirectory, { recursive: true })

for (const width of [640, 960]) {
  const outputPath = path.join(imageDirectory, `banner-${width}.avif`)

  await sharp(sourcePath)
    .resize({ width })
    .avif({ quality: 60 })
    .toFile(outputPath)
}
