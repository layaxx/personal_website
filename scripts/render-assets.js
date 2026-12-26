"use strict"
const fs = require("fs")
const path = require("path")
const sh = require("shelljs")
const { execFile } = require("child_process")
const { default: cwebp } = require("cwebp-bin")

module.exports = function renderAssets() {
  const sourcePath = path.resolve(path.dirname(__filename), "../src/assets")
  const destPath = path.resolve(path.dirname(__filename), "../dist/.")

  sh.cp("-R", sourcePath, destPath)

  convertToWebP(path.join(destPath, "assets/img"))
}

function convertToWebP(dirPath) {
  if (
    !fs.existsSync(dirPath) ||
    !fs.statSync(dirPath).isDirectory() ||
    path.resolve(dirPath).endsWith("favicon")
  ) {
    return
  }
  console.log("### INFO: converting images in directory " + dirPath)
  try {
    // Get the files as an array
    const files = fs.readdirSync(dirPath)
    const webpNames = new Set()

    for (const file of files) {
      const filePath = path.join(dirPath, file)
      const stat = fs.statSync(filePath)
      if (
        stat.isFile() &&
        (file.endsWith(".jpeg") ||
          file.endsWith(".jpg") ||
          file.endsWith(".png"))
      ) {
        const newFileName = path.parse(file).name + ".webp"
        if (webpNames.has(newFileName)) {
          console.warn(
            `### WARN: skipping ${filePath}: ${newFileName} is already made from another image`
          )
          continue
        }
        webpNames.add(newFileName)
        execFile(
          cwebp,
          [filePath, "-o", path.join(dirPath, newFileName)],
          (err) => {
            if (err) {
              console.error(`Failed to convert ${filePath} to WebP`, err)
            }
          }
        )
      } else if (stat.isDirectory()) {
        convertToWebP(filePath)
      }
    }
  } catch (e) {
    console.error("Failed to convert images to WebP Format", e)
  }
}
