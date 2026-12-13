"use strict";

globalThis.WizardRoster = (() => {
  const wizards = {
    spoon: {
      sprite: "comic/wizard-",
      extraPoses: ["idle-shift", "stagger", "collapse", "victory-lift", "victory-hold"]
    },
    kettle: { sprite: "wizards/kettle/" },
    paper: { sprite: "wizards/paper/" }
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
    return [...visible].slice(0, 20).join("");
  }
  return { wizards, valid, normalizeName, normalizeChoice, chooseLineup };
})();
