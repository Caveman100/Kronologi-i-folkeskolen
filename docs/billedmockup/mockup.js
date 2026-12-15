const commons = "https://commons.wikimedia.org/wiki/File:";
const billeder = [
  {
    id: "katedral", titel: "Gotischer Dom am Wasser", kunstner: "Karl Friedrich Schinkel",
    fil: "1813_Schinkel_Gotischer_Dom_am_Wasser_anagoria.JPG",
    forside: ["51% 47%", "54% 18%", [.77, .17, .93], "#80522918", -1],
    spil: ["44% 34%", [.64, .18, .80], .84]
  },
  {
    id: "maane", titel: "Mondaufgang am Meer", kunstner: "Caspar David Friedrich",
    fil: "Caspar_David_Friedrich_-_Mondaufgang_am_Meer_-_Google_Art_Project.jpg",
    forside: ["56% 65%", "55% 26%", [.90, .12, 1.05], "#7750230f"],
    spil: ["50% 67%", [.83, .10, 1.04], .92]
  },
  {
    id: "arkitekt", titel: "The Architect’s Dream", kunstner: "Thomas Cole",
    fil: "Thomas_Cole_-_Architect’s_Dream_-_Google_Art_Project.jpg",
    forside: ["50% 46%", "68% 15%", [.80, .12, .87], "#69482014"],
    spil: ["52% 39%", [.57, .20, .71], .77]
  },
  {
    id: "danmark", titel: "Dania Regnum", kunstner: "Willem og Joan Blaeu",
    fil: "Blaeu_1645_-_Dania_Regnum.jpg",
    forside: ["50% 30%", "70% 8%", [.52, .24, .67], "#63381b30"],
    spil: ["52% 30%", [.45, .32, .70], .67]
  },
  {
    id: "lundbye", titel: "Aftenlandskab med får på en kæmpehøj", kortTitel: "Aftenlandskab med får", kunstner: "Johan Thomas Lundbye",
    fil: "Johan_Thomas_Lundbye,_Aftenlandskab_med_får_på_en_kæmpehøj,_1845,_KMS504,_Statens_Museum_for_Kunst.jpg",
    forside: ["49% 45%", "72% 20%"],
    spil: ["49% 45%", [.72, .15, .95], .87],
    licens: "CC0"
  },
  {
    id: "oedelaeggelse", titel: "Destruction", kunstner: "Thomas Cole",
    fil: "Cole_Thomas_The_Course_of_Empire_Destruction_1836.jpg",
    forside: ["54% 17%", "74% 12%", [.83, .11, .94, .95], "#75452312"],
    spil: ["51% 13%", [.43, .26, .69, .83], .71]
  },
  {
    id: "vildmark", titel: "The Savage State", kunstner: "Thomas Cole",
    fil: "Cole_Thomas_The_Course_of_Empire_The_Savage_State_1836.jpg",
    forside: ["49% 42%", "61% 10%", [.74, .13, .96, .95], "#7b4c2114"],
    spil: ["48% 31%"]
  },
  {
    id: "arkadien", titel: "The Arcadian or Pastoral State", kunstner: "Thomas Cole",
    fil: "Cole_Thomas_The_Course_of_Empire_The_Arcadian_or_Pastoral_State_1836.jpg",
    forside: ["51% 47%", "58% 10%", [.67, .19, .89], "#8053241b"],
    spil: ["47% 41%", [.52, .24, .78], .80]
  },
  {
    id: "storhed", titel: "The Consummation of Empire", kunstner: "Thomas Cole",
    fil: "Cole_Thomas_The_Consummation_The_Course_of_the_Empire_1836.jpg",
    forside: ["50% 13%", "58% 10%", [.61, .19, .77], "#70461e26"],
    spil: ["50% 12%", [.43, .27, .64], .70]
  },
  {
    id: "ruiner", titel: "Desolation", kunstner: "Thomas Cole",
    fil: "Cole_Thomas_The_Course_of_Empire_Desolation_1836.jpg",
    forside: ["50% 46%", "38% 13%", [.77, .13, .91], "#6f4a2217"],
    spil: ["50% 46%", [.65, .18, .85], .86]
  },
  // Vejle-udgaven (forslag til Vejle Stadsarkiv). Uden forside/spil bruges standardværdierne.
  { id: "vejle-boesen", gruppe: "Vejle", kortTitel: "Udsigt til Vejle og fjorden (ca. 1850)", titel: "Udsigt til Vejle og Vejle Fjord", kunstner: "August Wilhelm Boesen",
    fil: "August_Wilhelm_Boesen_-_Udsigt_til_Vejle_og_Vejle_Fjord.png" },
  { id: "vejle-skovgaard", gruppe: "Vejle", kortTitel: "Udsigt over Vejle (1852)", titel: "Udsigt over Vejle", kunstner: "P. C. Skovgaard",
    fil: "Udsigt_over_Vejle_(1852).jpg" },
  { id: "vejle-norr", gruppe: "Vejle", kortTitel: "Vejle set fra nord, træsnit (1875)", titel: "Utsigt af staden Veile, från norr", kunstner: "Ukendt kunstner",
    fil: "Utsigt_af_staden_Veile,_från_norr_-_Nordiska_taflor_-_no-nb_digibok_2014031428011-194.jpg" },
  { id: "vejle-soya", gruppe: "Vejle", kortTitel: "Sommermorgen ved Vejle Fjord (1887)", titel: "Sommermorgen ved Vejle Fjord", kunstner: "C. M. Soya-Jensen",
    fil: "C.M._Soya-Jensen_-_Sommermorgen_ved_Vejle_Fjord_-_1887.png" },
  { id: "vejle-torvegade", gruppe: "Vejle", kortTitel: "Torvegade, foto (1888)", titel: "Torvegade, Vejle", kunstner: "Peter Lorents Fangel",
    fil: "Torvegade,_Vejle,_1888.jpg" },
  { id: "vejle-slottmoller", gruppe: "Vejle", kortTitel: "Sankt Hans aften ved Vejle Fjord (1904)", titel: "Sankt Hans aften ved Vejle Fjord", kunstner: "Harald Slott-Møller",
    fil: "Harald_Slott-Moller_Sankt_Hans_aften_ved_Vejle_Fjord_1904.jpg", licens: "CC0" },
  { id: "vejle-1909", gruppe: "Vejle", kortTitel: "Vejle, foto (1909)", titel: "Vejle, 1909", kunstner: "Peter Elfert",
    fil: "Vejle,_1909.jpg", licens: "CC BY-SA 4.0" },
  { id: "vejle-elbe", gruppe: "Vejle", kortTitel: "Byparti fra Gl. Havn (1912)", titel: "Byparti fra Gl. Havn i Vejle", kunstner: "Lili Elbe",
    fil: "Lili_Elbe_-_Byparti_fra_Gl._Havn_i_Vejle_-_1912.png" },
  { id: "vejle-langer", gruppe: "Vejle", kortTitel: "Gademotiv, Blegbanken (1912)", titel: "Gademotiv fra Vejle, Blegbanken", kunstner: "Viggo Langer",
    fil: "Viggo_Langer_-_Gademotiv_fra_Vejle,_Blegbanken_-_1912.png" },
  { id: "vejle-fjordbro", gruppe: "Vejle", kortTitel: "Vejlefjordbroen, foto (2006)", titel: "Vejle Fjord Bridge", kunstner: "Elgaard",
    fil: "VejleFjordBridge.jpg", licens: "CC BY-SA 3.0" },
  { id: "vejle-skyline", gruppe: "Vejle", kortTitel: "Vejle i dag, foto", titel: "Vejle Skyline 01", kunstner: "Hjart",
    fil: "Vejle_Skyline_01.jpg", licens: "CC BY-SA 4.0" },
  { id: "vejle-brejning", gruppe: "Vejle", kortTitel: "Vejle Fjord fra Brejning, foto (2024)", titel: "Vejle fjord set fra Brejning", kunstner: "Laura122131",
    fil: "Vejle_fjord_set_fra_Brejning_(cropped).jpg", licens: "CC BY-SA 4.0" }
];

