/* Источник перехода: ?s=yt (YouTube), ?s=thr (Threads), ?s=tg (Telegram), ?s=ig (Instagram) и т.п. Дописывает его к метке zv_* в ссылках на Telegram, чтобы замер видел, откуда человек пришёл на сайт. Ничего не хранит, без cookie.
   19.12 (Ш636): ссылки анкеты интервью start=iv_site получают метку целиком: /intervyu/?s=ig -> start=iv_ig. */
(function () {
  var m = /[?&]s=([a-z0-9_]{2,20})(?:&|$)/.exec(location.search);
  if (!m) return;
  var links = document.querySelectorAll('a[href*="t.me/Intensivvnimaniebot?start=zv_"]');
  for (var i = 0; i < links.length; i++) {
    links[i].href = links[i].href.replace(/(start=zv_[a-z0-9_]+)/, '$1_' + m[1]);
  }
  var iv = document.querySelectorAll('a[href*="t.me/Intensivvnimaniebot?start=iv_"]');
  for (var j = 0; j < iv.length; j++) {
    iv[j].href = iv[j].href.replace(/start=iv_[a-z0-9_]+/, 'start=iv_' + m[1]);
  }
})();
