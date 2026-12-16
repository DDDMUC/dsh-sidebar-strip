import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { fixtureHtml, WHALE_MARK_HEIGHT } from './fixture.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CLIENT = path.join(ROOT, 'src', 'client.js')

const browsers = [
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean)

const executablePath = browsers.find((p) => fs.existsSync(p))
if (!executablePath) throw new Error('No local Chromium-family browser found; set PLAYWRIGHT_CHROMIUM_EXECUTABLE')

let server
let browser
let baseUrl

before(async () => {
  server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1')
    if (url.pathname === '/src/client.js') {
      res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' })
      res.end(fs.readFileSync(CLIENT))
      return
    }
    if (url.pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      res.end(fixtureHtml(Object.fromEntries(url.searchParams)))
      return
    }
    res.writeHead(404)
    res.end('not found')
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  baseUrl = `http://127.0.0.1:${server.address().port}`
  browser = await chromium.launch({ executablePath, headless: true })
})

after(async () => {
  await browser?.close()
  await new Promise((resolve) => server.close(resolve))
})

async function openFixture(params = {}, extra = async () => {}) {
  const context = await browser.newContext({ viewport: { width: 1100, height: 800 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  await extra(context, page)
  await page.goto(`${baseUrl}/?${new URLSearchParams(params)}`)
  await page.waitForFunction(() => window.__loadedModule !== null && document.getElementById('dsh-sidebar-strip-styles') !== null)
  await page.waitForTimeout(80)
  return { context, page }
}

function readMetrics() {
  const WHALE_MARK_HEIGHT = 24 * 17.04 / 23.16
  const frame = document.getElementById('frame')
  const col = document.getElementById('sidebarCol')
  const center = document.getElementById('centerCol')
  const root = document.getElementById('sidebarRoot')
  const logo = document.getElementById('logoRow')
  const toggle = document.querySelector('[data-sidebar-toggle]')
  const newSession = document.querySelector('.newSession')
  const panelList = document.querySelector('.panelList')
  const region = document.getElementById('regionArea')
  const foot = document.getElementById('footArea')
  const brand = document.querySelector('.brandMark')
  const cs = (el, pseudo) => getComputedStyle(el, pseudo)
  const tr = toggle.getBoundingClientRect()
  const cr = col.getBoundingClientRect()
  const br = brand.getBoundingClientRect()
  const pseudo = cs(toggle, '::before')
  const trStyle = cs(toggle)
  const nsStyle = cs(newSession)
  const nsRect = newSession.getBoundingClientRect()
  const panelRect = document.querySelector('.panelRow').getBoundingClientRect()
  const settingsRect = document.querySelector('.settingsArea .footButton').getBoundingClientRect()
  const railMarkEl = document.querySelector('.railMark')
  const whaleTop = tr.top + (tr.height - WHALE_MARK_HEIGHT) / 2 - cr.top
  return {
    sidebarWidth: cr.width,
    sidebarLeft: cr.left,
    centerLeft: center.getBoundingClientRect().left,
    frameColumns: cs(frame).gridTemplateColumns,
    frameSidebarVar: cs(frame).getPropertyValue('--dsh-windows-sidebar-width').trim(),
    rootPaddingTop: cs(root).paddingTop,
    rootPaddingLeft: cs(root).paddingLeft,
    rootPaddingRight: cs(root).paddingRight,
    menuStart: cs(document.documentElement).getPropertyValue('--dsh-windows-menu-start').trim(),
    logoHeight: cs(logo).height,
    logoMarginBottom: cs(logo).marginBottom,
    logoJustify: cs(logo).justifyContent,
    toggle: {
      width: tr.width,
      height: tr.height,
      top: tr.top,
      left: tr.left,
      position: trStyle.position,
      inlineTop: toggle.style.getPropertyValue('top'),
      inlineTopPriority: toggle.style.getPropertyPriority('top'),
      borderRadius: trStyle.borderRadius,
      color: trStyle.color,
      appRegion: toggle.closest('#logoRow').style.getPropertyValue('-webkit-app-region'),
    },
    newSession: {
      width: nsRect.width,
      height: nsRect.height,
      position: nsStyle.position,
      left: nsStyle.left,
      top: nsStyle.top,
    },
    toggleCenterOffset: tr.left + tr.width / 2 - cr.left,
    newSessionCenterOffset: nsRect.left + nsRect.width / 2 - cr.left,
    panelCenterOffset: panelRect.left + panelRect.width / 2 - cr.left,
    settingsCenterOffset: settingsRect.left + settingsRect.width / 2 - cr.left,
    panelListDisplay: cs(panelList).display,
    regionDisplay: cs(region).display,
    footDisplay: cs(foot).display,
    footerActionsDisplay: cs(document.getElementById('footerActions')).display,
    panelColor: cs(document.querySelector('.panelRow')).color,
    sidebarBorderRight: cs(col).borderRightWidth,
    panelBtnDisplay: cs(document.querySelector('.panelRow')).display,
    railMarkTop: railMarkEl === null ? null : railMarkEl.getBoundingClientRect().top - cr.top,
    restVar: frame.style.getPropertyValue('--dsh-strip-rest-columns'),
    brandTop: brand.getClientRects().length === 0 ? null : br.top - cr.top,
    savedTarget: localStorage.getItem('dsh-sidebar-strip:win-brand-top'),
    mark: {
      content: pseudo.content,
      display: pseudo.display,
      width: pseudo.width,
      height: pseudo.height,
      mask: pseudo.maskImage || pseudo.webkitMaskImage,
      bg: pseudo.backgroundColor,
    },
    // The ::before is a 24 x 17.66 mask centered in the 36px toggle (flex).
    whaleTop,
    whaleCenterY: whaleTop + WHALE_MARK_HEIGHT / 2,
    newSessionCenterY: nsRect.top + nsRect.height / 2 - cr.top,
    firstPanelCenterY: panelRect.top + panelRect.height / 2 - cr.top,
    panelIconDisplay: cs(toggle.querySelector('.panelIcon')).display,
  }
}

test('Windows collapsed: the frame keeps a 56px first track instead of 0', async () => {
  const { context, page } = await openFixture({ platform: 'win', state: 'collapsed' })
  try {
    const m = await page.evaluate(readMetrics)
    assert.equal(m.sidebarWidth, 56, `sidebar column should be 56px; got ${m.sidebarWidth}`)
    assert.equal(m.centerLeft, 56, 'main content should start after the rail')
    assert.match(m.frameColumns, /^56px /, `first grid track should be 56px; got ${m.frameColumns}`)
    assert.equal(m.frameSidebarVar, '56px')
    assert.equal(m.menuStart, '48px', 'caption menus stay where they are when the sidebar is expanded')
  } finally {
    await context.close()
  }
})

test('Windows collapsed: DSH rail controls are restored in-flow while optional clutter stays out', async () => {
  const { context, page } = await openFixture({ platform: 'win', state: 'collapsed' })
  try {
    const m = await page.evaluate(readMetrics)
    assert.equal(m.rootPaddingTop, '8px')
    assert.equal(m.rootPaddingLeft, '10px')
    assert.equal(m.rootPaddingRight, '10px')
    assert.equal(m.logoHeight, '36px')
    assert.equal(m.logoMarginBottom, '12px')
    assert.equal(m.toggle.width, 36)
    assert.equal(m.toggle.height, 36)
    assert.equal(m.toggle.position, 'relative')
    assert.equal(m.toggle.borderRadius, '12px')
    assert.notEqual(m.newSession.position, 'fixed')
    assert.equal(m.newSession.width, 36)
    assert.equal(m.newSession.height, 36)
    assert.ok(Math.abs(m.toggleCenterOffset - 28) <= 0.5, `toggle should sit on the 56px rail centre (28px), got ${m.toggleCenterOffset}`)
    assert.ok(Math.abs(m.newSessionCenterOffset - 28) <= 0.5, `new-session button should sit on the rail centre, got ${m.newSessionCenterOffset}`)
    assert.ok(Math.abs(m.panelCenterOffset - 28) <= 0.5, `panel icons should sit on the rail centre, got ${m.panelCenterOffset}`)
    assert.ok(Math.abs(m.settingsCenterOffset - 28) <= 0.5, `settings/avatar should sit on the rail centre, got ${m.settingsCenterOffset}`)
    assert.ok(Math.abs((m.newSessionCenterY - m.whaleCenterY) - 48) <= 1,
      `new-session icon should sit on the rail's 48px rhythm below the whale, got gap ${m.newSessionCenterY - m.whaleCenterY}`)
    assert.ok(Math.abs((m.firstPanelCenterY - m.newSessionCenterY) - 48) <= 1,
      `first panel icon should continue the 48px rhythm below new-session, got gap ${m.firstPanelCenterY - m.newSessionCenterY}`)
    assert.notEqual(m.panelListDisplay, 'none', 'panel icon list should be visible in the rail')
    assert.notEqual(m.footDisplay, 'none', 'footer/settings actions should be visible in the rail')
    assert.equal(m.regionDisplay, 'none', 'secondary workspace add/search controls stay wide-only for a calmer Windows rail')
    assert.equal(m.footerActionsDisplay, 'none', 'footer plugin actions stay wide-only for a calmer Windows rail')
    assert.equal(m.panelBtnDisplay, 'flex')
    assert.ok(parseFloat(m.sidebarBorderRight) > 0, 'rail needs a subtle right divider against the content')
    assert.equal(m.panelColor, 'rgb(102, 102, 102)', 'resting panel icons use the softer secondary ink')
  } finally {
    await context.close()
  }
})

test('Windows rail: resting icons are muted and hover restores primary ink', async () => {
  const { context, page } = await openFixture({ platform: 'win', state: 'collapsed' })
  try {
    await page.hover('.panelRow')
    await page.waitForTimeout(50)
    const hovered = await page.evaluate(() => getComputedStyle(document.querySelector('.panelRow')).color)
    assert.equal(hovered, 'rgb(31, 31, 31)')
  } finally {
    await context.close()
  }
})

test('Windows rail: whale mark is drawn first and hover reveals the native panel icon', async () => {
  const { context, page } = await openFixture({ platform: 'win', state: 'collapsed' })
  try {
    const before = await page.evaluate(readMetrics)
    assert.equal(before.mark.content, '""')
    assert.notEqual(before.mark.display, 'none', '::before whale mark should be visible at rest')
    assert.equal(before.mark.width, '24px')
    assert.ok(Math.abs(parseFloat(before.mark.height) - WHALE_MARK_HEIGHT) < 0.01, `mask height should be about 17.66px; got ${before.mark.height}`)
    assert.match(before.mark.mask, /data:image\/svg\+xml/)
    assert.notEqual(before.mark.mask, 'none')
    assert.notEqual(before.mark.bg, 'rgba(0, 0, 0, 0)')
    assert.equal(before.panelIconDisplay, 'none', 'native panel icon hides while the whale mark is shown')

    await page.hover('[data-sidebar-toggle]')
    await page.waitForTimeout(50)
    const hovered = await page.evaluate(readMetrics)
    assert.equal(hovered.mark.display, 'none', 'whale mark hides on hover')
    assert.notEqual(hovered.panelIconDisplay, 'none', 'native panel icon shows on hover')
  } finally {
    await context.close()
  }
})

test('Windows rail: whale is vertically aligned with the expanded sidebar brand', async () => {
  const { context, page } = await openFixture({ platform: 'win', state: 'expanded' })
  try {
    const expanded = await page.evaluate(readMetrics)
    assert.equal(expanded.sidebarWidth, 280, 'expanded sidebar is untouched')
    assert.ok(expanded.brandTop !== null && expanded.brandTop > 0, 'expanded brand mark is measurable')
    assert.equal(expanded.mark.content, 'none', 'no rail ::before while expanded')
    assert.ok(expanded.savedTarget === null || expanded.savedTarget === String(Math.round(expanded.brandTop)),
      'a measured target is only persisted when it differs from the platform default')

    await page.evaluate(() => window.__setCollapsed(true))
    await page.waitForFunction(() => {
      const toggle = document.querySelector('[data-sidebar-toggle]')
      return document.getElementById('sidebarCol').getBoundingClientRect().width === 56
        && getComputedStyle(toggle).position === 'relative'
    })
    await page.waitForTimeout(120)
    const collapsed = await page.evaluate(readMetrics)
    assert.ok(Math.abs(collapsed.whaleTop - Math.round(expanded.brandTop)) <= 1.01,
      `rail whale top ${collapsed.whaleTop} should match expanded brand mark top ${expanded.brandTop}`)
    assert.equal(collapsed.toggle.inlineTopPriority, 'important')
  } finally {
    await context.close()
  }
})

test('Windows collapsed from cold start: default whale top aligns with the expanded brand geometry', async () => {
  const { context, page } = await openFixture({ platform: 'win', state: 'collapsed' })
  try {
    const m = await page.evaluate(readMetrics)
    assert.ok(Math.abs(m.whaleTop - 17) <= 1.01, `cold-start whale top should be about 17px, got ${m.whaleTop}`)
    assert.equal(m.toggle.inlineTopPriority, 'important', 'measured top must beat the first-frame !important rule')
  } finally {
    await context.close()
  }
})

test('Windows rail: a stored per-platform target is honoured after reload', async () => {
  const { context, page } = await openFixture({ platform: 'win', state: 'collapsed' })
  try {
    await page.evaluate(() => localStorage.setItem('dsh-sidebar-strip:win-brand-top', '25'))
    await page.reload()
    await page.waitForFunction(() => window.__loadedModule !== null && document.getElementById('dsh-sidebar-strip-styles') !== null)
    await page.waitForTimeout(80)
    const m = await page.evaluate(readMetrics)
    assert.ok(Math.abs(m.whaleTop - 25) <= 1.01, `stored target 25 should put whale top near 25px, got ${m.whaleTop}`)
  } finally {
    await context.close()
  }
})

test('macOS collapsed rail still gets its 56px track and is not given Windows markup hooks', async () => {
  const { context, page } = await openFixture({ platform: 'darwin', state: 'collapsed' })
  try {
    const m = await page.evaluate(readMetrics)
    assert.equal(m.sidebarWidth, 56)
    assert.equal(m.mark.content, 'none', 'macOS uses native railMark, not the Windows mask ::before')
    assert.equal(await page.locator('[data-dsh-strip-root]').count(), 0)
    assert.equal(m.toggle.position, 'relative')
    assert.equal(m.rootPaddingTop, '18px', 'macOS keeps the original upstream rail padding')
    assert.equal(m.restVar, '', 'the Windows-only grid-track preservation must not touch macOS frame styles')
    assert.ok(m.railMarkTop !== null && Math.abs(m.railMarkTop - 60.17) <= 1,
      `macOS native railMark should keep the original first-frame top (~60.17), got ${m.railMarkTop}`)
    assert.equal(m.toggle.inlineTopPriority, '', 'macOS keeps the upstream non-important inline top')
    const columns = m.frameColumns.split(/\s+/)
    assert.equal(columns.length, 3)
    assert.equal(columns[0], '56px')
    assert.equal(columns[2], '0px')
  } finally {
    await context.close()
  }
})

test('Windows hover overlay: the expanded sidebar floats below the caption row, not over the app menus', async () => {
  const { context, page } = await openFixture({ platform: 'win', state: 'expanded' })
  try {
    await page.evaluate(() => {
      // dsh-sidebar-rail sets this marker + its float CSS while it expands the
      // real sidebar through the layout service on pointerenter.
      document.documentElement.setAttribute('data-dsh-rail-hovered', 'on')
    })
    await page.waitForTimeout(80)
    const overlay = await page.evaluate(() => {
      const col = document.getElementById('sidebarCol')
      const rect = col.getBoundingClientRect()
      const frameCols = getComputedStyle(document.getElementById('frame')).gridTemplateColumns
      return { top: rect.top, left: rect.left, bottom: rect.bottom, width: rect.width, height: rect.height, frameCols }
    })
    assert.equal(overlay.top, 40, 'overlay must start below the 40px Windows caption row')
    assert.equal(overlay.left, 0)
    assert.equal(overlay.width, 280)
    assert.equal(overlay.bottom, 800, 'overlay still reaches the bottom of the window')
    assert.equal(overlay.height, 760)
    assert.match(overlay.frameCols, /^56px /, 'main content keeps the rail offset while the overlay is hovered')
  } finally {
    await context.close()
  }
})

test('Windows rail: an open right panel keeps its DSH track when the sidebar is collapsed', async () => {
  const { context, page } = await openFixture({ platform: 'win', state: 'collapsed' })
  try {
    await page.evaluate(() => {
      document.getElementById('frame').style.gridTemplateColumns = '0px minmax(400px, 1fr) minmax(0px, 260px)'
    })
    await page.waitForFunction(() => getComputedStyle(document.getElementById('frame')).gridTemplateColumns.startsWith('56px '))
    await page.waitForTimeout(80)
    const widths = await page.evaluate(() => {
      const frame = document.getElementById('frame')
      return {
        columns: getComputedStyle(frame).gridTemplateColumns.split(/\s+/).map(parseFloat),
        sidebar: document.getElementById('sidebarCol').getBoundingClientRect().width,
        center: document.getElementById('centerCol').getBoundingClientRect().width,
        rightbar: document.getElementById('rightbarCol').getBoundingClientRect().width,
      }
    })
    assert.deepEqual(widths.columns, [56, 784, 260], 'only the first track is replaced; DSH rightbar track is preserved')
    assert.equal(widths.sidebar, 56)
    assert.equal(widths.center, 784)
    assert.equal(widths.rightbar, 260)

    await page.evaluate(() => {
      document.getElementById('frame').style.gridTemplateColumns = '0px minmax(400px, 1fr) minmax(0px, 0px)'
    })
    await page.waitForTimeout(80)
    const closed = await page.evaluate(() => getComputedStyle(document.getElementById('frame')).gridTemplateColumns)
    assert.match(closed, /^56px .+ 0px$/, 'closing the right panel again is reflected while the rail stays')
  } finally {
    await context.close()
  }
})

test('dispose removes injected styles, annotations, and inline shift', async () => {
  const { context, page } = await openFixture({ platform: 'win', state: 'collapsed' })
  try {
    const result = await page.evaluate(() => {
      window.__loadedModule.dispose()
      const frame = document.getElementById('frame')
      return {
        styleExists: document.getElementById('dsh-sidebar-strip-styles') !== null,
        annotations: document.querySelectorAll('[data-dsh-strip-root], [data-dsh-strip-logo-row], [data-dsh-strip-panels], [data-dsh-strip-region], [data-dsh-strip-foot], [data-dsh-strip-footer-actions], [data-dsh-strip-new-session]').length,
        inlineTop: document.querySelector('[data-sidebar-toggle]').style.getPropertyValue('top'),
        columns: getComputedStyle(frame).gridTemplateColumns,
      }
    })
    assert.equal(result.styleExists, false)
    assert.equal(result.annotations, 0)
    assert.equal(result.inlineTop, '')
    assert.match(result.columns, /^0px /, 'after cleanup the native Windows 0px collapsed track applies again')
  } finally {
    await context.close()
  }
})
