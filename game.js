"use strict";

const get = id => document.getElementById(id);
const systemMotion = matchMedia("(prefers-reduced-motion: reduce)");
const preferenceKey = "wizard-duel.preferences";
const {
  spells, starterDeck, deckSize, deckCopyLimit, validDeck,
  handLimit, handSize, makeDuel, canPlay, opposite, applyMove, attackPower
} = globalThis.WizardRules;
const settings = loadPreferences();
const { labels, spells: localizedSpells } = globalThis.WizardCopy;

function t(key, values = {}) {
  return labels[key][settings.language].replace(/\{(\w+)\}/g, (token, name) => values[name] ?? token);
}

const spellCopy = key => localizedSpells[key]?.[settings.language];
const spellName = key => spellCopy(key)?.name;
const reducedMotion = { get matches() { return systemMotion.matches || settings.calm; } };

function loadPreferences() {
  const initial = {
    name: "", wizard: "random", deck: null, language: "en",
    volume: 70, muted: false, calm: false, remember: false
  };
  try {
    const saved = JSON.parse(localStorage.getItem(preferenceKey));
    if (saved && typeof saved === "object") {
      return {
        name: typeof saved.name === "string" ? saved.name.slice(0, 20) : "",
        wizard: globalThis.WizardRoster.normalizeChoice(saved.wizard),
        deck: validDeck(saved.deck) ? saved.deck : null,
        language: saved.language === "tr" ? "tr" : initial.language,
        volume: Number.isFinite(saved.volume) ? Math.min(100, Math.max(0, saved.volume)) : initial.volume,
        muted: saved.muted === true,
        calm: saved.calm === true,
        remember: true
      };
    }
  } catch {
    // The game can run with in-memory preferences when browser storage is unavailable.
  }
  return initial;
}

function savePreferences() {
  try {
    if (settings.remember) localStorage.setItem(preferenceKey, JSON.stringify(settings));
    else localStorage.removeItem(preferenceKey);
  } catch {
    // Keep the settings for this tab.
  }
}

const soundNames = ["draw", "flicker", "spark", "comet", "hit", "set", "trap", "tuba", "knockout"];
const sounds = new Map(soundNames.map(name => {
  const audio = new Audio("assets/sounds/" + name + ".wav");
  audio.preload = "auto";
  return [name, audio];
}));

function stopSounds() {
  for (const audio of sounds.values()) {
    audio.pause();
    audio.currentTime = 0;
  }
}

function playSound(name) {
  if (settings.muted || settings.volume === 0) return;
  const audio = sounds.get(name);
  audio.currentTime = 0;
  audio.play().catch(() => {});
}

function syncPreferences() {
  const silent = settings.muted || settings.volume === 0;
  for (const [name, audio] of sounds) {
    audio.volume = (name === "draw" ? .31 : .47) * (silent ? 0 : settings.volume / 100);
  }
  if (silent) stopSounds();
  get("sound-toggle").setAttribute("aria-pressed", String(silent));
  get("sound-toggle").textContent = t(silent ? "soundOff" : "soundOn");
  get("volume-value").value = t("volumeValue", { value: settings.volume });
  document.documentElement.classList.toggle("low-motion", reducedMotion.matches);
}

function applyLanguage() {
  document.documentElement.lang = settings.language;
  for (const element of document.querySelectorAll("[data-i18n]")) {
    element.textContent = t(element.dataset.i18n);
  }
  for (const element of document.querySelectorAll("[data-i18n-label]")) {
    element.setAttribute("aria-label", t(element.dataset.i18nLabel));
  }
  for (const element of document.querySelectorAll("[data-i18n-placeholder]")) {
    element.placeholder = t(element.dataset.i18nPlaceholder);
  }
  showLobbyStatus(lobbyStatus);
  localizeRevealedCard();
  if (impactCopy) get("impact").textContent = impactCopy();
  get("hand").replaceChildren();
}