const visning = document.querySelector("#visning");
const knapMobil = document.querySelector("#mobil");
const tidslinjebredde = document.querySelector("#tidslinjebredde");
const tidslinjebreddeTal = document.querySelector("#tidslinjebredde-tal");
const tidslinjehøjde = document.querySelector("#tidslinjehoejde");
const tidslinjehøjdeTal = document.querySelector("#tidslinjehoejde-tal");
const kilde = document.querySelector("#kilde");
const filterområde = document.querySelector("#forsidefilteromraade");
const toning = document.querySelector("#tidslinjetoning");
const toningForklaring = document.querySelector("#toning-forklaring");
const papir = document.querySelector("#menupapir");
const papirForklaring = document.querySelector("#papir-forklaring");
const dæmpning = document.querySelector("#billeddaempning");
const dæmpningTal = document.querySelector("#daempning-tal");
const beskrivelser = {
  jordtoner: "Varm brun omkring kortene. Himmel og skov står tydeligere langs kanten.",
  klassisk: "Den oprindelige blåsorte flade med et svagt lysskær i midten.",
  "roeget-eg": "Et varmt, mat brunt felt med et diskret lysskær bag kortene.",
  "blaagraat-glas": "En blågrå flade, hvor landskabets detaljer bliver bløde og uklare.",
  "mat-skifer": "En næsten ensfarvet koksgrå flade bag kortene.",
  "brunt-skyggebaand": "En bred, varm skygge. Motivet i feltet anes over og under kortrækken.",
  "blaasort-sloer": "Kølige, dybe skygger og en let sløring inde i feltet.",
  "sortnet-bronze": "En mørk bronzetone. Landskabets store former anes i feltet.",
  skovskygge: "Dæmpet olivengrøn med en mørkere flade omkring spillekortene.",
  skumring: "Kølig koksgrå. Bevarer mere af den lyse himmel i siderne.",
  "knaekket-hvid": "Kalkfarvet papir med svagt varme kanter og mindre gyldne højlys.",
  "varmt-pergament": "Varmere og mørkere sandtoner, der spiller sammen med bruneret guld.",
  "lyst-hoer": "Et gråligt, mat papir med mindre gul farve i de store flader."
};
const skærme = {
  forside: {
    ramme: document.querySelector("#forside"),
    vælger: document.querySelector("#forsidemotiv"),
    startmotiv: "storhed",
    oprindeligtBillede: "../../images/titel.jpg",
    filterstyrke: document.querySelector("#forsidefilter"),
    lysstyrke: document.querySelector("#forsidelysstyrke")
  },
  spil: {
    ramme: document.querySelector("#spil"),
    vælger: document.querySelector("#spilmotiv"),
    startmotiv: "",
    filterstyrke: document.querySelector("#spilfilter"),
    lysstyrke: document.querySelector("#spillysstyrke")
  },
  menu: {
    ramme: document.querySelector("#menu")
  }
};
const spilAdresse = "../../index.html?relay=off&v=storhed";
const motivfilterAdresse = new URL("motivfilter.css?v=tidslinjehoejde", location.href);
const ønsketVisning = new URLSearchParams(location.search).get("vis");
let aktiv = Object.hasOwn(skærme, ønsketVisning) ? ønsketVisning : "spil";
let valgtTidslinjebredde = null;

