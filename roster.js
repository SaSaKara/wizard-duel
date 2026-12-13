"use strict";

globalThis.WizardRoster = (() => {
  const wizards = {
    spoon: {
      name: "Kaşıkçı",
      sprite: "comic/wizard-",
      extraPoses: ["idle-shift", "stagger", "collapse", "victory-lift", "victory-hold"]
    },
    kettle: { name: "Çaydanlık", sprite: "wizards/kettle/" },
    paper: { name: "Kâğıtçı", sprite: "wizards/paper/" }
  };
  const ids = Object.keys(wizards);
  const valid = id => Object.hasOwn(wizards, id);
  const normalizeChoice = id => valid(id) ? id : "random";

  function pick(except) {
    const available = ids.filter(id => id !== except);
    return available[Math.floor(Math.random() * available.length)];
  }

  function chooseLineup(playerChoice, rivalChoice) {
    const player = valid(playerChoice) ? playerChoice : pick(rivalChoice);
    const rival = valid(rivalChoice) ? rivalChoice : pick(player);
    return { player, rival };
  }

  function normalizeName(value) {
    const visible = typeof value === "string"
      ? value.normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, " ").replace(/\s+/gu, " ").trim()
      : "";
    return [...visible].slice(0, 20).join("") || "Büyücü";
  }
  return { wizards, valid, normalizeName, normalizeChoice, chooseLineup };
})();
