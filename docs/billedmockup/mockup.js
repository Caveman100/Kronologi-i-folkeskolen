const commons = "https://commons.wikimedia.org/wiki/File:";
const billeder = [
  {
    id: "katedral", titel: "Gotischer Dom am Wasser", kunstner: "Karl Friedrich Schinkel",
    fil: "1813_Schinkel_Gotischer_Dom_am_Wasser_anagoria.JPG",
    forside: ["51% 47%", "54% 18%", "saturate(.77) sepia(.17) brightness(.93)", "#80522918", -1],
    spil: ["44% 34%", "saturate(.64) sepia(.18) brightness(.80)", .84]
  },
  {
    id: "maane", titel: "Mondaufgang am Meer", kunstner: "Caspar David Friedrich",
    fil: "Caspar_David_Friedrich_-_Mondaufgang_am_Meer_-_Google_Art_Project.jpg",
    forside: ["56% 65%", "55% 26%", "saturate(.90) sepia(.12) brightness(1.05)", "#7750230f"],
    spil: ["50% 67%", "saturate(.83) sepia(.10) brightness(1.04)", .92]
  },
  {
    id: "arkitekt", titel: "The Architect’s Dream", kunstner: "Thomas Cole",
    fil: "Thomas_Cole_-_Architect’s_Dream_-_Google_Art_Project.jpg",
    forside: ["50% 46%", "68% 15%", "saturate(.80) sepia(.12) brightness(.87)", "#69482014"],
    spil: ["52% 39%", "saturate(.57) sepia(.20) brightness(.71)", .77]
  },
  {
    id: "danmark", titel: "Dania Regnum", kunstner: "Willem og Joan Blaeu",
    fil: "Blaeu_1645_-_Dania_Regnum.jpg",
    forside: ["50% 30%", "70% 8%", "saturate(.52) sepia(.24) brightness(.67)", "#63381b30"],
    spil: ["52% 30%", "saturate(.45) sepia(.32) brightness(.70)", .67]
  },
  {
    id: "lundbye", titel: "Aftenlandskab med får på en kæmpehøj", kortTitel: "Aftenlandskab med får", kunstner: "Johan Thomas Lundbye",
    fil: "Johan_Thomas_Lundbye,_Aftenlandskab_med_får_på_en_kæmpehøj,_1845,_KMS504,_Statens_Museum_for_Kunst.jpg",
    spil: ["49% 45%", "saturate(.72) sepia(.15) brightness(.95)", .87],
    licens: "CC0"
  },
  {
    id: "oedelaeggelse", titel: "Destruction", kunstner: "Thomas Cole",
    fil: "Cole_Thomas_The_Course_of_Empire_Destruction_1836.jpg",
    spil: ["51% 13%", "saturate(.43) sepia(.26) brightness(.69) contrast(.83)", .71]
  },
  {
    id: "vildmark", titel: "The Savage State", kunstner: "Thomas Cole",
    fil: "Cole_Thomas_The_Course_of_Empire_The_Savage_State_1836.jpg",
    forside: ["49% 42%", "61% 10%", "saturate(.74) sepia(.13) brightness(.96) contrast(.95)", "#7b4c2114"]
  },
  {
    id: "arkadien", titel: "The Arcadian or Pastoral State", kunstner: "Thomas Cole",
    fil: "Cole_Thomas_The_Course_of_Empire_The_Arcadian_or_Pastoral_State_1836.jpg",
    forside: ["51% 47%", "58% 10%", "saturate(.67) sepia(.19) brightness(.89)", "#8053241b"],
    spil: ["47% 41%", "saturate(.52) sepia(.24) brightness(.78)", .80]
  },
  {
    id: "storhed", titel: "The Consummation of Empire", kunstner: "Thomas Cole",
    fil: "Cole_Thomas_The_Consummation_The_Course_of_the_Empire_1836.jpg",
    forside: ["50% 13%", "58% 10%", "saturate(.61) sepia(.19) brightness(.77)", "#70461e26"],
    spil: ["50% 12%", "saturate(.43) sepia(.27) brightness(.64)", .70]
  },
  {
    id: "ruiner", titel: "Desolation", kunstner: "Thomas Cole",
    fil: "Cole_Thomas_The_Course_of_Empire_Desolation_1836.jpg",
    forside: ["50% 46%", "38% 13%", "saturate(.77) sepia(.13) brightness(.91)", "#6f4a2217"],
    spil: ["50% 46%", "saturate(.65) sepia(.18) brightness(.85)", .86]
  }
];