function opdaterTidslinjebredde() {
  if (aktiv !== "spil") {
    visning.style.removeProperty("--visningsbredde");
    return;
  }
  const maks = visning.parentElement.clientWidth;
  const min = Math.min(320, maks);
  const standardbredde = visning.classList.contains("mobil") ? 390 : maks;
  const bredde = Math.max(min, Math.min(valgtTidslinjebredde ?? standardbredde, maks));
  tidslinjebredde.min = min;
  tidslinjebredde.max = maks;
  tidslinjebredde.value = bredde;
  tidslinjebredde.disabled = min === maks;
  tidslinjebreddeTal.textContent = bredde + " px";
  tidslinjebredde.setAttribute("aria-valuetext", bredde + " pixels");
  visning.style.setProperty("--visningsbredde", bredde + "px");
}

function blandFilter([mætning, sepia, lys, kontrast = 1], styrke, lysændring) {
  const filtre = [];
  if (styrke > 0) {
    filtre.push(`saturate(${1 + (mætning - 1) * styrke}) sepia(${sepia * styrke})
      brightness(${1 + (lys - 1) * styrke}) contrast(${1 + (kontrast - 1) * styrke})`);
  }
  if (lysændring < 0) filtre.push(`brightness(${1 + lysændring})`);
  // Lysning mod hvid bevarer farvetonen ved at undgå klipning af enkelte RGB-kanaler.
  if (lysændring > 0) filtre.push(`invert(1) brightness(${1 - lysændring}) invert(1)`);
  return filtre.join(" ") || "none";
}

