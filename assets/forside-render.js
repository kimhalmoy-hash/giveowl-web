/* GiveOwl front page renderer. One source for both sides: scripts/bygg-seo.mjs runs it at build time
   (prerendered HTML for SEO and no-JS) and assets/forside.js runs it in the browser for the visitor's
   country, language, today's date and the seasonal theme. Plain ES5, no DOM access. */
(function (G) {
  var R = {};
  // ---------- seasonal theme by date (YYYY-MM-DD, Europe/Oslo) ----------
  // halloween: October. blackweek: Monday before Black Friday through Cyber Monday (wins over Christmas).
  // jul: 1 Nov - 26 Dec outside Black Week. noytral: the rest of the year.
  R.temaFor = function (d) {
    var y = +d.slice(0, 4), m = +d.slice(5, 7), dd = +d.slice(8, 10), t = Date.UTC(y, m - 1, dd);
    var f = new Date(Date.UTC(y, 10, 1)).getUTCDay(), bf = 1 + ((4 - f + 7) % 7) + 21 + 1; // 4th Thursday of November + 1
    if (t >= Date.UTC(y, 10, bf - 4) && t <= Date.UTC(y, 10, bf + 3)) return 'blackweek';
    if (m === 10) return 'halloween';
    if (m === 11 || (m === 12 && dd <= 26)) return 'jul';
    return 'noytral';
  };
  R.TEMAER = ['noytral', 'halloween', 'jul', 'blackweek'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function kort(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); var a = Array.from(s); return a.length <= n ? s : a.slice(0, n - 1).join('').replace(/[\s,.;:–-]+\S*$/, '') + '…'; }
function fastTall(t) {
  if (!t) return t;
  const NB = '\u00a0';
  const mult = 'million(?:er|en|s)?|Million(?:en)?|miljoner?|miljoonaa?|miljoonan|milionów|miliona|miliony|milion|milioni|milione|millones|millón|milhões|milhão|milj\\.?|milliard(?:er|en|s)?|milliarder|milliarder|miljarder|miljardia|billion(?:s)?|tusen|tuhat';
  const cur = '(?:kroner|kronor|kronen|kr\\.?|NOK|SEK|DKK|EUR|USD|NZD|AUD|CAD|GBP|CHF|PLN|CZK|ZAR|JPY|BRL|MXN|KRW|INR|euros?|dollars?|dollar|dollari|pund|pounds|frank|Francs|zł|Kč)';
  return String(t)
    .replace(/(?<![\d&#])(\d{1,3})(?:[ \u202f])(?=\d{3}(?!\d))/g, '$1' + NB)
    // subsequent groups: 1 000 000
    .replace(/(\d\u00a0\d{3})[ \u202f](?=\d{3}(?!\d))/g, '$1' + NB)
    .replace(new RegExp('(\\d)[ \\u202f]+(?=(?:(?:' + mult + ')(?![\\p{L}])|(?:' + cur + ')(?![\\p{L}])|(?:US|NZ|AU|CA)\\$|[€$£¥]))', 'gu'), '$1' + NB)
    .replace(new RegExp('((?:' + mult + '))[ \\u202f]+(?=(?:' + cur + ')(?![\\p{L}])|[€$£])', 'gu'), '$1' + NB)
    .replace(/(?<![\p{L}])((?:(?:NZ|US|AU|CA|A|C|S|HK|R)\$|[€$£¥₹]|CHF|EUR|USD|NOK|SEK|DKK|PLN|ZAR|GBP|kr\.?))[ \u202f]+(?=\d)/gu, '$1' + NB);
}

  function orgNavn(s) { return String(s || '').replace(/\s*\([^)]*\)\s*/g, ' ').trim(); }
  function initialer(s) {
    var w = orgNavn(s).replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean);
    if (!w.length) return '?';
    var a = Array.from(w[0]), b = w[1] ? Array.from(w[1])[0] : (a[1] || '');
    return (a[0] + b).toUpperCase();
  }
  // Arrangørens logo (lastet ned ved bygging til /assets/logos/), vist uendret i en hvit flis. Uten logo: initialer.
  function logoImg(e, cls) {
    if (!e.logo || !/^\/assets\/logos\/[a-z0-9-]+\.(webp|png)(\?v=[a-f0-9]+)?$/.test(e.logo)) return '';
    return '<span class="' + cls + '"><img src="' + esc(e.logo) + '" alt="' + esc(orgNavn(e.arrangor) + ' logo') + '"' + (e.logoW && e.logoH ? ' width="' + (+e.logoW) + '" height="' + (+e.logoH) + '"' : '') + ' loading="lazy" decoding="async"></span>';
  }
  R.logoImg = logoImg;
  function hash(s) { var h = 2166136261; s = orgNavn(s).toLowerCase(); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  // Organizer covers: palette x pattern x angle x initials position, picked deterministically from the organizer name.
  // [from, to, ink]; ink contrast on both stops is >= 3:1 (initials are large bold text).
  var PAL = [['#FFD6A5', '#FF9EAF', '#2B1530'], ['#A0E7E5', '#8FB2FF', '#14213D'], ['#C8F7C5', '#5FD4B4', '#0B3B2E'], ['#FFE29A', '#FFB65C', '#3A2200'],
    ['#E0C3FC', '#9CCBFC', '#24124A'], ['#FBC2EB', '#B39DE0', '#2E1446'], ['#B9FBC0', '#A5F3E4', '#0E3B33'], ['#FFCFD2', '#F1C0E8', '#4A1030'],
    ['#1F2A5C', '#3B5BDB', '#FFFFFF'], ['#5B2A86', '#C0398C', '#FFFFFF'], ['#065F46', '#0F9D6E', '#FFFFFF'], ['#9A3412', '#E2580C', '#FFFFFF'],
    ['#FDE68A', '#FCA5A5', '#3B1D0F'], ['#BAE6FD', '#C4B5FD', '#1E1B4B'], ['#14213D', '#3A4B96', '#FFD23F'], ['#F7931E', '#FFD23F', '#2A1600']];
  var VINKEL = [120, 135, 160, 205];
  R.cover = function (navn) { var h = hash(navn), p = PAL[h % PAL.length]; return { a: p[0], b: p[1], i: p[2], m: (h >>> 4) % 4, pos: (h >>> 6) % 3, v: VINKEL[(h >>> 8) % 4] }; };

  function dagerMellom(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5); }
  function dato(d, loc) { try { return new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z')); } catch (e) { return d; } }
  function penger(v, cur, loc) { try { return new Intl.NumberFormat(loc, { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(v); } catch (e) { return v + ' ' + cur; } }
  function flertall(v, n, loc) { if (v && typeof v === 'object') { var k = 'other'; try { k = new Intl.PluralRules(loc).select(n); } catch (e) {} v = v[k] || v.other || ''; } return String(v || '').replace('{n}', n); }
  function stor(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  function landNavn(cc, o) { if (cc === 'INT') return o.T.verden; try { return new Intl.DisplayNames([o.locale], { type: 'region' }).of(cc) || cc; } catch (e) { return cc; } }
  function aktiv(a) { return a.status === 'aktiv' ? 0 : 1; }
  function medSpons(l) { var sp = l.filter(function (e) { return e.sponset; }).slice(0, 2); return sp.concat(l.filter(function (e) { return sp.indexOf(e) < 0; })); }
  var HALLOWEEN = /hallowe|spook|skrem|skummel|grøss|grusel|gys|horror|pumpkin|gresskar|græskar|pumpa|kurpitsa|kürbis|citrouille|zucca|calabaza|abóbora|dyni/i;
  var BLACKWEEK = /black ?(week|friday|month)|cyber ?monday/i;

  function lister(o) {
    var land = o.land, idag = o.idag;
    var syn = o.alle.filter(function (e) { return (e.land === land || e.land === 'INT') && !e.kreverKjop && e.status !== 'utløpt' && !(e.slutt && e.slutt < idag); });
    var konk = syn.filter(function (e) { return e.type === 'konkurranse'; }).sort(function (a, b) { return aktiv(a) - aktiv(b) || (a.slutt || '9999').localeCompare(b.slutt || '9999') || a.tittel.localeCompare(b.tittel); });
    var jul = syn.filter(function (e) { return e.type === 'julekalender'; }).sort(function (a, b) { return aktiv(a) - aktiv(b) || (a.land === 'INT' ? 1 : 0) - (b.land === 'INT' ? 1 : 0) /* G-147 (2026-12-26): the country's own calendars before worldwide ones */ || (a.start || '9999').localeCompare(b.start || '9999') || a.tittel.localeCompare(b.tittel); });
    // G-147 (Claude 2026-12-26): Horde («100 000 kr hovedpremie …») has no premieVerdi in the data and was missing from «Største premier».
    // Read the main prize from the text only when it is explicitly called the main prize («hovedpremie»/«hovedgevinst»); the data file is not changed.
    konk = konk.map(function (e) { if (e.premieVerdi || e.land !== land) return e; var m = /(\d[\d\s .]*)\s*(kr|NOK)\s+hoved(?:premie|gevinst)|hoved(?:premie|gevinst)[^\d]{0,20}(\d[\d\s .]*)\s*(kr|NOK)/i.exec(e.premie || ''); if (!m) return e; var v = Number(String(m[1] || m[3]).replace(/[^\d]/g, '')); return v > 0 ? Object.assign({}, e, { premieVerdi: v, valuta: 'NOK' }) : e; });
    var ant = {}; konk.forEach(function (e) { if (e.premieVerdi && e.valuta) ant[e.valuta] = (ant[e.valuta] || 0) + 1; });
    var cur = Object.keys(ant).sort(function (a, b) { return ant[b] - ant[a]; })[0];
    var topp = konk.filter(function (e) { return e.premieVerdi && e.valuta === cur; }).sort(function (a, b) { return b.premieVerdi - a.premieVerdi; });
    var hall = konk.filter(function (e) { return (e.tags || []).indexOf('halloween') >= 0 || HALLOWEEN.test(e.tittel + ' ' + e.premie); });
    var bw = konk.filter(function (e) { return (e.tags || []).indexOf('black-friday') >= 0 || BLACKWEEK.test(e.tittel); });
    // Claude G-001: «frist innen 7 dager» counts like the country page's box (open, confirmed contests, purchase or not).
    var uke = o.alle.filter(function (e) { var d = e.slutt ? dagerMellom(idag, e.slutt) : -1; return (e.land === land || e.land === 'INT') && e.type === 'konkurranse' && e.status === 'aktiv' && e.bekreftet !== false && d >= 0 && d <= 7; }).length;
    // R28 (2026-11-01): the advent-calendar NUMBER is the hubs' number (confirmed + expected: every calendar that has not ended, purchase or not).
    // English front page (/): all countries, the same number as /advent-calendars/. Language pages: only the country's own calendars (no INT).
    // Under 3 the number is hidden (the cards stay). The cards themselves are unchanged.
    // Claude G-026 (30.11): unconfirmed calendars (bekreftet:false) are not counted, like the hubs (kalBek), so 79 vs 70 cannot happen.
    var glob = o.lang === 'en', julN = o.alle.filter(function (e) { return e.type === 'julekalender' && e.status !== 'utløpt' && e.bekreftet !== false && !(e.slutt && e.slutt < idag) && (glob || e.land === land); }).length;
    return { konk: konk, jul: jul, topp: topp, hall: hall, bw: bw, uke: uke, julN: julN >= 3 ? julN : null, julGlob: glob };
  }

  // G-172 (31.12.2026): mark prize values that the organiser describes as an upper limit.
  function opptilOrd(l) { var T = { en:'Up to', nb:'Opptil', sv:'Upp till', da:'Op til', de:'Bis zu', fi:'Enintään', fr:'Jusqu’à', es:'Hasta', it:'Fino a', nl:'Tot', pl:'Do', pt:'Até', cs:'Až', ja:'最大', ko:'최대', tr:'En fazla' }; return T[String(l || 'en').split('-')[0]] || T.en; }
  function opptil(e) {
    if (!e || !(e.premieVerdi > 0)) return false;
    var re = /(?:^|[^\p{L}])(?:up\s+to|opptil|inntil|bis\s+zu|jusqu[’']\s?à|upp\s+till|op\s+til|fino\s+a|hasta|tot\s+maximaal|nawet\s+do|aż\s+do)\s*(?:(?:NZ|US|AU|CA|A|C|S|HK|R)\$|[$€£¥₹]|kr\.?|CHF|EUR|USD|NZD|AUD|ZAR|NOK|SEK|DKK|PLN|GBP|CAD)?\s*(\d(?:[\d.,\u00a0\u202f ]*\d)?)/giu, m;
    while ((m = re.exec(String(e.premie || '')))) {
      var s = m[1].replace(/[\s\u00a0\u202f]/g, ''), mm = s.match(/^(.*)[.,](\d{1,2})$/);
      if (mm) s = mm[1].replace(/[.,]/g, '') + '.' + mm[2]; else s = s.replace(/[.,]/g, '');
      var v = Number(s); if (v && Math.abs(v - e.premieVerdi) <= Math.max(0.5, e.premieVerdi * 0.001)) return true;
    }
    return false;
  }
  function kortHtml(e, o) {
    // Claude G-003: worldwide (INT) entries are written in English (README content rule); on other languages they say so.
    var eng = e.land === 'INT' && o.lang !== 'en' && !!o.T.engelsk;
    var T = o.T, c = R.cover(e.arrangor), logo = logoImg(e, 'fs-logo'), snart = e.type === 'konkurranse' && e.slutt && dagerMellom(o.idag, e.slutt) <= 3;
    var merke = e.sponset ? '<span class="fs-merke fs-ann">' + esc(T.spons) + '</span>' : snart ? '<span class="fs-merke fs-snart">' + esc(T.snart) + '</span>' : e.funnet === o.idag ? '<span class="fs-merke fs-ny">' + esc(T.ny) + '</span>' : '';
    var verdi = e.premieVerdi && e.valuta ? '<span class="fs-verdi">' + esc((opptil(e) ? opptilOrd(o.lang) + ' ' : '') + penger(e.premieVerdi, e.valuta, o.locale)) + '</span>' : '';
    // Claude G-002 (2026-11-29): an entry whose start date is today or earlier is open, not «Kommer» (also between builds: the browser re-renders with today's date).
    var apen = e.status !== 'kommer' ? (e.start ? e.start <= o.idag : true) : (e.start ? e.start <= o.idag : false);
    var tid = (e.type === 'julekalender' || e.status === 'kommer') && !apen ? (e.start ? T.kommer + (T.kol || ':') + ' ' + dato(e.start, o.locale) : T.kommer) : e.slutt ? T.frist + (T.kol || ':') + ' ' + dato(e.slutt, o.locale) : '';
    var igjen = '';
    if (e.type === 'julekalender' && apen && T.apen) igjen = e.start === o.idag && T.apnerIdag ? T.apnerIdag : T.apen;
    if (e.type === 'konkurranse' && e.slutt && apen) { var n = dagerMellom(o.idag, e.slutt); igjen = n <= 0 ? stor(T.idag) : n === 1 ? stor(T.imorgen) : flertall(T.igjen, n, o.locale); }
    return '<a class="fs-kort" href="/e/' + encodeURIComponent(e.id) + '/">' +
      '<div class="fs-cover fs-m' + c.m + (logo ? ' fs-medlogo' : ' fs-pos' + c.pos) + '" style="--ca:' + c.a + ';--cb:' + c.b + ';--ci:' + c.i + ';--cv:' + c.v + 'deg">' + (logo || '<span class="fs-ini" aria-hidden="true">' + esc(initialer(e.arrangor)) + '</span>') + merke + verdi + '</div>' +
      '<div class="fs-kropp"><div class="fs-org" dir="auto">' + (e.land === 'INT' ? '🌍 ' : '') + esc(kort(orgNavn(e.arrangor), 40)) + (eng ? ' <span class="fs-sprak">' + esc(T.engelsk) + '</span>' : '') + '</div><h3 dir="auto"' + (eng ? ' lang="en"' : '') + '>' + esc(fastTall(kort(e.tittel, 72))) + '</h3><p dir="auto"' + (eng ? ' lang="en"' : '') + '>' + esc(kort(e.premie, 110)) + '</p>' +
      (o.K && o.K.vilkar && o.K.vilkar[e.id] ? '<div class="fs-vilkar"><span class="fs-vilkar-t">' + o.K.vilkar[e.id].map(esc).join('</span><span class="fs-vilkar-t">') + '</span></div>' : '') +
      '<div class="fs-fot">' + (tid ? '<span class="fs-frist' + (snart ? ' fs-rod' : '') + '">' + esc(tid) + '</span>' : '') + (igjen ? '<span class="fs-igjen">' + esc(igjen) + '</span>' : '') + '</div></div></a>';
  }
  function alleLenke(o, type, n, url) { return '<a class="fs-alle" href="' + (url || '/browse/?land=' + o.land + '&amp;fane=' + type) + '">' + esc(o.T.alle) + (n != null ? ' (' + n + ')' : '') + ' ' + (o.lang === 'ar' ? '←' : '→') + '</a>'; }
  function hode(tittel, n, lenke) { return '<div class="fs-hode"><h2>' + tittel + (n != null ? ' <span class="fs-ant">' + n + '</span>' : '') + '</h2>' + (lenke || '') + '</div>'; }

  R.helt = function (o) {
    var T = o.T, L = lister(o), pill;
    if (o.tema === 'jul' || (o.tema === 'halloween' && L.jul.length)) pill = '🎄 ' + esc(T.jul) + (L.julN ? ' · ' + L.julN : ''); // R28: hub number, hidden under 3
    else if (o.tema === 'halloween') pill = '🎃 ' + esc(T.hall);
    else if (o.tema === 'blackweek') pill = '🏷️ Black Week';
    else pill = esc(T.oppdatert.replace('{d}', dato(o.bygget || o.idag, o.locale)));
    return '<span class="fs-etikett"><i aria-hidden="true"></i>' + pill + '</span>';
  };
  // o.usa: '' normally. On a language page without listings of its own (nl, fr, pl, it, es, fi ...) the US contests are not shown by
  // default: 'skjul' = only the country chips and a labelled box with a button; 'merk' = the US list, labelled as US contests.
  R.innhold = function (o) {
    var T = o.T, K = o.K, h = '', skjul = o.usa === 'skjul';
    // Redesign 2026-10-30 (fase 3): the flag chip row is gone; the flags live in the country picker (menu) and the footer.
    var chips = function () { return ''; };
    var chipsGammel = function (forst) { return '<div class="fs-land" role="group" aria-label="' + esc(T.land) + '">' + (forst ? [o.land].concat(K.land.filter(function (x) { return x !== o.land; })) : K.land).map(function (x) {
      return '<a class="fs-landchip" data-cc="' + x + '" href="/c/' + x.toLowerCase() + '/"' + (forst && x === o.land ? ' aria-current="true"' : '') + '>' + (K.flagg[x] || '') + ' ' + esc(landNavn(x, o)) + '</a>'; }).join('') + '</div>'; };
    if (skjul) return chips(false) + '<section class="fs-sek fs-usa"><div class="fs-usa-boks"><h2><span aria-hidden="true">' + (K.flagg.US || '') + '</span> ' + esc(T.usa_h) + '</h2><p>' + esc(T.usa_u) + '</p><a class="fs-knapp fs-usa-vis" href="/c/us/">' + esc(T.usa_vis) + '</a></div></section>';
    var L = lister(o), ln = landNavn(o.land, o);
    h += chips(true);
    if (o.usa === 'merk') h += '<p class="fs-usa-merk"><b>' + (K.flagg.US || '') + ' ' + esc(T.usa_h) + '.</b> ' + esc(T.usa_u) + '</p>';
    var t0 = L.topp[0];
    // Claude G-001: the first number is the tab's number (the «Åpne nå» count of /c/<cc>/, from o.apne written by the build); G-012: every box is a link.
    var nK = o.apne && o.apne[o.land] != null ? o.apne[o.land] : L.konk.length, lc = String(o.land || '').toLowerCase();
    var landHref = K.land && K.land.indexOf(o.land) >= 0 ? '/c/' + lc + '/' : '/browse/?land=' + o.land + '&amp;fane=konkurranse';
    var julHref = L.julGlob ? '/advent-calendars/' : (K.kal && K.kal[o.land]) || '/browse/?land=' + o.land + '&amp;fane=julekalender';
    var ukeHref = K.snart && K.snart.indexOf(o.land) >= 0 ? '/c/' + lc + '/ending-soon/' : landHref;
    var boks = function (href, b, lab) { return '<a href="' + href + '"><b>' + b + '</b><span>' + esc(lab) + '</span></a>'; };
    h += '<div class="fs-tall">' + boks(landHref, nK, T.konk) + (L.julN ? boks(julHref, L.julN, T.jul) : '') +
      boks(ukeHref, (K.ukeLand && K.bygget === o.idag && K.ukeLand[o.land] != null ? K.ukeLand[o.land] : L.uke), T.uke) + (t0 ? boks(L.topp.length >= 3 ? '#fs-topp' : landHref, esc((function () { var f = L.topp.filter(function (e) { return !opptil(e); })[0] || t0; return (opptil(f) ? opptilOrd(o.lang) + ' ' : '') + penger(f.premieVerdi, f.valuta, o.locale); })()), T.topp) : '') + '</div>';
    var julLenke = alleLenke(o, 'julekalender', L.julN, L.julGlob ? '/advent-calendars/' : null); // R28: on / the number is all countries, so it links to /advent-calendars/
    var julVist = false, rad = function (l) { return '<div class="fs-rad">' + l.map(function (e) { return kortHtml(e, o); }).join('') + '</div>'; };
    if (o.tema === 'jul' && L.jul.length) { julVist = true; h += '<section class="fs-sesong fs-ses-jul">' + hode('🎄 ' + esc(T.jul), L.julN, julLenke) + rad(L.jul.slice(0, 12)) + '</section>'; }
    else if (o.tema === 'halloween' && L.hall.length >= 2) h += '<section class="fs-sesong fs-ses-halloween">' + hode('🎃 ' + esc(T.hall), L.hall.length) + rad(L.hall.slice(0, 12)) + '</section>';
    else if (o.tema === 'blackweek' && L.bw.length >= 2) h += '<section class="fs-sesong fs-ses-blackweek">' + hode('Black Week', L.bw.length) + rad(L.bw.slice(0, 12)) + '</section>';
    var hjemNb = o.lang === 'nb' && o.land === 'NO';
    if (hjemNb) {
      // Norwegian front page: Norwegian advent calendars first, then the newest open Norwegian contests (not 'ending soon').
      if (!julVist && L.jul.length) { julVist = true; h += '<section class="fs-sek">' + hode('🎄 ' + esc(T.jul), L.julN, julLenke) + rad(L.jul.slice(0, 12)) + '</section>'; }
      var nye = L.konk.filter(function (e) { return e.status === 'aktiv' && e.land === 'NO'; }).slice().sort(function (a, b) { return (b.funnet || '').localeCompare(a.funnet || '') || (b.slutt || '9999').localeCompare(a.slutt || '9999'); }).slice(0, 8);
      if (nye.length) h += '<section class="fs-sek">' + hode('🆕 Nye konkurranser i Norge', null, alleLenke(o, 'konkurranse', nK, landHref)) + '<div class="fs-kgrid">' + nye.map(function (e) { return kortHtml(e, o); }).join('') + '</div></section>';
    }
    var snart = hjemNb ? [] : medSpons(L.konk.filter(function (e) { return e.status === 'aktiv'; })).slice(0, 8);
    if (snart.length) h += '<section class="fs-sek">' + hode('🔥 ' + esc(T.slutter.replace('{land}', ln)), null, alleLenke(o, 'konkurranse', nK, landHref)) + '<div class="fs-kgrid">' + snart.map(function (e) { return kortHtml(e, o); }).join('') + '</div></section>';
    if (!julVist && L.jul.length) h += '<section class="fs-sek">' + hode('🎄 ' + esc(T.jul), L.julN, julLenke) + rad(L.jul.slice(0, 12)) + '</section>';
    if (L.topp.length >= 3) h += '<section class="fs-sek" id="fs-topp">' + hode('🏆 ' + esc(T.topp)) + '<p class="fs-under">' + esc(T.topp_u) + '</p><ol class="fs-toppliste">' + L.topp.slice(0, 6).map(function (e, i) {
      return '<li><a class="fs-t5" href="/e/' + encodeURIComponent(e.id) + '/"><span class="fs-rank" aria-hidden="true">' + (i + 1) + '</span><span class="fs-t5t">' + logoImg(e, 'fs-t5l') + '<span class="fs-t5x"><b dir="auto">' + esc(fastTall(kort(e.tittel, 70))) + '</b><small dir="auto">' + esc(kort(orgNavn(e.arrangor), 40)) + (e.slutt ? ' · ' + esc(T.frist + ': ' + dato(e.slutt, o.locale)) : '') + '</small></span></span><span class="fs-v">' + esc((opptil(e) ? opptilOrd(o.lang) + ' ' : '') + penger(e.premieVerdi, e.valuta, o.locale)) + '</span></a></li>'; }).join('') + '</ol></section>';
    return h;
  };
  G.GiveOwlForside = R;
})(typeof globalThis !== 'undefined' ? globalThis : this);