function setupPreferences() {
  get("player-alias").value = settings.name;
  get("language").value = settings.language;
  get("menu-volume").value = settings.volume;
  get("calm-motion").checked = settings.calm;
  get("remember-settings").checked = settings.remember;
  get("wizard-picker").addEventListener("input", event => {
    settings.name = get("player-alias").value;
    settings.wizard = selectedWizard();
    settings.volume = Number(get("menu-volume").value);
    if (event.target.id === "menu-volume") settings.muted = false;
    settings.calm = get("calm-motion").checked;
    settings.remember = get("remember-settings").checked;
    const languageChanged = event.target.id === "language";
    if (languageChanged) {
      settings.language = event.target.value === "tr" ? "tr" : "en";
      applyLanguage();
    }
    syncPreferences();
    savePreferences();
    if (languageChanged) render();
  });
  get("sound-toggle").addEventListener("click", () => {
    settings.muted = !settings.muted && settings.volume > 0;
    if (settings.volume === 0) {
      settings.volume = 70;
      get("menu-volume").value = settings.volume;
    }
    syncPreferences();
    savePreferences();
    if (!settings.muted) playSound("set");
  });
  systemMotion.addEventListener("change", syncPreferences);
  applyLanguage();
  syncPreferences();
}

const { wizards, valid: isWizard, chooseLineup, normalizeName } = globalThis.WizardRoster;
let duel = makeDuel();
let names = { player: normalizeName(settings.name), rival: null };
let lineup = { player: "spoon", rival: "kettle" };
let choosing = true;
let hasDuel = false;
let outcomeAt = null;
let animation;
let revision = 0;
let openingAt = 0;
let message = () => "";
let revealedCard = null;
let impactCopy = null;
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

function setMessage(key, values) {
  message = () => t(key, values);
}

function selectedWizard() {
  return get("wizard-options").querySelector("input:checked")?.value || "random";
}

function buildWizardPicker() {
  const options = [["random", {}], ...Object.entries(wizards)];
  for (const [id, wizard] of options) {
    const option = document.createElement("label");
    option.className = "wizard-option";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "wizard";
    radio.value = id;
    radio.checked = id === settings.wizard;
    const tile = document.createElement("span");
    tile.className = "wizard-tile";
    const portrait = document.createElement("span");
    portrait.className = "wizard-portrait";
    if (wizard.sprite) {
      const image = document.createElement("img");
      image.src = "assets/" + wizard.sprite + "idle.png";
      image.alt = "";
      image.width = image.height = 256;
      portrait.append(image);
    } else {
      portrait.textContent = "?";
      portrait.setAttribute("aria-hidden", "true");
    }
    const label = document.createElement("strong");
    label.dataset.i18n = "wizard_" + id;
    tile.append(portrait, label);
    option.append(radio, tile);
    get("wizard-options").append(option);
  }
}

