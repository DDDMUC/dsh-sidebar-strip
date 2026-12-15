/**
 * dsh-sidebar-strip — browser half.
 *
 * The web build of DSH keeps a 56px icon column when the sidebar is collapsed;
 * the desktop build (Electron on macOS) collapses it to 0. The difference is one
 * expression in dsh-client-ui-layout:
 *
 *   const collapsedWidth = drawer || darwin || windowsTitlebar ? 0 : 56
 *
 * The layout sets that width as an inline CSS grid track (React), so this plugin
 * restores the first track to 56px while collapsed on darwin and lets DSH's own
 * collapsed styling draw the icon column.
 *
 * One thing the web build never has to deal with: the macOS traffic lights. They
 * sit at top-left of the window, on top of the 56px strip. So the strip's padding
 * is measured against the open sidebar's whale position: the same whale must sit
 * on the same line whether the sidebar is open or collapsed.
 *
 * Selectors avoid the hashed CSS-module class names:
 *   - [data-sidebar-collapsed] marks the frame
 *   - [data-sidebar-drawer] marks drawer mode, where the sidebar floats above the
 *     content and must stay hidden when collapsed
 *   - [data-shell-leading] is the titlebar controls the desktop mounts while the
 *     sidebar is collapsed (open-sidebar + new-session); hidden while the strip is
 *     active because the sidebar's own buttons already cover both
 */
