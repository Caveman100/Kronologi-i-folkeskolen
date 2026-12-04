// Video i (?)-boksen.
// Et kort kan have feltet "video": {"id": "<YouTube-id>", "title": "...", "channel": "..."}.
// Så viser (?)-boksen øverst en mørk flade (før kortet er lagt uden videoens titel) med en afspil-knap. Der hentes
// intet fra YouTube, før eleven trykker. Først da indsættes YouTube-afspilleren
// (fra youtube-nocookie.com). Når boksen lukkes, fjernes afspilleren, så lyden stopper.
// Mens videoen spiller, holder baggrundsmusikken pause (flaget window.epokeVideoSpiller).
// js/spil.js kalder window.epokeVideo(dialog, kort), hver gang (?)-boksen åbnes.
// Indstillinger: visVideoer og videoAdresse i indstillinger.js. Udseende: css/spil.css, DEL 29.
(function () {
  var INDST = window.EPOKE_INDSTILLINGER || {};
  var ADRESSE = INDST.videoAdresse || "https://www.youtube-nocookie.com/embed/";

  // Et YouTube-id er altid 11 tegn: bogstaver, tal, - og _.
  function gyldigtId(id) {
    return typeof id === "string" && /^[A-Za-z0-9_-]{11}$/.test(id);
  }

  // Fjern en afspiller, der allerede kører, og gør feltet klar til et nyt kort.
  function nulstil(felt) {
    felt.innerHTML = "";
    felt.hidden = true;
    // Videoen er væk: baggrundsmusikken må spille igen (js/spil.js kigger efter flaget).
    window.epokeVideoSpiller = false;
  }

  // Byg fladen med afspil-knappen (der hentes intet fra YouTube her).
  // medTitel = false, før kortet er lagt: titlen afslører tit årstallet, så der står
  // kun "Se en video om emnet". (Når videoen startes, viser YouTube selv titlen.)
  function visKnap(felt, video, medTitel) {
    var titelTekst = medTitel && video.title ? video.title : "Se en video om emnet";
    var knap = document.createElement("button");
    knap.type = "button";
    knap.className = "video-start";
    knap.setAttribute("aria-label", "Afspil videoen: " + titelTekst);

    var ikon = document.createElement("span");
    ikon.className = "video-ikon";
    ikon.setAttribute("aria-hidden", "true");

    var tekst = document.createElement("span");
    tekst.className = "video-tekst";
    var titel = document.createElement("strong");
    titel.textContent = titelTekst;
    var kanal = document.createElement("small");
    kanal.textContent = "Video på YouTube" + (video.channel ? " · " + video.channel : "");
    tekst.appendChild(titel);
    tekst.appendChild(kanal);

    knap.appendChild(ikon);
    knap.appendChild(tekst);
    knap.addEventListener("click", function () { afspil(felt, video); });
    felt.appendChild(knap);
    felt.hidden = false;
  }

  // Skift knappen ud med YouTube-afspilleren, som starter med det samme.
  // Er spillet åbnet direkte som fil (file://), nægter YouTube at afspille inde i
  // siden (fejl 153, fordi siden ikke har nogen adresse). Så åbnes videoen på
  // YouTube i en ny fane i stedet. På den udgivne side (https://) afspilles den i boksen.
  function afspil(felt, video) {
    // Stop baggrundsmusikken, så den ikke spiller oven i videoen. Den starter igen,
    // når (?)-boksen lukkes (se nulstil).
    window.epokeVideoSpiller = true;
    if (location.protocol === "file:") {
      window.open("https://www.youtube.com/watch?v=" + video.id, "_blank", "noopener");
      return;
    }
    var ramme = document.createElement("iframe");
    ramme.src = ADRESSE + video.id + "?autoplay=1&rel=0&modestbranding=1";
    ramme.title = video.title || "Video";
    ramme.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    ramme.allowFullscreen = true;
    ramme.referrerPolicy = "strict-origin-when-cross-origin";
    felt.innerHTML = "";
    felt.appendChild(ramme);
  }

  // vist = er kortets årstal vist (kortet er lagt, eller vi er i Lær)? Ellers skjules
  // videoens titel på fladen, for den afslører tit årstallet.
  window.epokeVideo = function (dialog, kort, vist) {
    var felt = dialog.querySelector(".info-video");
    if (!felt) {
      felt = document.createElement("div");
      felt.className = "info-video";
      // Videoen står øverst i boksen, over kortet og teksten.
      dialog.insertBefore(felt, dialog.firstChild);
      // Luk boksen: fjern afspilleren, så videoen ikke spiller videre i baggrunden.
      dialog.addEventListener("close", function () { nulstil(felt); });
    }
    nulstil(felt);
    var video = kort && kort.video;
    if (INDST.visVideoer === false || !video || !gyldigtId(video.id)) return;
    visKnap(felt, video, !!vist);
    // Har eleven trykket på ▶ på Se tidslinjen (js/quiz.js), starter videoen med det samme.
    if (window.epokeVideoStartStraks) { window.epokeVideoStartStraks = false; afspil(felt, video); }
  };
})();