function setupDeckBuilder() {
  const dialog = get("deck-builder");
  const list = get("deck-options");
  const save = get("deck-save");
  const template = get("deck-card-template").content;
  let draft = [];
  let rows = [];

  function renderDraft() {
    const copies = new Map();
    for (const key of draft) copies.set(key, (copies.get(key) || 0) + 1);
    get("deck-total").textContent = t("deckTotal", { count: draft.length, max: deckSize });
    save.disabled = !validDeck(draft);
    for (const { key, add, remove, quantity } of rows) {
      const count = copies.get(key) || 0;
      quantity.value = count;
      add.disabled = count >= deckCopyLimit || draft.length >= deckSize;
      remove.disabled = count === 0;
    }
  }

  function createRow(key, spell) {
    const copy = spellCopy(key);
    const node = template.firstElementChild.cloneNode(true);
    node.dataset.spell = key;
    node.querySelector(".deck-option-art").src = spell.art;
    node.querySelector(".deck-option-name").textContent = copy.name;
    node.querySelector(".deck-option-info").textContent = t(spell.kind) + " · " + t("energyCost", { cost: spell.cost });
    node.querySelector(".deck-option-description").textContent = copy.description;

    const add = node.querySelector(".deck-add");
    const remove = node.querySelector(".deck-remove");
    const quantity = node.querySelector(".deck-copies");
    add.setAttribute("aria-label", t("deckAdd", { card: copy.name }));
    remove.setAttribute("aria-label", t("deckRemove", { card: copy.name }));
    add.addEventListener("click", () => {
      draft.push(key);
      renderDraft();
    });
    remove.addEventListener("click", () => {
      draft.splice(draft.lastIndexOf(key), 1);
      renderDraft();
    });
    return { node, key, add, remove, quantity };
  }

  get("deck-open").addEventListener("click", () => {
    draft = [...(settings.deck ?? starterDeck)];
    rows = Object.entries(spells).map(([key, spell]) => createRow(key, spell));
    list.replaceChildren(...rows.map(row => row.node));
    get("deck-rules").textContent = t("deckRules", { limit: deckCopyLimit });
    renderDraft();
    dialog.showModal();
    list.scrollTop = 0;
  });
  get("deck-starter").addEventListener("click", () => {
    draft = [...starterDeck];
    renderDraft();
    list.scrollTop = 0;
  });
  get("deck-cancel").addEventListener("click", () => dialog.close());
  save.addEventListener("click", () => {
    if (!validDeck(draft)) return;
    settings.deck = [...draft];
    savePreferences();
    dialog.close();
  });
}

function setLineup(next) {
  if (!next || !isWizard(next.player) || !isWizard(next.rival)) return;
  lineup = next;
  arena.loadWizards(lineup);
}

async function openDuel(state) {
  const current = ++revision;
  stopSounds();
  duel = state;
  duel.busy = true;
  choosing = false;
  hasDuel = true;
  outcomeAt = null;
  get("hand").replaceChildren();
  animation = null;
  get("impact").hidden = true;
  get("played-card").hidden = true;
  get("match-result").hidden = true;
  setMessage("opening");
  openingAt = performance.now();
  render();
  playSound("draw");
  await pause(reducedMotion.matches ? 130 : 760);
  if (current !== revision) return;
  duel.busy = false;
  setMessage(duel.turn === "player" ? "firstYou" : "firstOpponent");
  render();
}

function reset() {
  names = { player: normalizeName(get("player-alias").value), rival: null };
  setLineup(chooseLineup(selectedWizard(), "random"));
  return openDuel(makeDuel("player", { player: settings.deck }));
}

let connection = null;
const quantity = pile => typeof pile === "number" ? pile : pile.length;
const roomErrors = { missing: "roomMissing", full: "roomFull", deck: "roomInvalidDeck" };
let lobbyStatus = null;

function showLobbyStatus(key) {
  lobbyStatus = key;
  get("lobby-status").textContent = key ? t(key) : "";
}

function makeRoomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return [...crypto.getRandomValues(new Uint8Array(6))].map(value => alphabet[value % alphabet.length]).join("");
}