window.__ModuleLoader__.load({
  id: 'dsh-sidebar-strip',
  factory: function () {
    var STYLE_ID = 'dsh-sidebar-strip-styles'
    var MARK = 'ds-strip-col'
    var WIDTH = 56

    var CSS = [
      'html[data-platform="darwin"] [data-sidebar-collapsed]:not([data-sidebar-drawer]) {',
      '  grid-template-columns: ' + WIDTH + 'px minmax(0px, 1fr) minmax(0px, 0px) !important;',
      // 主内容标题行用这个变量留出 leading seat 的宽度；seat 已经被我们藏了（按钮重复），
      // 变量还留在 160px，标题就会空出 140px（160 - 20）。
      // 30px → 标题行 padding-inline-start = 30 - 20 = 10px。
      '  --dsh-frame-leading-clearance: 30px !important;',
      '}',
      // 首帧还没轮到 JS 量：先用 CSS 把最终位置占住，否则鲸鱼会先在自然位置(28)
      // 停一下，等 JS 量完再跳到 61 —— 「先在上面，再突然跳过来」。
      // 33 = target 61 - rail 自然位置 28；JS 量到的值会通过 inline style 覆盖它。
      'html[data-platform="darwin"] [data-sidebar-collapsed]:not([data-sidebar-drawer]) [data-sidebar-toggle] {',
      '  position: relative !important;',
      '  top: 33px !important;',
      '}',
      'html[data-platform="darwin"] [data-sidebar-collapsed]:not([data-sidebar-drawer]):has(> [data-sidebar-toggle]) {',
      '  justify-content: center !important;',
      '}',
      // 收起态下侧栏自己的 toggle 已经是「展开」、也自带新会话 ⊕。
      // 主内容左上角那个 leading seat 里是同一组按钮（展开侧栏 + 新建会话），
      // 留着就是每个都有两份 —— 整个 seat 在窄条生效时藏掉。
      'html[data-platform="darwin"] [data-sidebar-collapsed]:not([data-sidebar-drawer]) [data-shell-leading] {',
      '  display: none !important;',
      '}',
      '@media (prefers-reduced-motion: reduce) {',
      '  html[data-platform="darwin"] [data-sidebar-collapsed]:not([data-sidebar-drawer]) {',
      '    transition: none !important;',
      '  }',
      '}',
    ].join('\n')

    function ensureStyle() {
      var existing = document.getElementById(STYLE_ID)
      if (existing !== null) {
        if (existing.textContent !== CSS) existing.textContent = CSS
        return
      }
      var style = document.createElement('style')
      style.id = STYLE_ID
      style.textContent = CSS
      document.head.appendChild(style)
    }

    // 宽栏里鲸鱼是 .brandMark，实测 top = 61（相对侧栏列顶边，DSH 0.3.0-rc.1）。
    // 收起态没有 .brandMark —— 鲸鱼是 toggle 里的 .railMark。目标：让 railMark 的 top
    // 和展开态 brandMark 的 top 对上。展开时顺手把实测值存下来，DSH 改了也不怕。
    var TARGET_DEFAULT = 61
    var TARGET_KEY = 'dsh-sidebar-strip:brand-top'
    var targetTop = TARGET_DEFAULT
    try {
      var saved = Number(window.localStorage.getItem(TARGET_KEY))
      if (saved > 0 && saved < 300) targetTop = saved
    } catch (e) {}
    var shifted = null
    var shiftedLogo = null
    var retryTimer = null
    var retryAttempts = 0

    /** 收起动画还没稳定时 120ms 后再量；最多 40 次（约 4.8s）。 */
    function scheduleRetry() {
      if (retryTimer !== null) return
      if (retryAttempts >= 40) return
      retryAttempts += 1
      retryTimer = window.setTimeout(function () {
        retryTimer = null
        applyClearance()
      }, 120)
    }

    function cancelRetry() {
      if (retryTimer !== null) window.clearTimeout(retryTimer)
      retryTimer = null
      retryAttempts = 0
    }

    /** Undo the inline offset on the toggle we last moved. */
    function clearShift() {
      if (shifted === null) return
      shifted.style.position = ''
      shifted.style.top = ''
      if (shiftedLogo !== null) {
        shiftedLogo.style.removeProperty('-webkit-app-region')
        shiftedLogo = null
      }
      if (shifted.parentElement !== null) shifted.parentElement.style.justifyContent = ''
      shifted = null
    }

    /** 展开时记下 brandMark 的 top 当基准。 */
    function rememberExpandedTarget(col) {
      var brand = col.querySelector('[class*="brandMark"]')
      if (brand === null || brand === undefined) return
      var top = Math.round(brand.getBoundingClientRect().top - col.getBoundingClientRect().top)
      if (top > 0 && top < 300 && top !== targetTop) {
        targetTop = top
        try { window.localStorage.setItem(TARGET_KEY, String(top)) } catch (e) {}
      }
    }

    function applyClearance() {
      var frame = document.querySelector('[data-sidebar-collapsed]:not([data-sidebar-drawer])')
      if (frame === null) {
        clearShift()
        cancelRetry()
        var openCol = document.querySelector('[class*="sidebarCol"]')
        if (openCol !== null) rememberExpandedTarget(openCol)
        return
      }
      var col = frame.firstElementChild
      if (col === null || col === undefined) { clearShift(); return }
      var style = window.getComputedStyle(col)
      if (style.position === 'absolute' || style.position === 'fixed') { clearShift(); return }

      // 收起后 React 还有 150ms 的 settle（settled 之后才换成 railMark）。
      // railMark 不存在，或者存在但盒子还是 0×0（过渡里），都说明还没稳定：
      // 这时量出来的 top=0，会算出 delta=61 把鲸鱼推下去 —— 也就是「位置有时候往下跑」。
      var rail = col.querySelector('[class*="railMark"]')
      if (rail === null || rail === undefined) { scheduleRetry(); return }
      var railBox = rail.getBoundingClientRect()
      if (railBox.width < 1 || railBox.height < 1) { scheduleRetry(); return }
      cancelRetry()
      var toggle = col.querySelector('[data-sidebar-toggle]')
      if (toggle === null) { clearShift(); return }
      if (shifted !== null && shifted !== toggle) clearShift()
      shifted = toggle
      // 只挪 toggle（鲸鱼），不动整列：padding 会把新会话等下面的东西一起推下去，
      // 那些东西的收起态位置本来就该和展开态一致。
      // 不能用 transform：Electron 的 -webkit-app-region 拖拽区按布局算，不跟着 transform 走。
      // 用相对定位的 top 挪 —— 这是布局位移，拖拽区的 no-drag 洞会一起搬过去。
      toggle.style.position = 'relative'
      toggle.style.top = '0px'
      var railTop = rail.getBoundingClientRect().top - col.getBoundingClientRect().top
      var delta = Math.round(targetTop - railTop)
      if (delta !== 0) toggle.style.top = delta + 'px'
      // 收起态 topStrip 是 flex-end（padding 0 12px），toggle 的中心在 66；
      // 下面那列的图标中心在 70（56 宽正中）。居中后两边对上。
      if (toggle.parentElement !== null) toggle.parentElement.style.justifyContent = 'center'
      // logoRow（也带 data-window-drag）在 DOM 里排在 toggle 后面，它自己的 drag 矩形
      // 会把 toggle 的 no-drag 再盖回拖拽区 → 鼠标事件到不了按钮。收起时它只是个
      // 空占位，把它也设成 no-drag。
      var logo = col.querySelector('[class*="logoRow"]')
      if (logo !== null) {
        logo.style.setProperty('-webkit-app-region', 'no-drag')
        shiftedLogo = logo
      }
    }

    var observer = null

    function start() {
      ensureStyle()
      applyClearance()
      if (observer !== null) return
      observer = new MutationObserver(function () {
        ensureStyle()
        retryAttempts = 0
        applyClearance()
      })
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-sidebar-collapsed', 'data-fullscreen', 'data-dsh-rail-hovered', 'data-dsh-rail-closing'],
        subtree: true,
      })
    }

    function stop() {
      if (observer !== null) {
        observer.disconnect()
        observer = null
      }
      clearShift()
      cancelRetry()
      var node = document.getElementById(STYLE_ID)
      if (node !== null) node.remove()
    }

    start()

    return {
      apply: start,
      dispose: stop,
    }
  },
})