const visning = document.querySelector("#visning");
const knapMobil = document.querySelector("#mobil");
const kilde = document.querySelector("#kilde");
const toning = document.querySelector("#tidslinjetoning");
const papir = document.querySelector("#menupapir");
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
    startmotiv: "oedelaeggelse"
  },
  spil: {
    ramme: document.querySelector("#spil"),
    vælger: document.querySelector("#spilmotiv"),
    startmotiv: "vildmark"
  },
  menu: {
    ramme: document.querySelector("#menu")
  }
};
const spilAdresse = "../../index.html?relay=off&v=destruction";
const ønsketVisning = new URLSearchParams(location.search).get("vis");
let aktiv = Object.hasOwn(skærme, ønsketVisning) ? ønsketVisning : "spil";

function anvendValg(skærm) {
  const { ramme, vælger } = skærme[skærm];
  const billede = billeder.find(({ id }) => id === vælger?.value);
  const rod = ramme.contentDocument?.documentElement;
  if (rod) {
    rod.dataset.tidslinjetoning = toning.value;
    rod.dataset.menupapir = papir.value;
    if (skærm === "spil") rod.style.setProperty("--tidslinje-daempning", dæmpning.valueAsNumber / 100);
    if (vælger) {
      const { id: nøgle } = vælger;
      const beskæring = billede?.[skærm];
      if (billede) rod.dataset[nøgle] = billede.id;
      else delete rod.dataset[nøgle];
      const fil = beskæring ? new URL("motiver/" + billede.id + ".jpg", location.href) : null;
      rod.style.setProperty("--" + nøgle, fil ? `url("${fil}")` : "");
      if (skærm === "forside") {
        const [position = "", mobil = "", filter = "", slør = "", spejl = ""] = beskæring || [];
        rod.style.setProperty("--forside-position", position);
        rod.style.setProperty("--forside-mobil", mobil);
        rod.style.setProperty("--forside-filter", filter);
        rod.style.setProperty("--forside-toning", slør);
        rod.style.setProperty("--spejlvending", spejl);
      } else {
        const [position = "", filter = "", styrke = ""] = beskæring || [];
        rod.style.setProperty("--spil-position", position);
        rod.style.setProperty("--spil-filter", filter);
        rod.style.setProperty("--spil-styrke", styrke);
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

for (const [skærm, { ramme, vælger, startmotiv }] of Object.entries(skærme)) {
  if (vælger) {
    vælger.add(new Option("Oprindeligt billede", ""));
    for (const { id, titel, kortTitel } of billeder) vælger.add(new Option(kortTitel || titel, id));
    vælger.value = startmotiv;
    vælger.addEventListener("change", () => visSkærm(skærm));
  }
  document.getElementById("vis-" + skærm).addEventListener("click", () => visSkærm(skærm));
  ramme.addEventListener("load", () => {
    anvendValg(skærm);
    klargørSkærm(skærm);
  });
}

for (const [vælger, id] of [[toning, "toning-forklaring"], [papir, "papir-forklaring"]]) {
  const forklaring = document.getElementById(id);
  const visForklaring = () => {
    forklaring.textContent = beskrivelser[vælger.value] || "";
    forklaring.hidden = !forklaring.textContent;
  };
  visForklaring();
  vælger.addEventListener("change", () => {
    visForklaring();
    anvendValg(aktiv);
  });
}

dæmpning.addEventListener("input", () => {
  dæmpningTal.textContent = dæmpning.value + " %";
  dæmpning.setAttribute("aria-valuetext", dæmpning.value + " procent");
  anvendValg("spil");
});

knapMobil.addEventListener("click", () => {
  knapMobil.setAttribute("aria-pressed", visning.classList.toggle("mobil"));
});

if (location.protocol === "file:") {
  document.querySelector(".vaerktoej").hidden = true;
  visning.hidden = true;
  document.querySelector("#filvisning").hidden = false;
} else {
  visSkærm(aktiv);
}