function connectRoom(mode, code, token, wizardChoice, playerName, deck) {
  if (!window.WIZARD_ROOM_URL) {
    showLobbyStatus("roomUnconfigured");
    return;
  }
  if (connection) connection.socket.close();
  revision++;
  animation = null;
  duel.busy = false;
  const url = new URL("/room/" + code, window.WIZARD_ROOM_URL);
  url.searchParams.set("mode", mode);
  url.searchParams.set("token", token);
  url.searchParams.set("wizard", wizardChoice);
  url.searchParams.set("name", playerName);
  if (deck) url.searchParams.set("deck", deck.join(","));
  const socket = new WebSocket(url);
  const session = {
    socket, code, token, mode, wizardChoice, playerName, deck,
    connected: false, active: false, pending: false, ready: false, queue: Promise.resolve()
  };
  connection = session;
  get("room-code-text").textContent = code;
  get("room-badge").hidden = true;
  showLobbyStatus("roomConnecting");
  render();
  socket.addEventListener("message", ({ data }) => {
    session.queue = session.queue.then(async () => {
      if (connection !== session) return;
      const packet = JSON.parse(data);
      if (packet.type === "error") {
        showLobbyStatus(roomErrors[packet.reason] || "roomOffline");
        session.failureShown = true;
        return;
      }
      session.pending = false;
      if (packet.type === "notice") {
        setMessage("moveRejected");
        render();
        return;
      }
      if (packet.type !== "state") return;
      session.connected = packet.connected;
      session.ready = packet.ready;
      if (!packet.duel) {
        get("room-badge").hidden = false;
        showLobbyStatus("roomWaiting");
        render();
        return;
      }
      const firstSnapshot = !session.active;
      session.active = true;
      get("room-badge").hidden = false;
      if (get("lobby").open) get("lobby").close();
      if (firstSnapshot || packet.event?.type === "opening") {
        setLineup(packet.wizards || chooseLineup(session.wizardChoice, "random"));
        names = { player: normalizeName(packet.names?.player ?? session.playerName), rival: normalizeName(packet.names?.rival) };
      }
      if (packet.event?.type === "opening") await openDuel(packet.duel);
      else if (firstSnapshot) {
        revision++;
        duel = packet.duel;
        choosing = false;
        hasDuel = true;
        outcomeAt = null;
        get("hand").replaceChildren();
        animation = null;
        get("impact").hidden = true;
        get("played-card").hidden = true;
        setMessage("rejoined");
        render();
      } else if (!packet.event) {
        duel = packet.duel;
        if (!packet.connected) setMessage("opponentDisconnected");
        render();
      } else if (packet.event.type === "end") await presentTurn(packet.duel, packet.event);
      else await presentMove(packet.duel, packet.event);
    });
  });
  socket.addEventListener("close", () => {
    session.queue = session.queue.then(() => {
      if (connection !== session) return;
      session.connected = false;
      session.pending = false;
      if (!session.failureShown) showLobbyStatus("roomOffline");
      if (session.active) setMessage("disconnected");
      render();
    });
  });
}

function sendMove(input) {
  if (!connection?.connected || connection.pending || connection.socket.readyState !== WebSocket.OPEN) return;
  connection.pending = true;
  connection.socket.send(JSON.stringify(input));
  render();
}

function joinRoom(mode) {
  const code = mode === "create" ? makeRoomCode() : get("room-input").value.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) {
    showLobbyStatus("roomCodeRequired");
    return;
  }
  const token = [...crypto.getRandomValues(new Uint8Array(24))].map(value => value.toString(16).padStart(2, "0")).join("");
  connectRoom(mode, code, token, selectedWizard(), normalizeName(get("player-alias").value), settings.deck);
}

for (const id of ["online", "menu-online"]) {
  get(id).addEventListener("click", () => get("lobby").showModal());
}
get("lobby-close").addEventListener("click", () => get("lobby").close());
get("room-create").addEventListener("click", () => joinRoom("create"));
get("room-join").addEventListener("submit", event => {
  event.preventDefault();
  joinRoom("join");
});
get("room-reconnect").addEventListener("click", () => {
  if (connection) {
    const { mode, code, token, wizardChoice, playerName, deck } = connection;
    connectRoom(mode, code, token, wizardChoice, playerName, deck);
  }
});
get("room-leave").addEventListener("click", () => {
  const previous = connection;
  connection = null;
  previous?.socket.close();
  get("room-badge").hidden = true;
  showLobbyStatus(null);
  get("lobby").close();
  revision++;
  duel = makeDuel();
  stopSounds();
  animation = null;
  outcomeAt = null;
  hasDuel = false;
  choosing = true;
  render();
});

