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
 * One thing the web build never has to deal with: the macOS traffic lights. In
 * fullscreen they sit at left:12px top:11px, which lands on top of a 56px strip.
 * So in fullscreen the strip's contents get pushed down past them; the lights
 * themselves keep their own z-index and stay clickable.
 *
 * Selectors avoid the hashed CSS-module class names:
 *   - [data-sidebar-collapsed] marks the frame
 *   - [data-sidebar-drawer] marks drawer mode, where the sidebar floats above the
 *     content and must stay hidden when collapsed
 *   - [data-shell-leading] is not used; the duplicate opener is found by
 *     [data-sidebar-opener] and hidden while the strip is active
 */
window.__ModuleLoader__.load({
  id: 'dsh-sidebar-strip',
  factory: function () {
    var STYLE_ID = 'dsh-sidebar-strip-styles'
    var MARK = 'ds-strip-col'
    var WIDTH = 56
    var LIGHTS_CLEARANCE = 38

    var CSS = [
      'html[data-platform="darwin"] [data-sidebar-collapsed]:not([data-sidebar-drawer]) {',
      '  grid-template-columns: ' + WIDTH + 'px minmax(0px, 1fr) minmax(0px, 0px) !important;',
      '}',
      // 红绿灯不只在全屏时压在左上，普通窗口同样在，所以不限定 [data-fullscreen]。
      'html[data-platform="darwin"] [data-sidebar-collapsed]:not([data-sidebar-drawer]) .' + MARK + ' {',
      '  padding-top: ' + LIGHTS_CLEARANCE + 'px !important;',
      '  box-sizing: border-box !important;',
      '}',
      // 收起态下侧栏自己的 toggle 已经是「展开」（aria-label 随状态切换），
      // 主内容左上角那个 opener 干的是同一件事 —— 留着就是两个开关，去掉它。
      'html[data-platform="darwin"] [data-sidebar-collapsed]:not([data-sidebar-drawer]) [data-sidebar-opener] {',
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

    /** Mark the first grid track (the sidebar column) so CSS can target it. */
    function markColumn() {
      var frame = document.querySelector('[data-sidebar-collapsed]:not([data-sidebar-drawer])')
      if (frame === null) return
      for (var i = 0; i < frame.children.length; i += 1) {
        var child = frame.children[i]
        if (child === null || child === undefined) continue
        var rect = child.getBoundingClientRect()
        // 第一轨就是贴着左边缘、宽度约等于 56 的那一列
        if (rect.left <= 1 && rect.width > 0 && rect.width <= WIDTH + 1) {
          if (!child.classList.contains(MARK)) child.classList.add(MARK)
          return
        }
      }
    }

    var observer = null

    function start() {
      ensureStyle()
      markColumn()
      if (observer !== null) return
      observer = new MutationObserver(function () {
        ensureStyle()
        markColumn()
      })
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-sidebar-collapsed', 'data-fullscreen'],
        subtree: true,
      })
    }

    function stop() {
      if (observer !== null) {
        observer.disconnect()
        observer = null
      }
      var node = document.getElementById(STYLE_ID)
      if (node !== null) node.remove()
      var marked = document.querySelectorAll('.' + MARK)
      for (var i = 0; i < marked.length; i += 1) marked[i].classList.remove(MARK)
    }

    start()

    return {
      apply: start,
      dispose: stop,
    }
  },
})
