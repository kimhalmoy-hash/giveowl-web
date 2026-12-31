// giveowl.com: share buttons, badge/widget code generator and offline support (service worker). No tracking.
(function () {
  // Share: native share sheet where available, otherwise copy the link.
  document.querySelectorAll('.delbar .delnativ').forEach(function (b) {
    b.addEventListener('click', function () {
      var bar = b.closest('.delbar'), url = bar.getAttribute('data-url'), tittel = bar.getAttribute('data-tittel');
      if (navigator.share) { navigator.share({ title: tittel, url: url }).catch(function () {}); return; }
      kopier(url, b);
    });
  });
  // Guide share bar: copy link, native share (only where supported), Messenger (only on mobile).
  var mobil = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  document.querySelectorAll('.delguide').forEach(function (bar) {
    var url = bar.getAttribute('data-url'), tittel = bar.getAttribute('data-tittel'), status = bar.querySelector('.delstatus');
    var kb = bar.querySelector('.delkopier');
    if (kb) kb.addEventListener('click', function () { kopier(url, kb, status); });
    var db = bar.querySelector('.deldel');
    if (db && navigator.share) { db.hidden = false; db.addEventListener('click', function () { navigator.share({ title: tittel, url: url }).catch(function () {}); }); }
    var mb = bar.querySelector('.delmsg');
    if (mb && mobil) mb.hidden = false;
  });
  function kopier(tekst, knapp, status) {
    var ferdig = function () { if (status) { status.textContent = knapp ? knapp.getAttribute('data-kopiert') : '✓'; setTimeout(function () { status.textContent = ''; }, 1800); } if (!knapp) return; var f = knapp.textContent; knapp.textContent = knapp.getAttribute('data-kopiert') || '✓'; setTimeout(function () { knapp.textContent = f; }, 1800); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(tekst).then(ferdig, reserve); else reserve();
    function reserve() { var ta = document.createElement('textarea'); ta.value = tekst; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); ferdig(); } catch (e) {} ta.remove(); }
  }
  // Copy buttons for code boxes (badge page)
  document.querySelectorAll('[data-kopier]').forEach(function (b) {
    b.addEventListener('click', function () { var el = document.getElementById(b.getAttribute('data-kopier')); if (el) kopier(el.value || el.textContent, b); });
  });
  // Badge page: pick your entry -> badge code links to your own entry page
  var velg = document.getElementById('merkeValg');
  if (velg) {
    var kode = document.getElementById('merkeKode'), vis = document.getElementById('merkeVis'), bilde = velg.getAttribute('data-bilde'), alt = velg.getAttribute('data-alt');
    var oppdater = function () {
      var url = velg.value || velg.getAttribute('data-standard');
      var html = '<a href="' + url + '" title="GiveOwl"><img src="' + bilde + '" alt="' + alt + '" width="200" height="56"></a>';
      kode.value = html; vis.innerHTML = html.replace(/src="https:\/\/giveowl\.com/, 'src="');
    };
    fetch('/data.json').then(function (r) { return r.json(); }).then(function (d) {
      var land = velg.getAttribute('data-land');
      (d.oppforinger || []).filter(function (e) { return e.status !== 'utløpt'; })
        .sort(function (a, b) { return (a.land === land ? 0 : 1) - (b.land === land ? 0 : 1) || a.arrangor.localeCompare(b.arrangor); })
        .forEach(function (e) { var o = document.createElement('option'); o.value = 'https://giveowl.com/e/' + encodeURIComponent(e.id) + '/'; o.textContent = e.arrangor + ' – ' + e.tittel + ' (' + e.land + ')'; velg.appendChild(o); });
    }).catch(function () {});
    velg.addEventListener('change', oppdater); oppdater();
  }
  var wv = document.getElementById('widgetValg');
  if (wv) {
    var wk = document.getElementById('widgetKode'), wf = document.getElementById('widgetVis');
    var wo = function () { var o = wv.options[wv.selectedIndex];
      wk.value = '<iframe src="https://giveowl.com/widget/' + wv.value + '/" title="' + o.getAttribute('data-tittel') + '" width="100%" height="440" style="border:0;max-width:420px" loading="lazy"></iframe>\n<p><a href="' + o.getAttribute('data-hub') + '">' + o.getAttribute('data-lenke') + '</a></p>';
      wf.src = '/widget/' + wv.value + '/'; };
    wv.addEventListener('change', wo); wo();
  }
  // ---------- Country / language suggestion banner (2026-10-25) ----------
  // Small dismissible bar: "You seem to be in X – switch to Y?". Signal: time zone first, then browser language.
  // localStorage only (giveowl.banner), no cookies, no redirect, never for bots, never when the visitor is already in the
  // matching section or has chosen a language/country themselves. UI texts in B below are machine-translated (marked, for native review).
  (function () {
    if (!document.body || /bot|crawl|spider|slurp|lighthouse|headless|preview/i.test(navigator.userAgent || '')) return;
    var p = location.pathname, q = new URLSearchParams(location.search);
    if (q.get('land') || q.get('lang') || /^\/(e|go|widget|og|badge|submit|browse|advertise)\//.test(p)) return;
    function lagret(k) { try { var v = localStorage.getItem('giveowl.' + k); return v == null ? null : JSON.parse(v); } catch (e) { return undefined; } }
    function lagre(k, v) { try { localStorage.setItem('giveowl.' + k, JSON.stringify(v)); } catch (e) {} }
    try { localStorage.setItem('giveowl._t', '1'); localStorage.removeItem('giveowl._t'); } catch (e) { return; } // no storage: cannot remember a choice, so stay quiet
    if (lagret('banner') || lagret('lang')) return;
    // Sections that exist: a country page set (NO/SE/DK/DE own language page; GB/US/AU/CA on the English front page) or a language page.
    var SEK = {
      NO: { land: 'NO', lang: 'nb', url: '/nb/?land=NO' }, SE: { land: 'SE', lang: 'sv', url: '/sv/?land=SE' }, DK: { land: 'DK', lang: 'da', url: '/da/?land=DK' },
      DE: { land: 'DE', lang: 'de', url: '/de/?land=DE' }, GB: { land: 'GB', lang: 'en', url: '/?land=GB' }, US: { land: 'US', lang: 'en', url: '/?land=US' },
      AU: { land: 'AU', lang: 'en', url: '/?land=AU' }, CA: { land: 'CA', lang: 'en', url: '/?land=CA' },
      IE: { land: 'IE', lang: 'en', url: '/?land=IE' }, // IE: English front page with its own listings (2026-10-25, IE hub)
      NZ: { land: 'NZ', lang: 'en', url: '/?land=NZ' }, // NZ: English front page with its own listings (2026-10-25, NZ hub; before that NZ visitors were sent to the AU section)
      BR: { land: 'BR', lang: 'pt-br', url: '/pt-br/?land=BR' }, JP: { land: 'JP', lang: 'ja', url: '/ja/?land=JP' }, // BR/JP: language page with its own listings (2026-10-25, wave 3). MX and PH have no listings yet, so they have no section here.
      FR: { land: 'FR', lang: 'fr', url: '/fr/?land=FR' }, // FR: language page with its own listings (2026-10-25, FR hub)
      ES: { land: 'ES', lang: 'es', url: '/es/?land=ES' }, // ES: language page with its own listings (2026-10-25, ES hub)
      IT: { land: 'IT', lang: 'it', url: '/it/?land=IT' }, // IT: language page with its own listings (2026-10-25, IT hub)
      NL: { land: 'NL', lang: 'nl', url: '/nl/?land=NL' }, // NL: language page with its own listings (2026-10-25, NL hub)
      AT: { land: 'AT', lang: 'de', url: '/de/?land=AT' }, // AT: German language page, Austrian listings (2026-10-25, AT hub)
      CH: { land: 'CH', lang: 'de', url: '/de/?land=CH' }, // CH: German language page, Swiss listings (2026-10-25, CH hub; fr/it browsers also get the German page, there are no Swiss fr/it pages)
      BE: { land: 'BE', lang: 'nl', url: '/nl/?land=BE' }, 'BE-fr': { land: 'BE', lang: 'fr', url: '/fr/?land=BE' }, // BE: Dutch language page with Belgian listings, French page for browsers whose first language is French (2026-10-25, BE hub)
      PT: { land: 'PT', lang: 'pt-br', url: '/pt-br/?land=PT' }, // PT: Portuguese (pt-BR template) language page with the Portuguese listings (2026-10-25, PT hub; there is no pt-PT page)
      CZ: { land: 'CZ', lang: 'en', url: '/?land=CZ' }, // CZ: English front page with its own Czech listings (2026-10-26, CZ hub; there is no Czech language page)
      ZA: { land: 'ZA', lang: 'en', url: '/?land=ZA' }, // ZA: English front page with its own South African listings (2026-10-26, ZA hub)
      IN: { land: 'IN', lang: 'en', url: '/?land=IN' }, // IN: English front page with its own Indian listings (2026-10-26, IN hub)
      PL: { land: 'PL', lang: 'pl', url: '/pl/?land=PL' }, // PL: Polish language page with Polish listings (2026-10-25, PL hub)
      FI: { land: 'FI', lang: 'fi', url: '/fi/?land=FI' } // FI: Finnish language page with Finnish listings (2026-10-25, FI hub)
    };
    var VIA = {}; // detected country without its own section -> nearest section (empty since NZ got its own section 2026-10-25)
    var TZ = { 'Europe/Oslo': 'NO', 'Europe/Stockholm': 'SE', 'Europe/Copenhagen': 'DK', 'Europe/Berlin': 'DE', 'Europe/Busingen': 'DE', 'Europe/Vienna': 'AT', 'Europe/Zurich': 'CH',
      'Europe/London': 'GB', 'Europe/Belfast': 'GB', 'Europe/Jersey': 'GB', 'Europe/Guernsey': 'GB', 'Europe/Isle_of_Man': 'GB', 'Europe/Dublin': 'IE', 'Europe/Brussels': 'BE',
      'Europe/Amsterdam': 'NL', 'Europe/Paris': 'FR', 'Europe/Warsaw': 'PL', 'Europe/Prague': 'CZ', 'Europe/Lisbon': 'PT', 'Atlantic/Madeira': 'PT', 'Atlantic/Azores': 'PT', 'Europe/Rome': 'IT', 'Europe/Madrid': 'ES', 'Europe/Helsinki': 'FI', 'Pacific/Auckland': 'NZ', 'Pacific/Chatham': 'NZ', 'Pacific/Honolulu': 'US',
      'Asia/Tokyo': 'JP', 'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Africa/Johannesburg': 'ZA', 'Asia/Manila': 'PH' }; // PH (and MX below) are detected but have no section yet: the banner then falls back to the browser language
    var CAZ = /^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal|Moncton|Glace_Bay|Goose_Bay|Whitehorse|Iqaluit|Yellowknife|Dawson|Dawson_Creek|Fort_Nelson|Cambridge_Bay|Rankin_Inlet|Resolute|Swift_Current|Thunder_Bay|Nipigon|Rainy_River|Pangnirtung|Inuvik|Blanc-Sablon|Atikokan|Creston)$/;
    var USZ = /^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Boise|Detroit|Juneau|Sitka|Nome|Yakutat|Adak|Metlakatla|Menominee|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+)$/;
    var BRZ = /^America\/(Sao_Paulo|Bahia|Fortaleza|Recife|Belem|Manaus|Cuiaba|Campo_Grande|Porto_Velho|Boa_Vista|Rio_Branco|Noronha|Araguaina|Maceio|Santarem|Eirunepe)$/;
    var MXZ = /^America\/(Mexico_City|Cancun|Merida|Monterrey|Chihuahua|Ciudad_Juarez|Hermosillo|Mazatlan|Tijuana|Matamoros|Ojinaga|Bahia_Banderas)$/;
    function norm(x) { var s = String(x || '').replace('_', '-').split('-')[0].toLowerCase(); return /^(nb|nn|no)$/.test(s) ? 'nb' : s; }
    function sideSprak(x) { x = String(x || 'en').toLowerCase(); if (/^pt/.test(x)) return 'pt-br'; if (/^zh/.test(x)) return 'zh-hans'; return norm(x); }
    var sprakListe = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en'];
    function tzLand() { var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
      if (!tz) return null; if (TZ[tz]) return TZ[tz]; if (/^Australia\//.test(tz)) return 'AU'; if (CAZ.test(tz)) return 'CA'; if (USZ.test(tz)) return 'US'; if (BRZ.test(tz)) return 'BR'; if (MXZ.test(tz)) return 'MX'; return null; }
    function spraakLand() { var i, m, cc, s;
      for (i = 0; i < sprakListe.length; i++) { m = /^([a-z]{2,3})(?:-[A-Za-z]{4})?(?:-([A-Za-z]{2}))?/i.exec(sprakListe[i] || ''); if (!m) continue; cc = (m[2] || '').toUpperCase();
        if (cc && (SEK[cc] || VIA[cc])) return cc; }
      var LS = { nb: 'NO', sv: 'SE', da: 'DK', de: 'DE', nl: 'NL', fr: 'FR', pl: 'PL', it: 'IT', es: 'ES', fi: 'FI', ja: 'JP' };
      for (i = 0; i < sprakListe.length; i++) { if (/^pt(-br)?$/i.test(sprakListe[i] || '')) return 'BR'; /* pt-PT must not be sent to Brazilian contests */ s = LS[norm(sprakListe[i])]; if (s) return s; }
      return null; }
    var funnet = tzLand();
    if (!funnet) funnet = spraakLand();
    var mal = funnet && (SEK[funnet] ? funnet : VIA[funnet]);
    if (!mal) { funnet = spraakLand(); mal = funnet && (SEK[funnet] ? funnet : VIA[funnet]); } // time zone known but no section there (MX, PH): use the browser language, as before
    if (!mal) return;
    if (mal === 'BE' && norm(sprakListe[0]) === 'fr') mal = 'BE-fr';
    var sek = SEK[mal], sidesprak = sideSprak(document.documentElement.getAttribute('lang') || 'en');
    var forste = norm(sprakListe[0]);
    // Reading a non-English page in the browser's own first language: the visitor has chosen it, do not second-guess.
    if (sidesprak !== 'en' && sidesprak === forste && sek.lang !== sidesprak) return;

    var B = { // MACHINE-TRANSLATED (except en/nb): i = "You seem to be in {X}.", b = "Switch to {Y}", n = "No thanks", v = note when the section is the nearest one, a = aria-label
      en: { i: 'It looks like you are in: {X}.', b: 'Switch to: {Y}', n: 'No thanks', v: 'Giveaway rules often depend on the country, so check each one’s terms.', a: 'Country and language suggestion' },
      nb: { i: 'Du ser ut til å være i {X}.', b: 'Bytt til {Y}', n: 'Nei takk', v: 'Reglene for konkurranser avhenger ofte av land, så sjekk vilkårene i hver enkelt.', a: 'Forslag om land og språk' },
      de: { i: 'Du scheinst dich in diesem Land zu befinden: {X}.', b: 'Wechseln zu: {Y}', n: 'Nein danke', v: 'Die Teilnahmebedingungen hängen oft vom Land ab – bitte jeweils die Bedingungen prüfen.', a: 'Vorschlag zu Land und Sprache' },
      sv: { i: 'Du verkar vara i {X}.', b: 'Byt till {Y}', n: 'Nej tack', v: 'Reglerna för tävlingar beror ofta på land, så kontrollera villkoren för varje tävling.', a: 'Förslag om land och språk' },
      da: { i: 'Du ser ud til at være i {X}.', b: 'Skift til {Y}', n: 'Nej tak', v: 'Reglerne for konkurrencer afhænger ofte af land, så tjek vilkårene for hver enkelt.', a: 'Forslag om land og sprog' },
      nl: { i: 'Je lijkt in {X} te zijn.', b: 'Overschakelen naar {Y}', n: 'Nee, bedankt', v: 'De regels van winacties hangen vaak van het land af, dus controleer telkens de voorwaarden.', a: 'Suggestie voor land en taal' },
      fr: { i: 'Il semble que vous soyez dans ce pays : {X}.', b: 'Passer à : {Y}', n: 'Non merci', v: 'Les règles des jeux-concours dépendent souvent du pays : vérifiez le règlement de chacun.', a: 'Suggestion de pays et de langue' },
      pl: { i: 'Wygląda na to, że jesteś w kraju: {X}.', b: 'Przełącz na: {Y}', n: 'Nie, dziękuję', v: 'Zasady konkursów często zależą od kraju, więc sprawdzaj regulamin każdego z nich.', a: 'Propozycja kraju i języka' },
      it: { i: 'Sembra che tu sia in questo paese: {X}.', b: 'Passa a: {Y}', n: 'No, grazie', v: 'Le regole dei concorsi dipendono spesso dal paese: controlla il regolamento di ciascuno.', a: 'Suggerimento di paese e lingua' },
      es: { i: 'Parece que estás en este país: {X}.', b: 'Cambiar a: {Y}', n: 'No, gracias', v: 'Las bases de los sorteos suelen depender del país: revisa las condiciones de cada uno.', a: 'Sugerencia de país e idioma' },
      fi: { i: 'Näyttää siltä, että olet maassa: {X}.', b: 'Vaihda: {Y}', n: 'Ei kiitos', v: 'Arvontojen säännöt riippuvat usein maasta, joten tarkista kunkin ehdot.', a: 'Maa- ja kielehdotus' },
      'pt-br': { i: 'Parece que você está neste país: {X}.', b: 'Mudar para: {Y}', n: 'Não, obrigado', v: 'As regras dos sorteios costumam depender do país; confira os termos de cada um.', a: 'Sugestão de país e idioma' },
      tr: { i: 'Konumunuz şu ülke gibi görünüyor: {X}.', b: '{Y} bölümüne geç', n: 'Hayır, teşekkürler', v: 'Çekiliş kuralları çoğu zaman ülkeye göre değişir; her birinin koşullarını kontrol edin.', a: 'Ülke ve dil önerisi' },
      ja: { i: '{X}にいらっしゃるようです。', b: '{Y}に切り替える', n: '閉じる', v: '懸賞のルールは国によって異なることが多いため、各条件をご確認ください。', a: '国と言語の提案' },
      ko: { i: '{X}에 계신 것 같습니다.', b: '전환: {Y}', n: '괜찮습니다', v: '경품 행사 규정은 국가에 따라 다른 경우가 많으니 각 약관을 확인하세요.', a: '국가 및 언어 제안' },
      'zh-hans': { i: '您似乎在{X}。', b: '切换到{Y}', n: '不用了', v: '抽奖规则通常因国家而异，请查看各自的条款。', a: '国家和语言建议' },
      hi: { i: 'ऐसा लगता है कि आप {X} में हैं।', b: '{Y} पर जाएँ', n: 'नहीं, धन्यवाद', v: 'प्रतियोगिताओं के नियम अक्सर देश पर निर्भर करते हैं, इसलिए हर एक की शर्तें जाँचें।', a: 'देश और भाषा का सुझाव' },
      id: { i: 'Anda tampaknya berada di {X}.', b: 'Beralih ke {Y}', n: 'Tidak, terima kasih', v: 'Aturan undian sering bergantung pada negara, jadi periksa ketentuan masing-masing.', a: 'Saran negara dan bahasa' },
      ar: { i: 'يبدو أنك في {X}.', b: 'التبديل إلى {Y}', n: 'لا، شكرًا', v: 'تعتمد شروط المسابقات غالبًا على البلد، لذا راجع شروط كل مسابقة.', a: 'اقتراح البلد واللغة' }
    };
    var T = B[sidesprak] || B.en, loc = sidesprak === 'pt-br' ? 'pt-BR' : sidesprak === 'zh-hans' ? 'zh-Hans' : sidesprak;
    function land(cc) { try { return new Intl.DisplayNames([loc], { type: 'region' }).of(cc) || cc; } catch (e) { return cc; } }
    function spraak(c) { try { return new Intl.DisplayNames([c], { type: 'language' }).of(c) || c; } catch (e) { return c; } }
    function cap(s, c) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
    // Current section: page language, and (for the English country sections) the country the page shows.
    function iSeksjonen(vist) {
      if (sek.lang !== 'en') return sidesprak === sek.lang;
      if (sidesprak !== 'en') return false;
      return !!vist && vist === sek.land;
    }
    function sidenLand() { var m = /^\/c\/([a-z]{2})\//.exec(p); if (m) return m[1].toUpperCase();
      var hj = { nb: 'NO', sv: 'SE', da: 'DK', de: 'DE' }[document.documentElement.getAttribute('data-sidesprak') || '']; if (hj) return hj;
      if (typeof window.GiveOwlLand !== 'undefined') return window.GiveOwlLand; var f = document.getElementById('fsNaa'); return f ? f.getAttribute('data-land') : null; }
    var ferdig = false;
    function vis() {
      if (ferdig) return; ferdig = true;
      var vist = sidenLand();
      // An English page whose country is unknown (guides, entries) is not a reason to suggest an English country section.
      if (sek.lang === 'en' && sidesprak === 'en' && !vist) return;
      if (iSeksjonen(vist)) return;
      var navnY = sek.land ? land(sek.land) + ' (' + cap(spraak(sek.lang)) + ')' : cap(spraak(sek.lang));
      var tekst = T.i.replace('{X}', land(funnet)), bytt = T.b.replace('{Y}', navnY);
      var st = document.createElement('style');
      st.textContent = '.go-lb{background:#FFF1C9;color:#1A2140;border-bottom:1px solid #E8D9A8;font:14px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:8px 16px;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;justify-content:center;text-align:center}' +
        '.go-lb a{color:#1F2A5C;font-weight:700}.go-lb button{font:inherit;background:none;border:1px solid #1F2A5C;color:#1F2A5C;border-radius:99px;padding:3px 12px;cursor:pointer}.go-lb small{flex-basis:100%;opacity:.8}';
      document.head.appendChild(st);
      var bar = document.createElement('div'); bar.className = 'go-lb'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', T.a); bar.setAttribute('dir', document.documentElement.getAttribute('dir') || 'ltr');
      var s1 = document.createElement('span'); s1.textContent = tekst;
      var a = document.createElement('a'); a.href = sek.url; a.textContent = bytt;
      var nei = document.createElement('button'); nei.type = 'button'; nei.textContent = T.n;
      bar.appendChild(s1); bar.appendChild(a); bar.appendChild(nei);
      if (funnet !== mal) { var sm = document.createElement('small'); sm.textContent = T.v; bar.appendChild(sm); }
      a.addEventListener('click', function () { lagre('banner', { v: 'bytt', til: mal }); lagre('lang', sek.lang === 'en' ? 'en' : sek.lang);
        if (sek.land) { var f = lagret('filter') || {}; f.land = sek.land; lagre('filter', f); } });
      nei.addEventListener('click', function () { lagre('banner', { v: 'lukk' }); if (bar.parentNode) bar.parentNode.removeChild(bar); });
      document.body.insertBefore(bar, document.body.firstChild);
    }
    // The front page re-renders for the visitor's country (forside.js); wait for that so "already in the right section" is judged on the final country.
    if (document.getElementById('fsNaa') && typeof window.GiveOwlLand === 'undefined') {
      document.addEventListener('giveowl:land', vis); window.addEventListener('load', function () { setTimeout(vis, 3000); });
    } else vis();
  })();
  // Installable web app + offline: only on https (or localhost)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
  }
})();
// nav 2026-10-29: country picker (details.landmeny) – search filter, close on outside click / Escape. Works without JS (plain links).
// G-049 (Claude 3.12): the language menu (details.landvelger) closes the same way, and opening one menu closes the other.
// G-052 (Claude 3.12): the search also matches the country's name in every site language, in its own language, in English and the code, without accents.
(function () {
  var m = document.querySelectorAll('details.landmeny, details.landvelger'); if (!m.length) return;
  function lukk(unntak) { for (var i = 0; i < m.length; i++) if (m[i] !== unntak) m[i].open = false; }
  document.addEventListener('click', function (e) { for (var i = 0; i < m.length; i++) if (m[i].open && !m[i].contains(e.target)) m[i].open = false; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { for (var i = 0; i < m.length; i++) if (m[i].open) { m[i].open = false; m[i].querySelector('summary').focus(); } } });
  var norm = function (t) { t = String(t || '').toLowerCase(); try { t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {} return t.replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/å/g, 'a').replace(/ß/g, 'ss'); };
  var SPR = ['en', 'nb', 'da', 'sv', 'fi', 'de', 'fr', 'es', 'it', 'nl', 'pl', 'pt', 'cs', 'tr', 'ja', 'ko', 'zh', 'hi', 'id', 'ar'];
  var EGET = { NO: 'nb', SE: 'sv', DK: 'da', FI: 'fi', IS: 'is', DE: 'de', AT: 'de', CH: 'de', FR: 'fr', BE: 'nl', NL: 'nl', ES: 'es', MX: 'es', IT: 'it', PT: 'pt', BR: 'pt', PL: 'pl', CZ: 'cs', TR: 'tr', JP: 'ja', KR: 'ko', IN: 'hi', ID: 'id', AE: 'ar', SA: 'ar' };
  var EKSTRA = { NO: 'noreg norwegen', GB: 'uk england storbritannia great britain', US: 'usa amerika america', AE: 'uae emiratene', CZ: 'tsjekkia czech republic' };
  var navnFor = function (cc) { var l = [cc, EKSTRA[cc] || ''], spr = SPR.concat(EGET[cc] ? [EGET[cc]] : []);
    if (window.Intl && Intl.DisplayNames) for (var i = 0; i < spr.length; i++) { try { l.push(new Intl.DisplayNames([spr[i]], { type: 'region' }).of(cc)); } catch (e) {} }
    return norm(l.join(' ')); };
  Array.prototype.forEach.call(m, function (d) {
    d.addEventListener('toggle', function () { if (d.open) lukk(d); });
    var s = d.querySelector('.lm-sok'), ingen = d.querySelector('.lm-ingen'); if (!s) return;
    s.hidden = false;
    var beriket = false;
    var berik = function () { if (beriket) return; beriket = true;
      Array.prototype.forEach.call(d.querySelectorAll('.lm-gruppe li > a[href^="/c/"]'), function (a) { var cc = (a.getAttribute('href').match(/^\/c\/([a-z]{2})\//) || [])[1]; a.setAttribute('data-sok', norm(a.getAttribute('data-sok') || '') + (cc ? ' ' + navnFor(cc.toUpperCase()) : '')); }); };
    d.addEventListener('toggle', function () { if (d.open) { berik(); if (window.matchMedia('(min-width:700px)').matches) s.focus(); } });
    s.addEventListener('input', function () {
      berik();
      var q = norm(s.value.trim()), n = 0;
      Array.prototype.forEach.call(d.querySelectorAll('.lm-gruppe'), function (g) {
        var synlig = 0;
        Array.prototype.forEach.call(g.querySelectorAll('li'), function (li) { var a = li.firstChild, ok = !q || (a.getAttribute('data-sok') || '').indexOf(q) >= 0; li.hidden = !ok; if (ok) synlig++; });
        g.hidden = !synlig; n += synlig;
      });
      if (ingen) ingen.hidden = n > 0;
    });
    s.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var a = d.querySelector('.lm-gruppe li:not([hidden]) a'); if (a) { e.preventDefault(); location.href = a.href; } } });
  });
})();

// v2 2026-11-29 (Kim t600u): the main tab bar is one swipeable row on mobile; keep the active tab in view.
// Same code is inline in the nav (scripts/lib/nav.mjs); this copy covers /e/ and /c/ files that R102 keeps with an older nav.
(function () {
  try {
    var ul = document.querySelector('.faner .fane-liste'), a = ul && ul.querySelector('.fane[aria-current]');
    if (!ul) return;
    var merk = function () { ul.classList.toggle('rullet', ul.scrollLeft > 4); ul.classList.toggle('slutt', ul.scrollLeft >= ul.scrollWidth - ul.clientWidth - 4); };
    if (a && ul.scrollWidth > ul.clientWidth + 2) { var r = a.getBoundingClientRect(), u = ul.getBoundingClientRect(); ul.scrollLeft = Math.max(0, ul.scrollLeft + (r.left - u.left) - (u.width - r.width) / 2); }
    merk(); ul.addEventListener('scroll', merk, { passive: true });
  } catch (e) {}
})();

// Claude G-001 (2026-11-29): one number everywhere. The build writes /assets/nav-tall.json (the «Åpne nå» count of each /c/<cc>/);
// pages that R102 kept with an older menu get today's numbers here: the tab, the «All» chip, the country picker and «See all N open».
(function () {
  try {
    if (!document.querySelector('.faner .f-konk .ant, .subnav-lenker .ant, .lm-n')) return;
    fetch('/assets/nav-tall.json?v=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (t) {
      if (!t) return;
      var egetLand = {};
      var ark = location.pathname.match(/^\/c\/([a-z]{2})\/$/);
      if (ark && document.querySelector('main h2#apne .ant')) egetLand[ark[1].toUpperCase()] = true;
      var fs = document.getElementById('fsNaa');
      if (fs) {
        var fl = fs.getAttribute('data-land');
        var fsh = document.querySelector('#fsInnhold .fs-tall a[href="/c/' + fl.toLowerCase() + '/"] b');
        if (fl && fsh && /^\d+$/.test(fsh.textContent.trim())) {
          var tab = document.querySelector('.faner a.f-konk[href="/c/' + fl.toLowerCase() + '/"] .ant');
          if (tab && tab.textContent.trim() === fsh.textContent.trim()) egetLand[fl] = true;
        }
      }
      var cc = function (href) { var m = /^\/c\/([a-z]{2})\/$/.exec(href || ''); return m ? m[1].toUpperCase() : null; };
      var sett = function (el, n) { if (el && n != null && el.textContent !== String(n)) el.textContent = String(n); };
      Array.prototype.forEach.call(document.querySelectorAll('.faner a.f-konk, .subnav-lenker a, .lm-panel a'), function (a) {
        var k = cc(a.getAttribute('href')); if (!k || t[k] == null) return;
        // G-173 (31.12.2026): keep the number in the HTML when this page itself shows that country's count.
        if (a.classList.contains('f-konk') && egetLand[k]) return;
        sett(a.querySelector('.ant, .lm-n'), t[k]);
      });
      Array.prototype.forEach.call(document.querySelectorAll('.relalle a.knapp'), function (a) {
        var k = cc(a.getAttribute('href')); if (!k || t[k] == null) return;
        var f = a.firstChild; if (f && f.nodeType === 3 && /\d+/.test(f.nodeValue)) f.nodeValue = f.nodeValue.replace(/\d+/, String(t[k]));
      });
    }).catch(function () {});
  } catch (e) {}
})();

// Claude G-100 (15.12): deadlines are counted in the country of the page, not the Norwegian date. One time zone per country
// (NZ Pacific/Auckland, AU Australia/Sydney, JP Asia/Tokyo, US/CA America/New_York …); other countries keep Europe/Oslo.
// The day used is the later of the country day and the Oslo day, so an entry is never shown as open after its deadline.
var GO_POTT = { nb: 'Totalt', no: 'Totalt', da: 'Samlet', sv: 'Totalt', de: 'Gesamtwert', en: 'Total', fi: 'Yhteensä', fr: 'Total', es: 'Total', it: 'Montepremi', nl: 'Totaal', pl: 'Łącznie', pt: 'Total', cs: 'Celkem', ja: '総額' }; // G-094: badge prefix when the amount is a pot/total
var GO_LANDSDAG = function () {
  var oslo; try { oslo = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Oslo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); } catch (e) { oslo = new Date().toISOString().slice(0, 10); }
  try {
    var p = location.pathname, m = /^\/c\/([a-z]{2})\//.exec(p), cc = m ? m[1] : '';
    if (!cc && /^\/e\//.test(p)) { var a = document.querySelector('p.sti a[href^="/c/"], nav.sti a[href^="/c/"]'); var m2 = a && /^\/c\/([a-z]{2})\//.exec(a.getAttribute('href') || ''); if (m2) cc = m2[1]; }
    var S = { nz: 'Pacific/Auckland', au: 'Australia/Sydney', jp: 'Asia/Tokyo', kr: 'Asia/Seoul', us: 'America/New_York', ca: 'America/Toronto', br: 'America/Sao_Paulo', mx: 'America/Mexico_City', za: 'Africa/Johannesburg', 'in': 'Asia/Kolkata' };
    if (!S[cc]) return oslo;
    var d = new Intl.DateTimeFormat('en-CA', { timeZone: S[cc], year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    return d > oslo ? d : oslo;
  } catch (e) { return oslo; }
};
// Claude G-006/G-007/G-003 (2026-11-29): list cards on /c/ pages. The build puts data-slutt/data-start/data-int on each card;
// here they get «Frist i dag» (red) / «i morgen» / «om X dager», the prize value as a badge, a «Se konkurransen» line
// (the whole card is clickable through its title link) and «In English» on worldwide entries. No JS: the card is as before.
// G-087 rest (Claude 11.–15.12): fr, it, nl, pl and ja added.
// G-087 (Claude 9.12): one wording for deadlines on cards, rows and /e/ pages, the same as the front page: «4 dager igjen» (not «Om 4 døgn», which reads like a start).
// n <= 1 keeps «Frist i dag» / «Frist i morgen». Languages not listed keep Intl.RelativeTimeFormat.
var GO_IGJEN = function (n, L, rtf) {
  var k = String(L || 'en').split('-')[0], T = { nb: '# dager igjen', no: '# dager igjen', nn: '# dagar att', da: '# dage tilbage', sv: '# dagar kvar', de: 'Noch # Tage', es: 'Quedan # días', fi: '# päivää jäljellä', en: '# days left', fr: 'Plus que # jours', it: 'Ancora # giorni', nl: 'Nog # dagen', pl: 'Jeszcze # dni', ja: 'あと#日' };
  if (n >= 2 && T[k]) return T[k].replace('#', n);
  var t = rtf ? rtf.format(n, 'day') : String(n); return t.charAt(0).toUpperCase() + t.slice(1);
};
(function () {
  try {
    var kort = document.querySelectorAll('article.oppf'); /* G-139 (2026-12-25): also cards without dates, so every card with a title link gets «Se konkurransen →» and is clickable */
    if (!kort.length) return;
    var L = document.documentElement.getAttribute('lang') || 'en', k2 = L.split('-')[0];
    var SE = { nb: 'Se konkurransen', sv: 'Se tävlingen', da: 'Se konkurrencen', de: 'Zum Gewinnspiel', fi: 'Katso arvonta', en: 'See the giveaway', fr: 'Voir le concours', es: 'Ver el sorteo', it: 'Vedi il concorso', nl: 'Bekijk de winactie', pl: 'Zobacz konkurs', pt: 'Ver o sorteio', tr: 'Çekilişi gör', ja: '詳細を見る', ko: '자세히 보기', zh: '查看详情', hi: 'देखें', id: 'Lihat kontes', ar: 'عرض المسابقة', cs: 'Zobrazit soutěž' };
    var ENG = { nb: 'På engelsk', sv: 'På engelska', da: 'På engelsk', de: 'Auf Englisch', fi: 'Englanniksi', fr: 'En anglais', es: 'En inglés', it: 'In inglese', nl: 'In het Engels', pl: 'Po angielsku', pt: 'Em inglês', tr: 'İngilizce', ja: '英語', ko: '영어', zh: '英文', hi: 'अंग्रेज़ी में', id: 'Bahasa Inggris', ar: 'بالإنجليزية', cs: 'V angličtině' };
    var idag = GO_LANDSDAG();
    var dager = function (d) { return Math.round((Date.parse(d + 'T12:00:00Z') - Date.parse(idag + 'T12:00:00Z')) / 864e5); };
    var rtf = null; try { rtf = new Intl.RelativeTimeFormat(L, { numeric: 'auto' }); } catch (e) {}
    var stor = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
    Array.prototype.forEach.call(kort, function (a) {
      if (a.getAttribute('data-pyntet')) return; a.setAttribute('data-pyntet', '1');
      var tags = a.querySelector('.tags'), lenke = a.querySelector('h3 a');
      if (!tags) { tags = document.createElement('p'); tags.className = 'tags'; var h3 = a.querySelector('h3'); if (h3) h3.parentNode.insertBefore(tags, h3.nextSibling); else return; }
      var merke = function (txt, cls) { var s = document.createElement('span'); s.className = 'tag ' + cls; s.textContent = txt; tags.insertBefore(s, tags.firstChild); return s; };
      var sl = a.getAttribute('data-slutt'), st = a.getAttribute('data-start'), apen = !st || dager(st) <= 0;
      if (sl && apen && rtf) { var n = dager(sl);
        if (n >= 0 && n <= 7) { var dt = a.querySelector('dl dt'); var frist = dt ? dt.textContent.trim() : '';
          merke(n <= 1 && frist ? frist + ' ' + rtf.format(n, 'day') : GO_IGJEN(n, L, rtf), n === 0 ? 'frist-idag' : n === 1 ? 'frist-snart' : 'frist-uke'); } }
      var v = a.querySelector('dd .verdi'); if (v) { var b = merke('🎁 ' + ((a.getAttribute('data-pott') || a.getAttribute('data-g29-pott')) /* G-159 */ && !/total|totalt|samlet|gesamtwert|yhteens|montepremi|totaal|łącznie|celkem|総額/i.test(v.textContent) ? (GO_POTT[k2] || GO_POTT.en) + ' ' : '') + v.textContent.replace(/^\s*\(|\)\s*$/g, '') /* G-145 (2026-12-26): no «Total $103,795 total» */, 'premie'); b.setAttribute('aria-hidden', 'true'); }
      if (a.getAttribute('data-int') && k2 !== 'en') { merke('🌍 ' + (ENG[k2] || 'English'), 'engelsk'); var h = a.querySelector('h3'); if (h) h.setAttribute('lang', 'en'); }
      if (lenke) { var se = document.createElement('p'); se.className = 'oppf-se'; se.setAttribute('aria-hidden', 'true'); se.textContent = (SE[k2] || SE.en) + (document.documentElement.dir === 'rtl' ? ' ←' : ' →'); a.appendChild(se); a.classList.add('oppf-klikk'); }
    });
  } catch (e) {}
})();

// G-041 (2026-12-02): the page must stay right even when a nightly build is missing. In the browser only (static HTML, title and H1 are not touched):
// open cards whose deadline is before today's Europe/Oslo date get «Ended» instead of «Open», are dimmed and moved to the end of their list
// (hidden on /dagens-luker/ and /todays-doors/), and are taken out of the number boxes and the «Open now» heading count.
// On the two «today's doors» pages the door number in the H1 is recomputed from today's date (1–24 December).
(function () {
  try {
    var idag = GO_LANDSDAG();
    var L = (document.documentElement.getAttribute('lang') || 'en').split('-')[0];
    var END = { nb: 'Avsluttet', da: 'Afsluttet', sv: 'Avslutad', de: 'Beendet', en: 'Ended', fi: 'Päättynyt', fr: 'Terminé', es: 'Finalizado', it: 'Concluso', nl: 'Afgelopen', pl: 'Zakończony', pt: 'Encerrado', tr: 'Sona erdi', ja: '終了', ko: '종료', zh: '已结束', hi: 'समाप्त', id: 'Berakhir', ar: 'انتهت', cs: 'Ukončeno' };
    var dagensSide = /^\/(dagens-luker|todays-doors)\/$/.test(location.pathname);
    var kort = document.querySelectorAll('article.oppf[data-slutt]'), antall = 0, forste = null;
    Array.prototype.forEach.call(kort, function (a) {
      var sl = a.getAttribute('data-slutt'); var apen = a.querySelector('.tag.apen');
      if (!sl || !apen || sl >= idag) return;
      var liste = a.parentNode;
      if (dagensSide) { a.hidden = true; a.style.display = 'none'; return; }
      apen.className = 'tag slutt'; apen.textContent = END[L] || END.en; a.style.opacity = '.6'; a.setAttribute('data-avsluttet', '1');
      var h = liste && liste.previousElementSibling; if (h && h.classList && h.classList.contains('delthode')) { var s = h.querySelector('.ant'); if (s && /^\d+$/.test(s.textContent)) s.textContent = Math.max(0, Number(s.textContent) - 1); }
      if (liste && liste.classList.contains('oppfliste')) liste.appendChild(a);
      antall++;
    });
    if (antall) {
      var tall = document.querySelector('.hub-tall');
      if (tall) { var bs = tall.querySelectorAll(':scope > a b, :scope > div.hub-tom b');
        [0, 1].forEach(function (i) { var b = bs[i]; if (b && /^\d+$/.test(b.textContent)) { var n = Math.max(0, Number(b.textContent) - antall); b.textContent = n; if (!n) b.parentNode.classList.add('hub-null'); /* G-086 */ if (!n && b.parentNode.tagName === 'A') { b.parentNode.removeAttribute('href'); b.parentNode.classList.add('hub-tom'); } } }); }
    }
    if (dagensSide && /^2026-12-(0[1-9]|1\d|2[0-4])$/.test(idag)) {
      var h1 = document.querySelector('main h1'), dag = String(Number(idag.slice(8)));
      if (h1 && /\d{1,2}\s*$/.test(h1.textContent)) h1.textContent = h1.textContent.replace(/\d{1,2}(\s*)$/, dag + '$1');
    }
  } catch (e) {}
})();

// G-048 (2026-12-02): logo is never machine-translated («Gi ugle»), and a «skip to content» link is the first focusable element (added here so no page needs a rebuild).
(function () {
  try {
    Array.prototype.forEach.call(document.querySelectorAll('a.logo'), function (l) { l.setAttribute('translate', 'no'); });
    var m = document.querySelector('main'); if (!m || !document.body || document.querySelector('.hopp-til-innhold')) return;
    if (!m.id) m.id = 'hovedinnhold'; if (!m.hasAttribute('tabindex')) m.setAttribute('tabindex', '-1');
    var T = { nb: 'Hopp til innhold', da: 'Hop til indhold', sv: 'Hoppa till innehåll', de: 'Zum Inhalt springen', en: 'Skip to content', fi: 'Siirry sisältöön', fr: 'Aller au contenu', es: 'Saltar al contenido', it: 'Vai al contenuto', nl: 'Naar de inhoud', pl: 'Przejdź do treści', pt: 'Ir para o conteúdo', tr: 'İçeriğe geç', ja: '本文へ移動', ko: '본문으로 이동', zh: '跳到内容', hi: 'सामग्री पर जाएँ', id: 'Lewati ke konten', ar: 'انتقل إلى المحتوى', cs: 'Přeskočit na obsah' };
    var a = document.createElement('a'); a.className = 'hopp-til-innhold'; a.href = '#' + m.id;
    a.textContent = T[(document.documentElement.getAttribute('lang') || 'en').split('-')[0]] || T.en;
    document.body.insertBefore(a, document.body.firstChild);
  } catch (e) {}
})();

// G-040 / G-041 (2026-12-02): /e/ pages get the same deadline badge as the lists («Frist i dag», «i morgen», «om X dager») next to «Open»,
// and an open entry whose deadline has passed (stale build) is shown as ended. The build puts data-frist on the article of an open entry.
(function () {
  try {
    var a = document.querySelector('article.oppf.stor[data-frist]'); if (!a) return;
    var tags = a.querySelector('.tags'), apen = a.querySelector('.tag.apen'); if (!tags || !apen) return;
    var L = (document.documentElement.getAttribute('lang') || 'en').split('-')[0];
    var idag = GO_LANDSDAG();
    var sl = a.getAttribute('data-frist'), n = Math.round((Date.parse(sl + 'T12:00:00Z') - Date.parse(idag + 'T12:00:00Z')) / 864e5);
    var END = { nb: 'Avsluttet', da: 'Afsluttet', sv: 'Avslutad', de: 'Beendet', en: 'Ended', fi: 'Päättynyt', fr: 'Terminé', es: 'Finalizado', it: 'Concluso', nl: 'Afgelopen', pl: 'Zakończony', pt: 'Encerrado', tr: 'Sona erdi', ja: '終了', ko: '종료', zh: '已结束', hi: 'समाप्त', id: 'Berakhir', ar: 'انتهت', cs: 'Ukončeno' };
    if (n < 0) { apen.className = 'tag slutt'; apen.textContent = END[L] || END.en; return; }
    if (n > 7) return;
    var rtf = new Intl.RelativeTimeFormat(document.documentElement.getAttribute('lang') || 'en', { numeric: 'auto' }), dt = { textContent: a.getAttribute('data-frist-lab') || '' };
    var tekst = rtf.format(n, 'day'); tekst = n <= 1 && dt.textContent ? dt.textContent.trim() + ' ' + tekst : GO_IGJEN(n, L, rtf);
    var s = document.createElement('span'); s.className = 'tag ' + (n === 0 ? 'frist-idag' : n === 1 ? 'frist-snart' : 'frist-uke'); s.textContent = tekst; apen.parentNode.insertBefore(s, apen.nextSibling);
  } catch (e) {}
})();

// G-040 (2026-12-02): the prize value in brackets is not repeated when the prize text already contains the same amount («… (ca. 15 000 kr) (15 000 kr)»).
// Done in the browser: the static text is unchanged (the unique-word count of the /e/ page decides its indexing).
(function () {
  try {
    var num = function (t) { return (String(t || '').match(/\d[\d.,'’\u00a0\u202f ]*\d|\d/g) || []).map(function (x) { return x.replace(/\D/g, ''); }).filter(function (x) { return x.length >= 2; }); };
    Array.prototype.forEach.call(document.querySelectorAll('dd .verdi, .radpremie .verdi'), function (v) { /* G-040 rest (3.12): compact rows too */
      var dd = v.parentNode, tekst = ''; Array.prototype.forEach.call(dd.childNodes, function (n) { if (n !== v && !(n.nodeType === 1 && n.classList.contains('verdi'))) tekst += n.textContent; });
      var a = num(v.textContent), t = num(tekst); if (a.length && a.every(function (x) { return t.indexOf(x) >= 0; })) v.hidden = true;
      /* G-159 (29.12): «(R$ 17.174,82) (R$ 17.175)» – the badge is the rounded form of an amount with cents */
      else if (a.length === 1 && (tekst.match(/\d[\d.,'’\u00a0\u202f ]*[.,]\d{2}(?!\d)/g) || []).some(function (x) { return String(Math.round(Number(x.replace(/\D/g, '')) / 100)) === a[0]; })) v.hidden = true;
    });
  } catch (e) {}
})();

// G-053 (Claude 3.12): compact rows (after the first 12 cards) get the same deadline badge as the cards («Om 3 døgn», «Frist i dag»).
// G-055 (3.12): the breadcrumb's «GiveOwl» is never machine-translated; a logo that fails to load falls back to the organiser's initials.
(function () {
  try {
    var L = document.documentElement.getAttribute('lang') || 'en';
    var idag = GO_LANDSDAG();
    var rtf = null; try { rtf = new Intl.RelativeTimeFormat(L, { numeric: 'auto' }); } catch (e) {}
    if (rtf) Array.prototype.forEach.call(document.querySelectorAll('.radliste li[data-slutt]'), function (li) {
      if (li.getAttribute('data-pyntet')) return; li.setAttribute('data-pyntet', '1');
      var sl = li.getAttribute('data-slutt'), n = Math.round((Date.parse(sl + 'T12:00:00Z') - Date.parse(idag + 'T12:00:00Z')) / 864e5), info = li.querySelector('.radinfo');
      if (!info || n < 0 || n > 7) return;
      var lab = li.getAttribute('data-frist-lab') || '', t = rtf.format(n, 'day');
      var b = document.createElement('span'); b.className = 'tag ' + (n === 0 ? 'frist-idag' : n === 1 ? 'frist-snart' : 'frist-uke');
      b.textContent = n <= 1 && lab ? lab + ' ' + t : GO_IGJEN(n, L, rtf);
      info.insertBefore(b, info.firstChild);
    });
    // G-055: Spanish pages write 4-digit amounts with a dot like the prize texts («2.800 €», not «2800 €»); shown text only, static HTML unchanged.
    if (/^es\b/.test(L)) Array.prototype.forEach.call(document.querySelectorAll('.verdi, .tag.premie'), function (v) { v.textContent = v.textContent.replace(/(^|[^\d.,])(\d)(\d{3})(?=\s?(€|EUR|\$|US\$|MXN|£|GBP))/g /* G-088 (9.12): also «2129 US$» */, '$1$2.$3'); });
    Array.prototype.forEach.call(document.querySelectorAll('.sti > a:first-child'), function (a) { if (/^\s*GiveOwl\s*$/.test(a.textContent)) a.setAttribute('translate', 'no'); });
    var init = function (img) { var alt = String(img.getAttribute('alt') || '').replace(/\s+logo$/i, '').trim(); if (!alt) return;
      var w = alt.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/), t = (w.length > 1 && w[1].length > 2 ? w[0].charAt(0) + w[1].charAt(0) : w[0].slice(0, 2)).toUpperCase();
      var s = document.createElement('span'); s.className = 'logo-init'; s.setAttribute('aria-hidden', 'true'); s.textContent = t; img.replaceWith(s); };
    Array.prototype.forEach.call(document.querySelectorAll('.arrlogo img, .ikon.logo img'), function (img) {
      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) init(img); else img.addEventListener('error', function () { init(img); });
    });
  } catch (e) {}
})();

// G-169 (31.12.2026): «closing today» shows the first four cards; all cards stay in the HTML and are visible without JavaScript.
(function () {
  try {
    var lister = document.querySelectorAll('.g169-liste[data-g169]');
    Array.prototype.forEach.call(lister, function (l) {
      var boks = l.nextElementSibling;
      var knapp = boks && boks.classList.contains('g169-mer') ? boks.querySelector('button') : null;
      if (!knapp) return;
      var apne = function () { l.removeAttribute('data-g169-lukket'); knapp.setAttribute('aria-expanded', 'true'); boks.hidden = true; };
      l.setAttribute('data-g169-lukket', '1');
      boks.hidden = false;
      knapp.addEventListener('click', function () {
        apne();
        var kort = l.querySelectorAll(':scope > article');
        if (kort[4]) { var a = kort[4].querySelector('h3 a'); if (a) a.focus({ preventScroll: true }); }
      });
      var mal = function () {
        if (!location.hash || location.hash.length < 2) return;
        var t; try { t = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { return; }
        if (t && l.contains(t) && l.getAttribute('data-g169-lukket') === '1') { apne(); t.scrollIntoView(); }
      };
      window.addEventListener('hashchange', mal);
      document.addEventListener('click', function (ev) {
        var a = ev.target.closest && ev.target.closest('a[href^="#"]'); if (!a) return;
        var id = a.getAttribute('href').slice(1), t = id && document.getElementById(id);
        if (t && l.contains(t)) apne();
      });
      mal();
    });
  } catch (e) {}
})();