function renderCondition(wizard, side) {
  const trap = get(side + "-trap");
  const trapName = side === "player" ? spellName(wizard.trap) : null;
  trap.textContent = wizard.trap ? "◆ " + (trapName || t("trapSet")) : "◇ " + t("noTrap");
  trap.title = trap.textContent;
  const conditions = [];
  if (wizard.mailId) conditions.push(t("mailed"));
  if (wizard.cheese) conditions.push(t("cheese"));
  if (wizard.debt) conditions.push(t("debt"));
  if (wizard.snail === "next") conditions.push(t("snailNext"));
  if (wizard.snail === "ready") conditions.push(t("snailReady"));
  if (wizard.snail === "spent") conditions.push(t("snailSpent"));
  const status = get(side + "-condition");
  status.textContent = conditions.join(" · ");
  status.hidden = !conditions.length;
}

function resultText() {
  return duel.winner ? t(duel.winner === "draw" ? "drawGame" : duel.winner === "player" ? "won" : "lost") : "";
}

function renderResult() {
  const settled = Boolean(!choosing && duel.winner && !duel.busy);
  if (settled && outcomeAt === null) {
    outcomeAt = performance.now();
    const current = revision;
    if (!reducedMotion.matches) {
      setTimeout(() => { if (revision === current) render(); }, 620);
    }
  }
  get("match-result").hidden = !settled || (!reducedMotion.matches && performance.now() - outcomeAt < 580);
  get("result-title").textContent = resultText();
  get("rematch").textContent = t(connection?.ready ? "waitingRematch" : "rematch");
  get("rematch").disabled = Boolean(connection && (!connection.connected || connection.ready || connection.pending));
}

function render() {
  get("app").classList.toggle("show-menu", choosing);
  get("main-menu").hidden = !choosing;
  get("duel-arena").hidden = choosing;
  get("match-header").hidden = choosing;
  get("match-controls").hidden = choosing;
  get("wizard-cancel").hidden = !hasDuel || Boolean(connection);
  get("start-match").disabled = Boolean(connection);
  get("deck-open").disabled = Boolean(connection);
  get("wizard-menu").hidden = choosing || Boolean(connection);
  get("wizard-menu").disabled = duel.busy || (duel.turn === "rival" && !duel.winner);
  get("restart").hidden = choosing;
  for (const side of ["player", "rival"]) {
    const wizard = duel[side];
    const label = get(side + "-name");
    const name = names[side] || t(names[side] === null ? "computer" : "wizard");
    label.textContent = name;
    label.title = name;
    get(side + "-character").textContent = t("wizard_" + lineup[side]);
    get(side + "-hp").textContent = wizard.hp + " / 20";
    get(side + "-bar").value = wizard.hp;
    get(side + "-bar").setAttribute("aria-label", t(side === "player" ? "yourHealth" : "opponentHealth"));
    renderCondition(wizard, side);
  }
  get("phase").textContent = resultText() || t(duel.turn === "player" ? "yourTurn" : "opponentTurn");
  get("energy").textContent = t("energyTotal", { current: duel.player.energy, max: duel.player.energyLimit ?? 3 });
  get("message").textContent = message();
  const locked = choosing || (connection && (!connection.connected || connection.pending)) || duel.busy || duel.turn !== "player" || Boolean(duel.winner);
  get("end").disabled = locked;
  get("restart").disabled = Boolean(connection);
  get("room-reconnect").disabled = !connection || connection.socket.readyState !== WebSocket.CLOSED;
  get("room-leave").disabled = !connection;
  get("room-create").disabled = Boolean(connection && connection.socket.readyState < WebSocket.CLOSING);
  get("room-join").querySelector("button").disabled = get("room-create").disabled;
  renderResult();
  get("deck-count").textContent = t("deckCount", { count: quantity(duel.player.deck) });
  get("discard-count").textContent = t("discardCount", { count: quantity(duel.player.discard) });
  get("hand-count").textContent = t("handCount", { count: duel.player.hand.length, max: handLimit });
  get("rival-hand").textContent = t("opponentHand", { count: handSize(duel.rival) });
  renderHand(locked);
}

