// Minimal DOM/CSS fixture that mirrors the parts of DSH 0.3.0-rc.2's
// AppFrame + SidebarRoot that dsh-sidebar-strip interacts with. The layout rules
// below are copied from the installed app's CSS modules / TSX (see
// docs/superpowers/plans/2026-12-16-windows-rail.md for source locations).
//
// It is deliberately a fixture, not a screenshot of the running app: it lets a
// real Chromium engine compute layout for our injected CSS.

const dshLayoutCss = `
  * { box-sizing: border-box; }
  html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; }
  body {
    --dsw-alias-bg-base: #ffffff;
    --dsw-specific-sidebar-fill: #f6f6f6;
    --dsw-radius-md: 12px;
    --dsw-radius-sm: 8px;
    --dsw-alias-label-primary: #1f1f1f;
    --dsw-alias-label-secondary: #666666;
    --dsw-alias-interactive-bg-hover: rgba(0, 0, 0, .06);
    font: 14px/1.4 "Segoe UI", system-ui, sans-serif;
    color: var(--dsw-alias-label-primary);
  }
  .frame { position: relative; display: grid; grid-template-rows: minmax(0, 1fr) auto; height: 100%; box-sizing: border-box; overflow: hidden; background: var(--dsw-alias-bg-base); }
  [data-windows-titlebar] { --dsh-windows-titlebar-height: 40px; }
  html[data-windows-titlebar] .frame { padding-top: var(--dsh-windows-titlebar-height); background: var(--dsw-specific-sidebar-fill); }
  html[data-windows-titlebar] .centerCol { background: var(--dsw-alias-bg-base); border-radius: 16px 0 0 0; }
  html[data-windows-titlebar] .frame::before { content: ''; position: absolute; inset: 0 0 auto; height: var(--dsh-windows-titlebar-height); background: var(--dsw-specific-sidebar-fill); }
  .sidebarCol { grid-column: 1; grid-row: 1; min-width: 0; overflow: hidden; background: var(--dsw-specific-sidebar-fill); }
  .centerCol { grid-column: 2; grid-row: 1; min-width: 0; display: flex; flex-direction: column; overflow: hidden; }
  .rightbarCol { grid-column: 3; grid-row: 1; position: relative; min-width: 0; overflow: visible; }

  /* dsh-sidebar-rail 0.0.4 floatCss(), copied for the hover-overlay test. */
  html[data-dsh-rail-hovered='on'] .frame { grid-template-columns: 56px minmax(0, 1fr) minmax(0, 0px) !important; }
  html[data-dsh-rail-hovered='on'] .sidebarCol { position: fixed !important; top: 0 !important; left: 0 !important; bottom: 0 !important; width: 280px !important; z-index: 60 !important; background: var(--dsw-specific-sidebar-fill) !important; }

  .root { --dsh-sidebar-inline-padding: 8px; --dsh-sidebar-row-padding: 12px; --dsh-sidebar-label-gap: 6px; --dsh-sidebar-paint-inset: 3px; display: flex; flex-direction: column; height: 100%; padding: 6px var(--dsh-sidebar-inline-padding); box-sizing: border-box; background: var(--dsw-specific-sidebar-fill); color: var(--dsw-alias-label-primary); font-size: 14px; }
  .root.collapsed { padding: 18px 10px 6px; }

  /* DSH Windows caption rules: SidebarRoot.module.css 42-120. */
  [data-windows-titlebar] .root .logoRow { height: 40px; margin: 0; padding: 0; }
  [data-windows-titlebar] .toggle { position: fixed; top: calc((var(--dsh-windows-titlebar-height) - 28px) / 2); left: 12px; z-index: 30; }
  [data-windows-titlebar] .root.collapsed .logoRow { height: 0; }
  [data-windows-titlebar] .root.collapsed { padding: 0; }
  [data-windows-titlebar] .collapsed .panelList,
  [data-windows-titlebar] .collapsed .regionArea,
  [data-windows-titlebar] .collapsed .footArea { display: none; }
  html[data-windows-titlebar]:has([data-sidebar-collapsed='true']) { --dsh-windows-menu-start: 84px; }
  [data-windows-titlebar] .collapsed .newSession { position: fixed; top: calc((var(--dsh-windows-titlebar-height) - 28px) / 2); left: 48px; margin: 0; padding: 0; border: none; z-index: 30; }
  [data-windows-titlebar] .collapsed .toggle,
  [data-windows-titlebar] .collapsed .newSession { width: 28px; height: 28px; border-radius: var(--dsw-radius-sm); color: var(--dsw-alias-label-secondary); }
  [data-windows-titlebar] .collapsed .toggle .panelIcon { display: inline; }

  /* Shared rail geometry: SidebarRoot.module.css (non-Windows rules). */
  .logoRow { flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 8px; height: 60px; padding: 8px 0 8px 8px; margin-bottom: 0; box-sizing: border-box; overflow: hidden; }
  .collapsed .logoRow { height: 36px; padding: 0; margin-bottom: 12px; justify-content: flex-start; overflow: visible; }
  .brand { flex: 1; min-width: 0; display: inline-flex; align-items: center; overflow: hidden; padding: 0; border: none; background: transparent; color: inherit; }
  .brandIdentity { display: inline-flex; align-items: center; gap: 5px; height: 24px; min-width: 0; }
  [data-windows-titlebar] .root:not(.collapsed) .brand { padding-left: 8px; }
  .brandMark { flex: none; display: inline-flex; align-items: center; justify-content: center; }
  .brandMark svg { width: 24px; height: 17.66px; display: block; }
  .brandWide { display: inline-flex; align-items: center; }
  .collapsed .brandWide { display: none; }

  .iconButton { position: relative; flex: none; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border: none; border-radius: var(--dsw-radius-sm); padding: 0; background: transparent; cursor: pointer; color: var(--dsw-alias-label-secondary); }
  .collapsed .iconButton { width: 36px; height: 36px; border-radius: var(--dsw-radius-md); color: var(--dsw-alias-label-primary); }
  .railMark { display: inline-flex; align-items: center; justify-content: center; }
  .collapsed .toggle .panelIcon { display: none; }
  @media (hover: hover) {
    .collapsed .toggle:hover .panelIcon { display: inline; }
    .collapsed .toggle:hover .railMark { display: none; }
  }

  .newSessionRow { flex: none; display: flex; align-items: center; gap: 6px; margin: 0 4px 6px; }
  .collapsed .newSessionRow { flex-direction: column; align-items: flex-start; gap: 4px; margin: 0 0 12px; }
  .newSession { position: relative; flex: 1 1 auto; min-width: 0; display: flex; align-items: center; justify-content: center; height: 38px; padding: 8px 12px; margin: 0; border: 0.5px solid #ddd; border-radius: var(--dsw-radius-md); background: #fff; color: var(--dsw-alias-label-primary); cursor: pointer; overflow: hidden; }
  .collapsed .newSession { flex: none; width: 36px; height: 36px; padding: 0; margin: 0; gap: 0; border-color: transparent; background: transparent; }

  .scrollRegion { margin-top: 4px; position: relative; flex: 1; min-height: 0; display: flex; flex-direction: column; }
  .scrollArea { flex: 1; min-height: 0; display: grid; grid-template-columns: 4px minmax(0, 1fr) calc(var(--dsh-sidebar-inline-padding) - 2px); grid-template-rows: 8px max-content 2px max-content; align-content: start; margin-left: -4px; margin-right: calc(2px - var(--dsh-sidebar-inline-padding)); overflow-x: hidden; overflow-y: auto; }
  .collapsed .scrollRegion { margin-top: 0; }
  .collapsed .scrollArea { display: flex; flex-direction: column; margin: 0; padding: 0; overflow: visible; }
  .panelList { grid-column: 2; grid-row: 2; flex: none; display: flex; flex-direction: column; gap: 2px; margin-bottom: 8px; }
  .collapsed .panelList { gap: 12px; margin-bottom: 12px; }
  .panelEntry { position: relative; display: flex; }
  .collapsed .panelEntry { border-inline: 0; }
  .panelRow { display: flex; align-items: center; gap: var(--dsh-sidebar-label-gap); margin: 0; min-height: 32px; padding: 5px 9px; border: none; background: transparent; color: var(--dsw-alias-label-primary); cursor: pointer; }
  .collapsed .panelRow { width: 36px; height: 36px; justify-content: center; margin: 0; border-inline: 0; padding: 0; }
  .panelGlyph { flex: none; display: inline-flex; align-items: center; justify-content: center; }
  .regionArea { grid-column: 2; grid-row: 4; min-height: 0; min-width: 0; display: flex; flex-direction: column; }
  .collapsed .regionArea { flex: 1; }
  .rail-region { margin-top: 8px; padding: 8px; font-size: 12px; color: #888; text-align: center; }
  .footArea { flex: none; display: flex; flex-direction: column; }
  .collapsed .footArea { align-items: center; }
  .footerActions, .settingsArea { display: flex; justify-content: center; }
  .footButton { display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; padding: 0; border: none; background: transparent; cursor: pointer; }
`

