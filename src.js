/* Источник перехода: ?s=yt (YouTube), ?s=thr (Threads), ?s=tg (Telegram), ?s=ig (Instagram) и т.п. Дописывает его к метке zv_* в ссылках на Telegram, чтобы замер видел, откуда человек пришёл на сайт. Ничего не хранит, без cookie. */
(function () {
  var m = /[?&]s=([a-z0-9]{2,12})(?:&|$)/.exec(location.search);
  if (!m) return;
  var links = document.querySelectorAll('a[href*="t.me/Intensivvnimaniebot?start=zv_"]');
  for (var i = 0; i < links.length; i++) {
    links[i].href = links[i].href.replace(/(start=zv_[a-z0-9_]+)/, '$1_' + m[1]);
  }
})();
