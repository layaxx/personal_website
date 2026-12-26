"use strict"

// Builds the site into dist/. With --watch, also serves dist/ with
// browser-sync, rebuilding and reloading whenever something in src/ changes.

const fs = require("fs")
const path = require("path")
const pug = require("pug")
const sass = require("sass")

const root = path.resolve(__dirname, "..")
const src = path.join(root, "src")
const dist = path.join(root, "dist")

function build() {
  const start = Date.now()

  // Render everything before touching dist/, so a template or style error
  // leaves the last good build in place.
  // Every .pug file directly in src/pug is a page; subfolders hold includes.
  const pages = fs
    .readdirSync(path.join(src, "pug"))
    .filter((file) => file.endsWith(".pug"))
    .map((file) => ({
      name: file.replace(/\.pug$/, ".html"),
      html: pug.renderFile(path.join(src, "pug", file), { basedir: src }),
    }))
  const { css } = sass.compile(path.join(src, "scss", "styles.scss"), {
    style: "compressed",
  })

  fs.rmSync(dist, { recursive: true, force: true })
  fs.mkdirSync(path.join(dist, "css"), { recursive: true })
  for (const { name, html } of pages) {
    fs.writeFileSync(path.join(dist, name), html)
  }
  fs.writeFileSync(path.join(dist, "css", "styles.css"), css)

  fs.cpSync(path.join(src, "assets"), path.join(dist, "assets"), {
    recursive: true,
  })

  console.log(`Built dist/ in ${Date.now() - start} ms`)
}

if (!process.argv.includes("--watch")) {
  build()
} else {
  const bs = require("browser-sync").create()

  const rebuild = () => {
    try {
      build()
      return true
    } catch (error) {
      console.error(error.message)
      bs.notify("Build failed, see the terminal", 5000)
      return false
    }
  }

  let timer
  bs.watch("src", { ignoreInitial: true }, () => {
    // Coalesce bursts of events (e.g. an editor saving several files).
    clearTimeout(timer)
    timer = setTimeout(() => rebuild() && bs.reload(), 50)
  })

  rebuild()
  bs.init({ server: dist, online: false })
}