function anvendValg(skærm) {
  const { ramme, vælger, filterstyrke, lysstyrke, oprindeligtBillede } = skærme[skærm];
  const billede = billeder.find(({ id }) => id === vælger?.value);
  const styrke = (filterstyrke?.valueAsNumber ?? 0) / 100;
  const lysændring = (lysstyrke?.valueAsNumber ?? 0) / 100;
  const visRammefilter = styrke > 0;
  if (skærm === "spil") {
    toning.disabled = !visRammefilter;
    dæmpning.disabled = !visRammefilter;
    toningForklaring.textContent = visRammefilter
      ? beskrivelser[toning.value] || ""
      : "Ved 0 % vises billedets farver også inden for rammen.";
    toningForklaring.hidden = !toningForklaring.textContent;
  }
  const rod = ramme.contentDocument?.documentElement;
  if (rod) {
    const rammetoning = skærm === "spil" && !visRammefilter ? "intet" : toning.value;
    rod.dataset.tidslinjetoning = rammetoning;
    rod.dataset.menupapir = papir.value;
    if (skærm === "spil") {
      rod.setAttribute("data-tidslinjemockup", "");
      const højde = tidslinjehøjde.valueAsNumber / 100;
      rod.toggleAttribute("data-tilpasset-tidslinjehoejde", højde < 1);
      rod.style.setProperty("--tidslinje-hoejde", højde);
      rod.style.setProperty("--tidslinje-daempning", visRammefilter ? dæmpning.valueAsNumber / 100 : 0);
      rod.style.setProperty("--tidslinje-flade", rammetoning === "intet" ? "transparent" : "");
    }
    if (vælger) {
      const { id: nøgle } = vælger;
      rod.style.setProperty(`--${skærm}filter-styrke`, styrke);
      if (billede || oprindeligtBillede) {
        const fil = new URL(billede ? `motiver/${billede.id}.jpg?v=originalfarver` : oprindeligtBillede, location.href);
        rod.dataset[nøgle] = billede?.id || "oprindeligt";
        rod.style.setProperty("--" + nøgle, `url("${fil}")`);
      } else {
        // Spillets egen bordplade og dens filter bruges direkte.
        delete rod.dataset[nøgle];
        rod.style.removeProperty("--" + nøgle);
      }
      if (skærm === "forside") {
        const [position = "center", mobil = "63% center", filter = [.87, .09, 1.07], slør = "", spejl = ""] = billede?.forside || [];
        const omkringMenuen = filterområde.value === "menuen";
        rod.dataset.forsidefilteromraade = filterområde.value;
        rod.style.setProperty("--forside-position", position);
        rod.style.setProperty("--forside-mobil", mobil);
        rod.style.setProperty("--forside-filter", blandFilter(filter, omkringMenuen ? 0 : styrke, lysændring));
        rod.style.setProperty("--forside-toning", slør);
        rod.style.setProperty("--spejlvending", spejl);
      } else {
        const [position = "center bottom", filter = [.68, .10, .98, .92], opacitet = .90] = billede?.spil || [];
        rod.style.setProperty("--spil-position", position);
        rod.style.setProperty("--spil-filter", blandFilter(filter, billede ? styrke : 0, lysændring));
        rod.style.setProperty("--spil-styrke", 1 + (opacitet - 1) * styrke);
      }
    }
  }
  if (skærm === aktiv) {
    kilde.hidden = !billede;
    if (billede) {
      kilde.href = commons + encodeURIComponent(billede.fil);
      kilde.textContent = `${billede.kunstner} · ${billede.titel} · ${billede.licens || "Public Domain"}`;
    }
  }
}