function renderHand(locked) {
  const hand = get("hand");
  const cards = duel.player.hand;
  const byId = new Map([...hand.children].map(button => [Number(button.dataset.cardId), button]));
  const ids = new Set(cards.map(card => card.id));
  for (const [id, button] of byId) {
    if (!ids.has(id)) button.remove();
  }
  for (const [index, card] of cards.entries()) {
    let button = byId.get(card.id);
    if (!button) {
      button = createCard(card);
      if (performance.now() - openingAt < 160 && !reducedMotion.matches) button.style.animationDelay = index * 95 + "ms";
      hand.append(button);
    }
    button.style.setProperty("--fan", index - (cards.length - 1) / 2);
    const mailed = duel.player.mailId === card.id;
    button.classList.toggle("mailed", mailed);
    button.querySelector(".card-type").textContent = t(spells[card.key].kind) + (mailed ? " · " + t("cardMailed") : "");
    button.disabled = locked || !canPlay(duel.player, card, duel.rival);
  }
}

function showImpact(copy, side, blocked) {
  const indicator = get("impact");
  impactCopy = copy;
  indicator.removeAttribute("hidden");
  indicator.className = "impact " + side + (blocked ? " blocked" : "");
  indicator.textContent = copy();
  indicator.getAnimations().forEach(animation => animation.cancel());
  if (!reducedMotion.matches) {
    indicator.animate(
      [{ opacity: 0, transform: "translateY(8px) scale(.8)" },
       { opacity: 1, transform: "translateY(0) scale(1.1)", offset: .22 },
       { opacity: 1, transform: "translateY(-13px)", offset: .65 },
       { opacity: 0, transform: "translateY(-24px)" }],
      { duration: 680, fill: "forwards" }
    );
  }
}

function localizeRevealedCard() {
  if (!revealedCard || get("played-card").hidden) return;
  const { side, key, isReaction } = revealedCard;
  const owner = t(side === "player" ? "you" : "opponent");
  get("played-owner").textContent = isReaction ? owner + " · " + t("trapTriggered") : owner;
  get("played-name").textContent = spellName(key) || t("hiddenTrap");
}

function revealCard(side, key, isReaction = false) {
  const panel = get("played-card");
  const art = panel.querySelector("img");
  art.src = spells[key]?.art || "assets/comic/card-card-back.png";
  revealedCard = { side, key, isReaction };
  panel.hidden = false;
  localizeRevealedCard();
  panel.getAnimations().forEach(animation => animation.cancel());
  if (!reducedMotion.matches) {
    panel.animate(
      [{ opacity: 0, translate: "0 -5px" }, { opacity: 1, translate: "0 0" },
       { opacity: 1, offset: .84 }, { opacity: 0 }],
      { duration: 1000, fill: "forwards" }
    );
  }
}

async function play(side, cardId) {
  if (duel.busy) return;
  const state = structuredClone(duel);
  const event = applyMove(state, side, { type: "play", id: cardId });
  if (event) await presentMove(state, event);
}

function moveMessage(event) {
  const yours = event.side === "player";
  if (event.type === "cancelled") return t("mailedOut", { spell: spellName("spark") });
  if (event.type === "trap") return t(yours ? "trapYou" : "trapOpponent");
  if (event.type === "attack") {
    const summary = [];
    if (event.trapKey) summary.push(t("trapSprung", { spell: spellName(event.trapKey) }));
    summary.push(event.damage ? t("damage", { damage: event.damage }) : t("blocked"));
    if (event.buried) summary.push(t("gooseBuried"));
    if (event.sacrificedTrap) summary.push(t(yours ? "trapFlipped" : "opponentTrapFlipped"));
    return summary.join(" ");
  }
  if (event.trapKey === "carbon") {
    return t("copyTriggered", { trap: spellName("carbon"), spell: spellName(event.key) });
  }
  switch (event.key) {
    case "spark": return t(yours ? "mailSent" : "mailReceived");
    case "flicker": return t(yours ? "cheeseOpponent" : "cheeseYou");
    case "comet": return t("snails");
    case "polish": return t(yours ? "encoreYou" : "encoreOpponent");
    case "soup": return t(yours ? "healedYou" : "healedOpponent", { hp: event.healed });
    case "cat": return t(yours ? "redrewYou" : "redrewOpponent", { count: event.redrawn });
    case "loan": return t("borrowed");
    case "receipt": return t("returnedTrap");
    default: return spellName(event.key);
  }
}

