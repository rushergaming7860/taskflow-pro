const fs = require('fs')
const path = require('path')
const sharp = require('sharp')
const toIco = require('to-ico')

const commandSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="110" fill="#111215"/>
  <rect x="24" y="24" width="464" height="464" rx="90" fill="#1C1D24" stroke="#2E303B" stroke-width="16"/>
  <g transform="translate(106, 106) scale(12.5)" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" />
  </g>
</svg>
`

async function generateIcons() {
  const publicDir = path.join(__dirname, 'public')
  const buildDir = path.join(__dirname, 'build')
  if (!fs.existsSync(buildDir)) fs.mkdirSync(buildDir, { recursive: true })

  const svgBuffer = Buffer.from(commandSvg.trim())

  const png256 = await sharp(svgBuffer).resize(256, 256).png().toBuffer()
  const png128 = await sharp(svgBuffer).resize(128, 128).png().toBuffer()
  const png64 = await sharp(svgBuffer).resize(64, 64).png().toBuffer()
  const png48 = await sharp(svgBuffer).resize(48, 48).png().toBuffer()
  const png32 = await sharp(svgBuffer).resize(32, 32).png().toBuffer()
  const png16 = await sharp(svgBuffer).resize(16, 16).png().toBuffer()

  fs.writeFileSync(path.join(buildDir, 'icon.png'), png256)
  fs.writeFileSync(path.join(publicDir, 'favicon.png'), png64)

  const icoBuffer = await toIco([png256, png128, png64, png48, png32, png16])
  fs.writeFileSync(path.join(buildDir, 'icon.ico'), icoBuffer)
  fs.writeFileSync(path.join(publicDir, 'favicon.ico'), icoBuffer)
  fs.writeFileSync(path.join(publicDir, 'favicon.svg'), commandSvg.trim())

  console.log('✅ Generated app icons (icon.ico, icon.png, favicon.ico, favicon.svg)')
}

generateIcons().catch((err) => {
  console.error(err)
  process.exit(1)
})