function fishSvg() {
  return '<svg viewBox="0 0 24 18" width="24" height="17.66" aria-hidden="true"><path fill="currentColor" d="M3 9c2-4 6-6 10-5 3 1 5 3 8 5-3 2-5 4-8 5-4 1-8-1-10-5Zm12-1a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z"/></svg>'
}

function panelIconSvg() {
  return '<svg class="panelIcon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="2.5" width="4" height="11" rx="1.2" fill="none" stroke="currentColor"/><path d="M9 4.5h5.5M9 8h5.5" stroke="currentColor" stroke-linecap="round"/></svg>'
}

function glyphSvg() {
  return '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><rect x="3" y="3" width="12" height="12" rx="2" fill="none" stroke="currentColor"/></svg>'
}

function panelRow(label) {
  return '<div class="panelEntry"><button class="panelRow" aria-label="' + label + '"><span class="panelGlyph">' + glyphSvg() + '</span></button></div>'
}

/**
 * @param {{ platform?: 'win'|'darwin'|'web', state?: 'collapsed'|'expanded' }} options
 * @returns {string} full HTML document
 */
export function fixtureHtml({ platform = 'win', state = 'collapsed' } = {}) {
  const windows = platform === 'win'
  const darwin = platform === 'darwin'
  const collapsed = state === 'collapsed'
  const htmlAttrs = (windows ? ' data-windows-titlebar=""' : '')
    + (darwin ? ' data-platform="darwin"' : '')
  const grid = collapsed ? '0px minmax(400px, 1fr) minmax(0px, 0px)' : '280px minmax(400px, 1fr) minmax(0px, 0px)'
  const rootClass = collapsed ? 'root collapsed' : 'root'
  const frameAttr = collapsed ? ' data-sidebar-collapsed="true"' : ''
  // DSH renders railMark only on the non-Windows rail. Windows gets its own
  // whale mark from dsh-sidebar-strip's ::before rule after the fix.
  const railMark = !windows && collapsed ? (darwin ? '<span class="railMark">' + fishSvg() + '</span>' : '') : ''
  const brand = '<span class="brand brandWide"><span class="brandIdentity"><span class="brandMark">' + fishSvg() + '</span><span>deepseek</span></span></span>'

  return `<!doctype html>
<html${htmlAttrs}>
<head>
<meta charset="utf-8">
<title>dsh-sidebar-strip fixture</title>
<style>${dshLayoutCss}</style>
</head>
<body>
<div class="frame" id="frame" data-test-frame${frameAttr} style="grid-template-columns:${grid};">
  <div class="sidebarCol" id="sidebarCol">
    <!-- DSH renders every slot through a display:contents anchor. The sidebar
         slot's anchor is the first element child of sidebarCol, not .root. -->
    <div data-plugin="dsh-client-ui-sidebar" data-slot="sidebar" style="display: contents">
    <div class="${rootClass}" id="sidebarRoot">
      <div class="logoRow" id="logoRow">
        ${brand}
        <button type="button" data-sidebar-toggle class="iconButton toggle" aria-label="切换侧栏">
          ${railMark}
          ${panelIconSvg()}
        </button>
      </div>
      <div class="newSessionRow" id="newSessionRow">
        <button type="button" class="newSession" aria-label="新会话">
          <span class="newSessionContent"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-linecap="round"/></svg></span>
        </button>
      </div>
      <div class="scrollRegion">
        <div class="scrollArea">
          <nav class="panelList" aria-label="功能面板">
            ${panelRow('插件')}
            ${panelRow('上下文洞察')}
            ${panelRow('智能体')}
          </nav>
          <div class="regionArea" id="regionArea"><div class="rail-region">工作区</div></div>
        </div>
      </div>
      <div class="footArea" id="footArea">
        <div class="footerActions" id="footerActions"><button type="button" class="footButton" aria-label="面板列表收起">▼</button></div>
        <div class="settingsArea"><button type="button" class="footButton" aria-label="更多设置">⋯</button></div>
      </div>
    </div>
    </div>
  </div>
  <div class="centerCol" id="centerCol"><div style="padding:24px">main content</div></div>
  <div class="rightbarCol" id="rightbarCol"></div>
</div>
<script>
  window.__loadedModule = null;
  window.__stripModuleDefs = [];
  window.__ModuleLoader__ = { load: function (def) { window.__stripModuleDefs.push(def.id); window.__loadedModule = def.factory(); } };
  // Test-only state switcher mirroring React's AppFrame/SidebarRoot markup.
  window.__setCollapsed = function (next) {
    var frame = document.getElementById('frame');
    var root = document.getElementById('sidebarRoot');
    if (next) {
      frame.setAttribute('data-sidebar-collapsed', 'true');
      frame.style.gridTemplateColumns = '0px minmax(400px, 1fr) minmax(0px, 0px)';
      root.classList.add('collapsed');
    } else {
      frame.removeAttribute('data-sidebar-collapsed');
      frame.style.gridTemplateColumns = '280px minmax(400px, 1fr) minmax(0px, 0px)';
      root.classList.remove('collapsed');
    }
  };
</script>
<script src="/src/client.js"></script>
</body>
</html>`
}

export const WHALE_MARK_HEIGHT = 24 * 17.04 / 23.16