function startImpact(side, effect, damaged, trapKey = null) {
  animation = { side: opposite(side), other: side, damaged, effect, trapKey, start: performance.now(), stage: "impact" };
}

async function presentMove(state, event) {
  const current = revision;
  const side = event.side;
  const other = opposite(side);
  const spell = spells[event.key];
  const isAttack = event.type === "attack";
  duel.busy = true;

  if (event.mailHit) {
    duel[side].hp = Math.max(0, duel[side].hp - event.mailHit);
    duel[side].mailId = null;
    startImpact(side, "hit", [side]);
    showImpact(() => t("mailImpact"), side, false);
    playSound("spark");
    setMessage(side === "player" ? "mailOpened" : "opponentMailOpened");
    render();
    await pause(reducedMotion.matches ? 90 : 310);
    if (current !== revision) return;
    animation = null;
  }

  if (event.type !== "cancelled") revealCard(side, event.key || null);
  if (isAttack) {
    const launch = event.key === "flip" ? 420 : 260;
    animation = { side, other, launch, start: performance.now(), stage: "cast" };
    message = () => spellName(event.key);
    render();
    await pause(reducedMotion.matches ? 100 : launch);
    if (current !== revision) return;
  }

  duel = state;
  duel.busy = true;
  message = () => {
    const outcome = moveMessage(event);
    return event.mailHit && event.type !== "cancelled" ? t("mailPenalty") + " " + outcome : outcome;
  };
  if (event.trapKey) revealCard(other, event.trapKey, true);

  if (isAttack) {
    startImpact(other, event.trapKey ? "trap" : "hit", event.damage ? [other] : [], event.trapKey);
    showImpact(() => event.damage ? "−" + event.damage : t("dodged"), other, Boolean(event.trapKey));
    playSound(event.trapKey ? spells[event.trapKey].sound : spell.sound);
  } else if (event.type === "cancelled") {
    startImpact(side, "hit", [side]);
    playSound("knockout");
  } else {
    playSound(event.trapKey ? spells[event.trapKey].sound : spell?.sound || "set");
    if (event.healed) showImpact(() => t("healedImpact", { hp: event.healed }), side, true);
    if (event.key === "flicker") showImpact(() => t("nextTurnLoss"), other, true);
    if (event.key === "spark") showImpact(() => t("mailAttached"), other, true);
  }

  if (isAttack && duel.winner) playSound("knockout");
  render();
  await pause(reducedMotion.matches ? 100 : isAttack || duel.winner ? 470 : 230);
  if (current !== revision) return;
  animation = null;
  duel.busy = false;
  render();
}

function describeTurn(event) {
  if (event.fine) {
    message = () => t(event.side === "player" ? "tubaYou" : "tubaOpponent", {
      spell: spellName(event.trapKey),
      damage: event.fine
    });
  } else if (duel.turn !== "player") {
    setMessage("theirTurnNotice");
  } else if (event.reducedBy.cheese || event.reducedBy.debt) {
    setMessage("reducedEnergy", { count: duel.player.energy });
  } else {
    setMessage(event.drawn ? "cardDrawn" : "noCardDrawn");
  }
}

async function presentTurn(state, event) {
  const current = revision;
  duel = state;
  describeTurn(event);
  if (event.fine) {
    duel.busy = true;
    revealCard(opposite(event.side), event.trapKey, true);
    playSound("tuba");
    startImpact(event.side, "mirror", [event.side]);
    showImpact(() => t("tubaImpact", { damage: event.fine }), event.side, true);
    render();
    await pause(reducedMotion.matches ? 160 : 530);
    if (current !== revision) return;
    animation = null;
    duel.busy = false;
  }
  if (event.drawn) playSound("draw");
  render();
}