function visSkærm(skærm) {
  aktiv = skærm;
  for (const [navn, { ramme }] of Object.entries(skærme)) {
    ramme.hidden = navn !== skærm;
    document.getElementById("valg-" + navn).hidden = navn !== skærm;
    document.getElementById("vis-" + navn).setAttribute("aria-pressed", navn === skærm);
  }
  opdaterTidslinjebredde();
  const { ramme } = skærme[skærm];
  if (!ramme.hasAttribute("src")) ramme.src = spilAdresse;
  anvendValg(skærm);
  klargørSkærm(skærm);
}

function klargørSkærm(skærm) {
  const { ramme } = skærme[skærm];
  const vindue = ramme.contentWindow;
  const spil = vindue?.EpokeGame;
  if (!spil) return;
  const ønsket = { forside: "home", spil: "game", menu: "quiz" }[skærm];
  if (ramme.contentDocument.querySelector(`#scr-${ønsket}.show`)) return;
  if (skærm === "menu") vindue.EpokeQuiz.show("quiz");
  else if (skærm === "spil") spil.startQuiz("kanon");
  else spil.screen("home");
}

const tekster = {
  forside: [
    ["overskrift", "Overskrift", ".logo-title span"],
    ["start", "Startknap", '[data-screen="quiz"]', true],
    ["start-undertitel", "Under startknappen", '[data-screen="quiz"] small'],
    ["indstillinger", "Indstillinger", '[data-screen="settings"]'],
    ["duel", "Duelknap", "#home-play", true],
    ["opret", "Opret spil", '[data-go="host"]', true],
    ["opret-undertitel", "Under Opret spil", '[data-go="host"] small'],
    ["deltag", "Deltag med kode", '[data-go="join"]', true],
    ["deltag-undertitel", "Under Deltag med kode", '[data-go="join"] small'],
  ],
  spil: [
    ["overskrift", "Overskrift i rammen", ".tl-title"],
  ],
};

function klargørTekstfelter(skærm, dokument) {
  const feltgruppe = document.getElementById("tekst-" + skærm);
  if (!feltgruppe) return;
  const skærmelement = dokument.querySelector(skærm === "forside" ? "#scr-home" : "#scr-game");
  if (!skærmelement) return;
  feltgruppe.replaceChildren();

  for (const [id, navn, selektor, direkteTekst] of tekster[skærm]) {
    const element = skærmelement.querySelector(selektor);
    const mål = direkteTekst
      ? [...(element?.childNodes ?? [])].find(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim())
      : element;
    if (!mål) continue;

    const nøgle = `mockup-tekst-${skærm}-${id}`;
    const input = document.createElement("input");
    input.type = "text";
    input.defaultValue = mål.textContent.trim();
    try { input.value = localStorage.getItem(nøgle) ?? input.defaultValue; } catch {}

    function visTekst() {
      mål.textContent = direkteTekst ? " " + input.value : input.value;
    }
    visTekst();
    input.addEventListener("input", () => {
      visTekst();
      try { localStorage.setItem(nøgle, input.value); } catch {}
    });

    const label = document.createElement("label");
    label.append(navn, input);
    feltgruppe.append(label);
  }
}

