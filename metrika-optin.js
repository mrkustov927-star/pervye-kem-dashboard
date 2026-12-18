(() => {
  'use strict';
  const id = 115199116, prefix = '/pervye-kem-dashboard/';
  if (window.top !== window.self || !location.pathname.startsWith(prefix) || document.querySelector('[data-kem-edit], [data-visual-editor]')) return;
  const paths = new Set(['', 'index.html', 'calendar.html', 'character-first/', 'character-first/index.html',
    'planner/guide/', 'planner/guide/index.html', 'planner/monitor/', 'planner/monitor/index.html',
    'planner/winter-visits/', 'planner/winter-visits/index.html']);
  const path = location.pathname.slice(prefix.length);
  if (!paths.has(path) || new URLSearchParams(location.search).has('visualEditor')) return;
  const preferenceKey = 'pervye-kem-metrika-consent-v1';
  let saved = '', lastPage = '', started = false;
  try { saved = localStorage.getItem(preferenceKey) || ''; } catch {}
  const notify = document.createElement('section');
  notify.className = 'kem-analytics-note';
  notify.setAttribute('aria-label', 'Настройки статистики посещений');
  notify.innerHTML = '<p><strong>Статистика посещений</strong></p><p>Если разрешить, Яндекс Метрика будет считать просмотры открытых разделов и определять примерный регион по сети. Для этого Яндекс получает технические данные посещения, в том числе IP и сведения о браузере, и может использовать cookies. Настройки счётчика не должны сохранять полный IP. Сайт прибавляет к общему счётчику за день не больше одного согласия и одного отказа из этого браузера. В нём нет адресов IP, городов и истории посещений. При отказе Метрика не загружается, и сайт работает как обычно.</p><p><a href="https://yandex.ru/legal/confidential/ru/" target="_blank" rel="noopener noreferrer">Политика Яндекса</a></p><div class="kem-analytics-actions"><button type="button" data-metrika-allow>Разрешить</button><button type="button" data-metrika-deny>Нет, спасибо</button></div>';
  const settings = document.createElement('button');
  settings.type = 'button';
  settings.className = 'kem-analytics-settings';
  settings.textContent = 'Настройки аналитики';
  settings.setAttribute('aria-expanded', 'false');
  notify.id = 'kem-analytics-note';
  settings.setAttribute('aria-controls', notify.id);
  settings.onclick = () => {
    notify.hidden = !notify.hidden;
    settings.setAttribute('aria-expanded', String(!notify.hidden));
  };
  function hide() {
    notify.hidden = true;
    settings.setAttribute('aria-expanded', 'false');
  }
  function hit() {
    if (!started || saved !== 'allow') return;
    const basePath = location.pathname.replace(/index\.html$/, '');
    const hash = (path === '' || path === 'index.html') && location.hash === '#media' ? '#media'
      : path.startsWith('planner/guide/') && ['#monitor', '#checklists'].includes(location.hash) ? location.hash : '';
    const page = location.origin + basePath + hash;
    if (lastPage === page) return;
    lastPage = page;
    window.ym(id, 'hit', page, {referer: location.origin});
  }
  function start() {
    if (started || saved !== 'allow') return;
    started = true;
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = Date.now();
    const js = document.createElement('script');
    js.async = true;
    js.referrerPolicy = 'no-referrer';
    js.src = 'https://mc.yandex.ru/metrika/tag.js';
    document.head.append(js);
    window.ym(id, 'init', {defer:true, clickmap:false, trackLinks:false, trackHash:false,
      webvisor:false, childIframe:false, accurateTrackBounce:false, ecommerce:false, sendTitle:false});
    hit();
  }
  function countExplicitChoice(value) {
    const key='pervye-kem-metrika-counted-v2-'+value;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key,'1');
    } catch { return; }
    const release=()=>{ try { localStorage.removeItem(key); } catch {} };
    fetch("https://pervye-kem-dashboard.vercel.app/api/admin",{
      method:"POST",headers:{"Content-Type":"application/json"},
      credentials:"omit",referrerPolicy:"no-referrer",keepalive:true,
      body:JSON.stringify({action:"count-analytics-choice",choice:value})
    }).then(response=>{if(!response.ok)release();},release);
  }
  function set(value) {
    saved = value;
    try { localStorage.setItem(preferenceKey, value); } catch {}
    hide();
    countExplicitChoice(value);
  }
  notify.querySelector('[data-metrika-allow]').onclick = () => { set('allow'); start(); settings.focus(); };
  notify.querySelector('[data-metrika-deny]').onclick = () => {
    set('deny');
    if (started) {
      window.ym(id, 'destruct');
      location.reload();
    } else settings.focus();
  };
  window.addEventListener('hashchange', hit);
  window.addEventListener('storage', event => {
    if (event.key !== preferenceKey || !['allow','deny'].includes(event.newValue)) return;
    saved = event.newValue;
    hide();
    if (saved === 'deny' && started) {
      window.ym(id, 'destruct');
      location.reload();
    } else if (saved === 'allow') start();
  });
  document.body.append(notify,settings);
  if (saved) hide(); else settings.setAttribute('aria-expanded', 'true');
  if (saved === 'allow') start();
})();