function advanceTurn(side) {
  const state = structuredClone(duel);
  const event = applyMove(state, side, { type: "end" });
  if (event) return presentTurn(state, event);
}

function rivalCardValue(card, wizard, opponent) {
  const spell = spells[card.key];
  if (spell.kind === "attack") {
    const power = attackPower(card.key, wizard, opponent);
    return power >= opponent.hp ? 15 : power + (card.key === "goose" && handSize(opponent) ? 1 : 0);
  }
  if (spell.kind === "trap") return card.key === "mirror" ? 2.5 : 2;
  switch (card.key) {
    case "spark": return 3.5;
    case "flicker": return 2.5;
    case "comet": return handSize(opponent) >= 3 ? 2.25 : 0;
    case "soup": return Math.min(5, 20 - wizard.hp) * (wizard.hp <= 7 ? 1.6 : .85);
    case "cat": return 1;
    case "loan": return wizard.snail !== "ready" && wizard.hand.some(entry =>
      spells[entry.key].cost === wizard.energy + 1 && spells[entry.key].kind === "attack"
    ) ? 10 : 0;
    case "receipt": return 3;
    default: return 2;
  }
}

async function endTurn() {
  if (duel.busy || duel.turn !== "player" || duel.winner) return;
  const current = revision;
  await advanceTurn("player");
  if (current !== revision || duel.winner) return;
  await pause(390);
  while (current === revision && !duel.winner) {
    const rival = duel.rival;
    const opponent = duel.player;
    const options = rival.hand.filter(card =>
      canPlay(rival, card, opponent) && (rival.mailId !== card.id || rival.hp > 3)
    )
      .map(card => ({ card, value: rivalCardValue(card, rival, opponent) - (rival.mailId === card.id ? 2.5 : 0) }))
      .sort((a, b) => b.value - a.value);
    if (!options.length || options[0].value <= 0) break;
    await play("rival", options[0].card.id);
    if (current !== revision || duel.winner) return;
    await pause(150);
  }
  if (current !== revision || duel.winner) return;
  await advanceTurn("rival");
}

function createCard(entry) {
  const key = entry.key;
  const spell = spells[key];
  const card = document.createElement("button");
  card.type = "button";
  card.className = "card " + spell.kind;
  card.dataset.spell = key;
  card.dataset.cardId = entry.id;
  const title = document.createElement("strong");
  title.className = "card-title";
  title.textContent = spellName(key);

  const cost = document.createElement("span");
  cost.className = "card-cost";
  cost.textContent = spell.cost;
  cost.setAttribute("aria-label", t("energyCost", { cost: spell.cost }));

  const art = document.createElement("img");
  art.className = "card-art";
  art.src = spell.art;
  art.alt = "";
  art.width = 600;
  art.height = 400;

  const copy = document.createElement("span");
  copy.className = "card-copy";
  const type = document.createElement("span");
  type.className = "card-type";
  const description = document.createElement("span");
  description.className = "card-description";
  description.textContent = spellCopy(key).description;
  copy.append(type, description);
  card.append(title, cost, art, copy);
  card.addEventListener("click", () => connection ? sendMove({ type: "play", id: entry.id }) : play("player", entry.id));
  return card;
}
get("end").addEventListener("click", () => connection ? sendMove({ type: "end" }) : endTurn());
get("wizard-picker").addEventListener("submit", event => {
  event.preventDefault();
  if (!connection) reset();
});
get("wizard-menu").addEventListener("click", () => {
  choosing = true;
  render();
  get("player-alias").focus();
});
get("wizard-cancel").addEventListener("click", () => {
  choosing = false;
  render();
  get("wizard-menu").focus();
});
get("restart").addEventListener("click", reset);
get("rematch").addEventListener("click", () => connection ? sendMove({ type: "rematch" }) : reset());

const arena = mountWizardArena(get("scene"), () => ({ duel, animation, openingAt, outcomeAt, lineup, choosing }), reducedMotion);
buildWizardPicker();
setupDeckBuilder();
setupPreferences();
render();
