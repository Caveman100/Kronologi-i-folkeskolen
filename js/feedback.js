/* Feedback og kontakt.
   Feedbackboksen (#feedback-dialog i index.html) har tre farver (rød, gul, grøn) og et tekstfelt.
   Den åbnes fra tre steder:
     - forsiden: knappen "Feedback"
     - kortets (i)-boks: knappen "Ændringsforslag" under kortet (kortets id og titel sendes med)
     - resultatet efter et spil: knappen "Giv feedback"
   Svaret sendes til relayen (feedbackAdresse i indstillinger.js) og læses på /feedback.
   Intet gemmes i browseren. Relayen tager højst 300 forslag pr. døgn fra samme netværk.
   "Kontakt" på forsiden viser kontaktEmail fra indstillinger.js (skjult, hvis den er tom).
   Udseende: css/spil.css, DEL 38. */
(function () {
  var INDST = window.EPOKE_INDSTILLINGER || {};
  var dlg = document.getElementById("feedback-dialog");
  if (!dlg) return;
  var form = dlg.querySelector("form");
  var tekst = dlg.querySelector("#feedback-tekst");
  var status = dlg.querySelector(".feedback-status");
  var kortLinje = dlg.querySelector(".feedback-kort");
  var send = dlg.querySelector('button[type="submit"]');
  var aktuel = {sted: "forside"};

  function aaben(hvad) {
    aktuel = hvad;
    form.reset();
    status.textContent = "";
    send.disabled = false;
    var titel = hvad.kort ? String(hvad.kort.title || "").replace(/\u00AD/g, "") : "";
    kortLinje.textContent = titel ? "Om kortet: " + titel : "";
    kortLinje.hidden = !titel;
    dlg.showModal();
  }
  window.EpokeFeedback = {aaben: aaben};

  dlg.querySelector(".feedback-luk").addEventListener("click", function () { dlg.close(); });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var farve = (form.querySelector('input[name="farve"]:checked') || {}).value;
    var besked = tekst.value.trim();
    if (!farve && !besked) { status.textContent = "Vælg en farve eller skriv et forslag."; return; }
    var data = {sted: aktuel.sted, farve: farve, tekst: besked};
    if (aktuel.kort) { data.kort = aktuel.kort.id; data.kortTitel = String(aktuel.kort.title || "").replace(/\u00AD/g, ""); }
    send.disabled = true;
    status.textContent = "Sender …";
    fetch(INDST.feedbackAdresse, {method: "POST", body: JSON.stringify(data), headers: {"Content-Type": "text/plain"}})
      .then(function (svar) {
        if (svar.ok) { form.reset(); status.textContent = "Tak! Din feedback er sendt."; return; }
        send.disabled = false;
        status.textContent = svar.status === 429
          ? "Der er sendt meget feedback fra jeres netværk i dag. Prøv igen i morgen."
          : "Det lykkedes ikke at sende. Prøv igen senere.";
      })
      .catch(function () { send.disabled = false; status.textContent = "Det lykkedes ikke at sende. Er du på nettet?"; });
  });

  // Forsiden: Feedback og Kontakt.
  document.getElementById("btn-feedback")?.addEventListener("click", function () { aaben({sted: "forside"}); });
  var kontaktKnap = document.getElementById("btn-kontakt"), kontakt = document.getElementById("kontakt-dialog");
  if (kontaktKnap && kontakt && INDST.kontaktEmail) {
    var link = kontakt.querySelector("#kontakt-mail");
    link.textContent = INDST.kontaktEmail;
    link.href = "mailto:" + INDST.kontaktEmail;
    kontaktKnap.hidden = false;
    kontaktKnap.addEventListener("click", function () { kontakt.showModal(); });
  }

  // Kortets (i)-boks: js/spil.js kalder denne, hver gang boksen åbnes (boks = feltet med kortet).
  window.epokeFeedbackKort = function (boks, kort) {
    var knap = document.createElement("button");
    knap.type = "button";
    knap.className = "link-btn info-forslag";
    knap.textContent = "Ændringsforslag";
    knap.addEventListener("click", function () { aaben({sted: "kort", kort: kort}); });
    boks.appendChild(knap);
  };

  // Resultatet: boksen skrives forfra af js/spil.js, så knappen sættes ind, hver gang den ændres.
  var slut = document.getElementById("end-box");
  if (slut) new MutationObserver(function () {
    if (!slut.childElementCount || slut.querySelector(".feedback-knap")) return;
    var knap = document.createElement("button");
    knap.type = "button";
    knap.className = "link-btn feedback-knap";
    knap.textContent = "Giv feedback";
    knap.addEventListener("click", function () { aaben({sted: "resultat"}); });
    slut.appendChild(knap);
  }).observe(slut, {childList: true});
})();
