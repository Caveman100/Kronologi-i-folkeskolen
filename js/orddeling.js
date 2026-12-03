/* Orddeling i korttitlerne.
   Browsere har ikke altid dansk orddeling, og så bliver lange ord bare klippet over
   ("Ertebøllekultur / en"). Her sættes usynlige orddelingspunkter (blød bindestreg,
   \u00AD) i lange ord i kortenes titler. Browseren deler så kun dér og viser en
   bindestreg, fx "Ertebøl- / lekulturen". Ord, der kan være på linjen, ændres ikke synligt.
   Reglen er enkel: mellem to vokaler begynder den næste stavelse med den længste
   konsonantgruppe, et dansk ord kan begynde med (ku-ren, kul-tur, grund-lo-ven,
   jæ-ger-sten). Den rammer ikke altid rigtigt i sammensatte ord, men er god nok her.
   Jul-sættet røres ikke. Skal ligge efter sets/*.js og før js/spil.js i index.html. */
(function () {
  var Sets = window.TimelineSets;
  if (!Sets) return;
  var VOKAL = /[aeiouyæøåéüöä]/i;
  var MIN_ORD = 9;      // kortere ord deles ikke
  var MIN_KANT = 3;     // mindst så mange bogstaver før første og efter sidste deling
  // Konsonantgrupper, som danske ord kan begynde med (bl-, kr-, st-, str- ...)
  var START = ["bl","br","dr","fl","fr","gl","gr","kl","kn","kr","kv","pl","pr","sk","sl","sm","sn","sp","st","sv","tr","tv","skr","spl","spr","str"];

  function delOrd(ord) {
    if (ord.length < MIN_ORD || !/^[A-Za-zÆØÅæøåÉéÜüÖöÄä]+$/.test(ord)) return ord;
    var steder = [], i = 0, n = ord.length;
    while (i < n && !VOKAL.test(ord[i])) i++;          // første vokal
    while (i < n) {
      while (i < n && VOKAL.test(ord[i])) i++;         // vokalgruppe
      var k = i;
      while (k < n && !VOKAL.test(ord[k])) k++;        // konsonanter indtil næste vokal
      if (k >= n) break;                               // ingen vokal efter: slut
      // Den næste stavelse får den længste konsonantgruppe, et dansk ord kan begynde med
      var klynge = ord.slice(i, k).toLowerCase(), L = Math.min(3, klynge.length);
      while (L > 1 && START.indexOf(klynge.slice(-L)) < 0) L--;
      steder.push(k - L);
      i = k;
    }
    var ud = "", fra = 0;
    steder.forEach(function (p) {
      if (p < MIN_KANT || n - p < MIN_KANT) return;
      ud += ord.slice(fra, p) + "\u00AD"; fra = p;
    });
    return ud + ord.slice(fra);
  }

  Sets.list().forEach(function (def) {
    if (def.id === "jul") return;
    (def.cards || []).forEach(function (card) {
      if (typeof card.title === "string" && card.title.indexOf("\u00AD") < 0)
        card.title = card.title.replace(/[^\s\-–:,.()]+/g, delOrd);
    });
  });
})();
