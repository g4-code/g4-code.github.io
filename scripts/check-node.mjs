const [major, minor] = process.versions.node.split('.').map(Number)
const supported = major > 20 || (major === 20 && minor >= 19)

if (!supported) {
  console.error(
    `Node.js ${process.versions.node} is too old for this app. Use Node.js 20.19+ or 22+ (Vite 8).`,
  )
  process.exit(1)
}
