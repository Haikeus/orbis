'use strict';
/* --- настройки, язык, музыка, реклама --- */
function adsConfig(){try{return JSON.parse(localStorage.getItem('mf_ads')||'{}')}catch(e){return{}}}
function injectAdCode(html,targetId){
 if(!html)return;
 const target=targetId?document.getElementById(targetId):document.head;
 if(!target)return;
 const tpl=document.createElement('template');tpl.innerHTML=html;
 const nodes=[...tpl.content.childNodes];
 for(const node of nodes){
  if(node.nodeName==='SCRIPT'){
   const s=document.createElement('script');
   for(const attr of node.attributes)s.setAttribute(attr.name,attr.value);
   s.textContent=node.textContent;target.appendChild(s);
  }else target.appendChild(node.cloneNode(true));
 }
}
function applyAds(){
 const cfg=adsConfig();
 for(const id of ['ad-top','ad-bottom','ad-interstitial']){
  const el=document.getElementById(id);if(el){el.innerHTML='';el.style.display='none'}
 }
 if(cfg.off)return;
 if(cfg.head)injectAdCode(cfg.head,null);
 if(cfg.body){injectAdCode(cfg.body,'ad-top');
  const el=document.getElementById('ad-top');if(el&&el.innerHTML.trim())el.style.display='block'}
 if(cfg.bottom){injectAdCode(cfg.bottom,'ad-bottom');
  const el=document.getElementById('ad-bottom');if(el&&el.innerHTML.trim())el.style.display='block'}
}
let adminTaps=0,adminUntil=0;
function hashPin(pin){let h=5381;const s='mf-owner:'+pin;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return 'h'+h.toString(36)}
function openSettingsPanel(){
 const lang=(typeof currentLang!=='undefined'?currentLang:localStorage.getItem('mf_lang')||'en');
 showPanel('⚙️ Настройки',`
 <h3>🌐 Язык / Language</h3>
 <div class="row"><select id="setLang" style="flex:1">
  <option value="ru" ${lang==='ru'?'selected':''}>Русский</option>
  <option value="uk" ${lang==='uk'?'selected':''}>Українська</option>
  <option value="en" ${lang==='en'?'selected':''}>English</option>
  <option value="fr" ${lang==='fr'?'selected':''}>Français</option></select>
 <button onclick="setLangUI(document.getElementById('setLang').value)">Применить</button></div>
 <h3>🎵 Музыка и звук</h3>
 <div class="row"><button onclick="toggleMusicUI()">${musicOn?'🔇 Выключить музыку':'🎵 Включить музыку'}</button>
 <button onclick="toggleSfxUI()">${sfxMuted?'🔊 Включить звуки':'🔇 Выключить звуки'}</button></div>
 <label>Громкость музыки</label>
 <input type="range" min="0" max="100" value="${Math.round((parseFloat(localStorage.getItem('mf_vol')||'0.6'))*100)}" style="width:100%"
  onchange="setVolumeUI(this.value/100)">
 <div class="row"><label><input type="checkbox" id="setMagic" ${magicOn?'checked':''}> ✨ Магия включена</label>
 <button onclick="magicOn=document.getElementById('setMagic').checked;try{localStorage.setItem('mf_magic',magicOn?'1':'0')}catch(e){};hint(magicOn?'✨ Магия включена':'Магия выключена')">Применить</button></div>
 <hr>
 <p class="small" style="text-align:center" onclick="adminTap()">🌍 МИРОФРОНТ: ЭПОХА ДЕРЖАВ · версия 3.1<br>Вся планета: страны, блоки, дроны, космос и магия.</p>`);
}
function adminTap(){
 adminTaps++;
 if(adminTaps>=7){adminTaps=0;adminGate()}
}
function adminGate(){
 const stored=localStorage.getItem('mf_owner_pin');
 if(Date.now()<adminUntil){openAdminPanel();return}
 const pin=prompt(stored?'Введи PIN владельца:':'Первый вход владельца: придумай PIN (минимум 4 цифры) и запомни его:');
 if(pin===null)return;
 if(!stored){
  if(!pin||pin.length<4){hint('PIN слишком короткий — минимум 4 символа');return}
  const again=prompt('Повтори PIN ещё раз:');
  if(again!==pin){hint('PIN не совпал');return}
  try{localStorage.setItem('mf_owner_pin',hashPin(pin))}catch(e){}
  adminUntil=Date.now()+10*60*1000;openAdminPanel();return;
 }
 const lockUntil=+localStorage.getItem('mf_pin_lock')||0;
 if(Date.now()<lockUntil){hint('Слишком много попыток. Подожди минуту.');return}
 if(hashPin(pin)===stored){adminUntil=Date.now()+10*60*1000;
  localStorage.removeItem('mf_pin_fails');openAdminPanel()}
 else{
  const fails=(+localStorage.getItem('mf_pin_fails')||0)+1;
  localStorage.setItem('mf_pin_fails',String(fails));
  if(fails>=3){localStorage.setItem('mf_pin_lock',String(Date.now()+60000));
   localStorage.setItem('mf_pin_fails','0');hint('Неверный PIN. Вход закрыт на минуту.')}
  else hint('Неверный PIN');
 }
}
function openAdminPanel(){
 if(Date.now()>=adminUntil){adminGate();return}
 const cfg=adsConfig();
 showPanel('🔐 Админка владельца',`
 <p class="small">Эта панель видна только тебе после PIN. Обычные игроки видят только язык, музыку и магию. Сессия закроется сама через 10 минут. Честно: PIN в файле игры прячет админку от обычных людей, но это не серверная защита — кто откроет код файла, тот всё увидит. Настоящая защита — на хостинге.</p>
 <h3>📣 Реклама</h3>
 <p class="small">Вставляй код только из <b>твоего кабинета</b> рекламной сети (Adsterra, Monetag и т.п.). <b>Никогда не вставляй код от незнакомых людей.</b> Пустые поля = рекламы нет. Рекламе нужен интернет; большинству сетей нужен сайт/хостинг, из файла реклама может не показываться.</p>
 <label>Код для &lt;head&gt;:</label>
 <textarea id="adHead" rows="3" style="width:100%" placeholder="код сети для head">${(cfg.head||'').replace(/</g,'&lt;')}</textarea>
 <label>Код баннера сверху (body):</label>
 <textarea id="adBody" rows="3" style="width:100%" placeholder="код баннера/native">${(cfg.body||'').replace(/</g,'&lt;')}</textarea>
 <label>Код баннера снизу (body):</label>
 <textarea id="adBottom" rows="3" style="width:100%">${(cfg.bottom||'').replace(/</g,'&lt;')}</textarea>
 <div class="row"><label><input type="checkbox" id="adOff" ${cfg.off?'checked':''}> Реклама выключена</label></div>
 <div class="row"><button class="primary" onclick="saveAdsUI()">💾 Сохранить рекламу</button>
 <button onclick="testBannerUI()">🧪 Тестовый баннер</button>
 <button class="danger" onclick="localStorage.removeItem('mf_ads');applyAds();openAdminPanel()">Убрать рекламу</button></div>
 <hr>
 <div class="row"><button onclick="changePinUI()">🔑 Сменить PIN</button>
 <button onclick="adminUntil=0;document.getElementById('panelOverlay').style.display='none';hint('🔐 Админка закрыта')">🔒 Закрыть админку</button></div>`);
}
function changePinUI(){
 const pin=prompt('Новый PIN владельца (минимум 4 символа):');
 if(pin===null)return;
 if(!pin||pin.length<4){hint('PIN слишком короткий');return}
 if(prompt('Повтори новый PIN:')!==pin){hint('PIN не совпал');return}
 try{localStorage.setItem('mf_owner_pin',hashPin(pin))}catch(e){}
 hint('🔑 PIN изменён');
}
function saveAdsUI(){
 const cfg={head:$('adHead').value,body:$('adBody').value,bottom:$('adBottom').value,off:$('adOff').checked};
 try{localStorage.setItem('mf_ads',JSON.stringify(cfg))}catch(e){}
 applyAds();hint('📣 Реклама сохранена и применена');
}
function testBannerUI(){
 const el=document.getElementById('ad-top');
 if(el){el.style.display='block';
  el.innerHTML='<div style="background:linear-gradient(90deg,#b8860b,#e0aa1e);color:#111;text-align:center;padding:10px;font-weight:700">🧪 ТЕСТОВЫЙ БАННЕР — сюда встанет настоящая реклама</div>'}
 hint('🧪 Тестовый баннер сверху экрана');
}
function setLangUI(lang){
 try{localStorage.setItem('mf_lang',lang)}catch(e){}
 if(typeof setLang==='function')setLang(lang);
 const sel=$('langSel');if(sel)sel.value=lang;
 hint('🌐 Язык: '+lang);
}
function toggleMusicUI(){
 if(window.MusicEngine){MusicEngine.toggle();musicOn=MusicEngine.isOn()}
 else toggleMusic();
 try{localStorage.setItem('ef_music',musicOn?'1':'0')}catch(e){}
 const b=$('btnMusic');if(b)b.textContent=musicOn?'🎵':'🔇';
 openSettingsPanel();
}
function toggleSfxUI(){sfxMuted=!sfxMuted;try{localStorage.setItem('ef_mute',sfxMuted?'1':'0')}catch(e){}openSettingsPanel()}
function setVolumeUI(v){try{localStorage.setItem('mf_vol',String(v))}catch(e){}
 if(window.MusicEngine&&MusicEngine.setVolume)MusicEngine.setVolume(v)}

