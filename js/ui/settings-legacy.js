'use strict';
/* ===================== панель языка и настроек ===================== */
function openSettingsPanel() {
  const mfME = window.MusicEngine;
  const mfLangBtn = (mfCode, mfLabel) =>
    `<button class="${mfLang === mfCode ? "primary" : ""}" onclick="setLang('${mfCode}');openSettingsPanel()">${mfLabel}</button>`;
  const mfThemeBtn = mfName =>
    `<button class="${mfME.theme === mfName ? "primary" : ""}" onclick="MusicEngine.setTheme('${mfName}');if(!MusicEngine.enabled)MusicEngine.toggle(true);openSettingsPanel()">${t("theme_" + mfName)}</button>`;
  const mfHtml = `
   <div class="card"><b>🌐 ${t("language")}</b>
    <div class="row">${mfLangBtn("ru", "Русский")}${mfLangBtn("uk", "Українська")}${mfLangBtn("en", "English")}${mfLangBtn("fr", "Français")}</div>
    <div class="small">${t("settings_note")}</div></div>
   <div class="card"><b>🎵 ${t("music")}</b>
    <div class="row">
     <button onclick="MusicEngine.toggle();openSettingsPanel()">${mfME.enabled ? t("music_on") : t("music_off")}</button>
     <button onclick="MusicEngine.toggleSfx();if(MusicEngine.sfxEnabled())MusicEngine.blip();openSettingsPanel()">${mfME.sfxEnabled() ? t("sfx_on") : t("sfx_off")}</button>
    </div>
    <div class="row" style="align-items:center"><span>${t("volume")}:</span>
     <input type="range" min="0" max="100" value="${Math.round(mfME.volume * 100)}" style="flex:1"
       oninput="MusicEngine.setVolume(this.value/100)"></div>
    <div class="small" style="margin:6px 0">${t("music_theme")}:</div>
    <div class="row">${mfThemeBtn("menu")}${mfThemeBtn("map")}${mfThemeBtn("battle")}</div>
    <div class="small">${t("music_note")}</div></div>`;
  if (typeof showPanel === "function") { showPanel("⚙️ " + t("settings"), mfHtml); return true; }
  /* фолбэк без showPanel: своя простая накладка */
  try {
    let mfOv = document.getElementById("mfSettingsOverlay");
    if (!mfOv) {
      mfOv = document.createElement("div");
      mfOv.id = "mfSettingsOverlay";
      mfOv.style.cssText = "position:fixed;inset:0;background:rgba(8,12,20,.94);z-index:80;overflow-y:auto;padding:18px";
      document.body.appendChild(mfOv);
    }
    mfOv.innerHTML = `<div style="max-width:640px;margin:0 auto;background:#101722;border:1px solid #2c3c56;border-radius:14px;padding:14px;color:#e8eef7">
      <div class="row" style="align-items:center"><h2 style="flex:1;margin:4px 0">⚙️ ${t("settings")}</h2>
      <button onclick="document.getElementById('mfSettingsOverlay').style.display='none'">${t("close_btn")}</button></div>${mfHtml}</div>`;
    mfOv.style.display = "block";
    return true;
  } catch (e) { return false; }
}

/* ============================ инициализация ============================ */
function mfInjectSettingsButtons() {
  try {
    const mfExisting = document.getElementById("btnSettings");
    if (mfExisting) { /* кнопка уже есть в разметке — просто вешаем обработчик */
      if (!mfExisting.onclick) mfExisting.onclick = () => openSettingsPanel();
      return;
    }
    const mfMake = () => {
      const mfB = document.createElement("button");
      mfB.textContent = "⚙️";
      mfB.title = t("settings");
      mfB.setAttribute("data-mf-settings", "1");
      mfB.onclick = () => openSettingsPanel();
      return mfB;
    };
    const mfTop = document.getElementById("topbar");
    if (mfTop && !mfTop.querySelector("[data-mf-settings]")) {
      const mfEnd = document.getElementById("btnEnd");
      if (mfEnd && mfEnd.parentNode === mfTop) mfTop.insertBefore(mfMake(), mfEnd);
      else mfTop.appendChild(mfMake());
    }
    const mfTabs = document.getElementById("modeTabs");
    if (mfTabs && !mfTabs.querySelector("[data-mf-settings]")) mfTabs.appendChild(mfMake());
  } catch (e) {}
}

function mfInitI18n() {
  applyI18n();
  mfInjectSettingsButtons();
  /* динамические панели: переводим появившееся, но только в панелях/старте,
     с дебаунсом; повторный проход без изменений мутаций не создаёт */
  try {
    if (typeof MutationObserver === "undefined") return;
    let mfPending = null;
    const mfObs = new MutationObserver(() => {
      if (mfPending) return;
      mfPending = setTimeout(() => { mfPending = null; applyI18n(); }, 120);
    });
    ["panelBody", "startOverlay"].forEach(mfId => {
      const mfEl = document.getElementById(mfId);
      if (mfEl) mfObs.observe(mfEl, { childList: true, subtree: true });
    });
  } catch (e) {}
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", mfInitI18n);
  else mfInitI18n();
}

/* доступ для модулей/тестов, не полагающихся на лексические глобалы */
try {
  window.I18N = I18N; window.t = t; window.setLang = setLang;
  window.getLang = getLang; window.applyI18n = applyI18n;
  window.openSettingsPanel = openSettingsPanel;
} catch (e) {}
if (typeof module !== "undefined" && module.exports)
  module.exports = { I18N, t, setLang, getLang, applyI18n, openSettingsPanel,
                     MusicEngine: (typeof window !== "undefined" ? window.MusicEngine : undefined) };