for (const [skærm, { ramme, vælger, startmotiv, filterstyrke, lysstyrke }] of Object.entries(skærme)) {
  if (vælger) {
    vælger.add(new Option("Spillets baggrundsbillede", ""));
    for (const { id, titel, kortTitel, gruppe } of billeder) {
      // Billeder med "gruppe" samles under en overskrift i listen (fx Vejle).
      let mål = vælger;
      if (gruppe) {
        mål = [...vælger.querySelectorAll("optgroup")].find(g => g.label === gruppe);
        if (!mål) mål = vælger.appendChild(Object.assign(document.createElement("optgroup"), { label: gruppe }));
      }
      mål.append(new Option(kortTitel || titel, id));
    }
    vælger.value = startmotiv;
    vælger.addEventListener("change", () => visSkærm(skærm));
    filterstyrke.addEventListener("input", () => {
      filterstyrke.labels[0].querySelector("[aria-hidden]").textContent = filterstyrke.value + " %";
      filterstyrke.setAttribute("aria-valuetext", filterstyrke.value + " procent");
      anvendValg(skærm);
    });
    lysstyrke.addEventListener("input", () => {
      const værdi = lysstyrke.valueAsNumber;
      const fortegn = værdi > 0 ? "+" : værdi < 0 ? "−" : "";
      lysstyrke.labels[0].querySelector("[aria-hidden]").textContent = fortegn + Math.abs(værdi) + " %";
      lysstyrke.setAttribute("aria-valuetext", værdi === 0
        ? "Oprindelig lysstyrke"
        : `${Math.abs(værdi)} procent ${værdi < 0 ? "mørkere" : "lysere"}`);
      anvendValg(skærm);
    });
  }
  document.getElementById("vis-" + skærm).addEventListener("click", () => visSkærm(skærm));
  ramme.addEventListener("load", () => {
    if (filterstyrke) {
      const dokument = ramme.contentDocument;
      const stylesheet = dokument.createElement("link");
      stylesheet.rel = "stylesheet";
      stylesheet.href = motivfilterAdresse.href;
      dokument.head.append(stylesheet);
    }
    anvendValg(skærm);
    klargørSkærm(skærm);
    klargørTekstfelter(skærm, ramme.contentDocument);
  });
}

filterområde.addEventListener("change", () => {
  const skyder = skærme.forside.filterstyrke;
  if (filterområde.value === "menuen" && skyder.valueAsNumber === 0) {
    skyder.value = skyder.defaultValue;
    skyder.dispatchEvent(new Event("input"));
  } else {
    anvendValg("forside");
  }
});

toning.addEventListener("change", () => anvendValg("spil"));

function visPapirForklaring() {
  papirForklaring.textContent = beskrivelser[papir.value] || "";
  papirForklaring.hidden = !papirForklaring.textContent;
}

visPapirForklaring();
papir.addEventListener("change", () => {
  visPapirForklaring();
  anvendValg("menu");
});

dæmpning.addEventListener("input", () => {
  dæmpningTal.textContent = dæmpning.value + " %";
  dæmpning.setAttribute("aria-valuetext", dæmpning.value + " procent");
  anvendValg("spil");
});

knapMobil.addEventListener("click", () => {
  knapMobil.setAttribute("aria-pressed", visning.classList.toggle("mobil"));
  if (aktiv === "spil") valgtTidslinjebredde = null;
  opdaterTidslinjebredde();
});

tidslinjebredde.addEventListener("input", () => {
  valgtTidslinjebredde = tidslinjebredde.valueAsNumber;
  opdaterTidslinjebredde();
});

tidslinjehøjde.addEventListener("input", () => {
  const højde = tidslinjehøjde.valueAsNumber;
  tidslinjehøjdeTal.textContent = højde + " %";
  tidslinjehøjde.setAttribute("aria-valuetext", højde === 100
    ? "Fuld højde"
    : højde === 0 ? "Mindste højde" : højde + " procent");
  anvendValg("spil");
});

window.addEventListener("resize", opdaterTidslinjebredde);

if (location.protocol === "file:") {
  document.querySelector(".vaerktoej").hidden = true;
  visning.hidden = true;
  document.querySelector("#filvisning").hidden = false;
} else {
  visSkærm(aktiv);
}
