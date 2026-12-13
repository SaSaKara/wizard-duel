"use strict";

const get = id => document.getElementById(id);
const systemMotion = matchMedia("(prefers-reduced-motion: reduce)");
const preferenceKey = "wizard-duel.preferences";
const settings = loadPreferences();
const reducedMotion = { get matches() { return systemMotion.matches || settings.calm; } };

function loadPreferences() {
  const initial = { name: "", wizard: "random", volume: 70, muted: false, calm: false, remember: false };
  try {
    const saved = JSON.parse(localStorage.getItem(preferenceKey));
    if (saved && typeof saved === "object") {
      return {
        name: typeof saved.name === "string" ? saved.name.slice(0, 20) : "",
        wizard: globalThis.WizardRoster.normalizeChoice(saved.wizard),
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
  get("sound-toggle").textContent = silent ? "Ses kapalı" : "Ses açık";
  get("volume-value").value = "%" + settings.volume;
  document.documentElement.classList.toggle("low-motion", reducedMotion.matches);
}

function setupPreferences() {
  get("player-alias").value = settings.name;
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
    syncPreferences();
    savePreferences();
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
  syncPreferences();
}

const { spells, handLimit, handSize, makeDuel, canPlay, opposite, applyMove, attackPower } = globalThis.WizardRules;
const { wizards, valid: isWizard, chooseLineup, normalizeName } = globalThis.WizardRoster;
let duel = makeDuel();
let names = { player: normalizeName(settings.name), rival: "Bilgisayar" };
let lineup = { player: "spoon", rival: "kettle" };
let choosing = true;
let hasDuel = false;
let outcomeAt = null;
let animation;
let revision = 0;
let openingAt = 0;
let message = "";
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

function selectedWizard() {
  return get("wizard-options").querySelector("input:checked")?.value || "random";
}

function buildWizardPicker() {
  const options = [["random", { name: "Rastgele" }], ...Object.entries(wizards)];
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
    label.textContent = wizard.name;
    tile.append(portrait, label);
    option.append(radio, tile);
    get("wizard-options").append(option);
  }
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
  message = "Kaşıklar hazır mı?";
  openingAt = performance.now();
  render();
  playSound("draw");
  await pause(reducedMotion.matches ? 130 : 760);
  if (current !== revision) return;
  duel.busy = false;
  message = duel.turn === "player" ? "İlk hamle senin." : "İlk hamle rakibin.";
  render();
}

function reset() {
  names = { player: normalizeName(get("player-alias").value), rival: "Bilgisayar" };
  setLineup(chooseLineup(selectedWizard(), "random"));
  return openDuel(makeDuel());
}

let connection = null;
const quantity = pile => typeof pile === "number" ? pile : pile.length;
const roomErrors = {
  missing: "Bu kodla bir oda bulunamadı.", full: "Bu oda dolu.",
  offline: "Oda sunucusuna ulaşılamadı.",
  config: "Oda sunucusunun adresi henüz ayarlanmadı."
};

function makeRoomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return [...crypto.getRandomValues(new Uint8Array(6))].map(value => alphabet[value % alphabet.length]).join("");
}

function connectRoom(mode, code, token, wizardChoice, playerName) {
  if (!window.WIZARD_ROOM_URL) {
    get("lobby-status").textContent = roomErrors.config;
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
  const socket = new WebSocket(url);
  const session = { socket, code, token, mode, wizardChoice, playerName, connected: false, active: false, pending: false, ready: false, queue: Promise.resolve() };
  connection = session;
  get("room-code-text").textContent = code;
  get("room-badge").hidden = true;
  get("lobby-status").textContent = "Bağlanıyor…";
  render();
  socket.addEventListener("message", ({ data }) => {
    session.queue = session.queue.then(async () => {
      if (connection !== session) return;
      const packet = JSON.parse(data);
      if (packet.type === "error") {
        get("lobby-status").textContent = roomErrors[packet.reason] || roomErrors.offline;
        session.failureShown = true;
        return;
      }
      session.pending = false;
      if (packet.type === "notice") {
        message = "Hamle uygulanamadı.";
        render();
        return;
      }
      if (packet.type !== "state") return;
      session.connected = packet.connected;
      session.ready = packet.ready;
      if (!packet.duel) {
        get("room-badge").hidden = false;
        get("lobby-status").textContent = "Arkadaşına bu kodu gönder. Bağlanmasını bekliyoruz.";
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
        message = "Odaya yeniden bağlandın.";
        render();
      } else if (!packet.event) {
        duel = packet.duel;
        if (!packet.connected) message = "Rakibin bağlantısı kesildi.";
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
      if (!session.failureShown) get("lobby-status").textContent = roomErrors.offline;
      if (session.active) message = "Bağlantı kesildi. Oda menüsünden yeniden bağlanabilirsin.";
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
    get("lobby-status").textContent = "Altı karakterli oda kodunu gir.";
    return;
  }
  const token = [...crypto.getRandomValues(new Uint8Array(24))].map(value => value.toString(16).padStart(2, "0")).join("");
  connectRoom(mode, code, token, selectedWizard(), normalizeName(get("player-alias").value));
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
  if (connection) connectRoom(connection.mode, connection.code, connection.token, connection.wizardChoice, connection.playerName);
});
get("room-leave").addEventListener("click", () => {
  const previous = connection;
  connection = null;
  previous?.socket.close();
  get("room-badge").hidden = true;
  get("lobby-status").textContent = "";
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
  trap.textContent = wizard.trap ? (side === "player" ? "◆ " + (spells[wizard.trap]?.name || "Tuzak kurulu") : "◆ Tuzak kurulu") : "◇ Tuzak yok";
  trap.title = trap.textContent;
  const conditions = [];
  if (wizard.mailId) conditions.push("Zarf");
  if (wizard.cheese) conditions.push("Peynir −1");
  if (wizard.debt) conditions.push("Borç −1");
  if (wizard.snail === "next") conditions.push("Sonraki tur: 1 kart");
  if (wizard.snail === "ready") conditions.push("Bu tur: 1 kart");
  if (wizard.snail === "spent") conditions.push("Kart hakkı bitti");
  const status = get(side + "-condition");
  status.textContent = conditions.join(" · ");
  status.hidden = !conditions.length;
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
  get("result-title").textContent = duel.winner === "draw" ? "Berabere." : duel.winner === "player" ? "Kazandın!" : "Rakip kazandı.";
  get("rematch").textContent = connection?.ready ? "Rakip bekleniyor…" : "Rövanş";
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
  get("wizard-menu").hidden = choosing || Boolean(connection);
  get("wizard-menu").disabled = duel.busy || (duel.turn === "rival" && !duel.winner);
  get("restart").hidden = choosing;
  for (const side of ["player", "rival"]) {
    const wizard = duel[side];
    const label = get(side + "-name");
    label.textContent = names[side];
    label.title = names[side];
    get(side + "-character").textContent = wizards[lineup[side]].name;
    get(side + "-hp").textContent = wizard.hp + " / 20";
    get(side + "-bar").value = wizard.hp;
    get(side + "-bar").setAttribute("aria-label", side === "player" ? "Canın" : "Rakibin canı");
    renderCondition(wizard, side);
  }
  get("phase").textContent = duel.winner ? (duel.winner === "draw" ? "Berabere" : duel.winner === "player" ? "Kazandın!" : "Rakip kazandı.") :
    (duel.turn === "player" ? "Senin turun" : "Rakibin turu");
  get("energy").textContent = duel.player.energy + " / " + (duel.player.energyLimit ?? 3) + " enerji";
  get("message").textContent = message;
  const locked = choosing || (connection && (!connection.connected || connection.pending)) || duel.busy || duel.turn !== "player" || Boolean(duel.winner);
  get("end").disabled = locked;
  get("restart").disabled = Boolean(connection);
  get("room-reconnect").disabled = !connection || connection.socket.readyState !== WebSocket.CLOSED;
  get("room-leave").disabled = !connection;
  get("room-create").disabled = Boolean(connection && connection.socket.readyState < WebSocket.CLOSING);
  get("room-join").querySelector("button").disabled = get("room-create").disabled;
  renderResult();
  get("deck-count").textContent = "Deste " + quantity(duel.player.deck);
  get("discard-count").textContent = "Atılan " + quantity(duel.player.discard);
  get("hand-count").textContent = "El " + duel.player.hand.length + " / " + handLimit;
  get("rival-hand").textContent = "Rakip " + handSize(duel.rival) + " kart";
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
    button.querySelector(".card-type").textContent = spells[card.key].type + (mailed ? " · Zarf: −3 can" : "");
    button.disabled = locked || !canPlay(duel.player, card, duel.rival);
  }
}

function showImpact(text, side, blocked) {
  const indicator = get("impact");
  indicator.removeAttribute("hidden");
  indicator.className = "impact " + side + (blocked ? " blocked" : "");
  indicator.textContent = text;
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

function revealCard(side, key, isReaction = false) {
  const panel = get("played-card");
  const spell = key ? spells[key] : null;
  const art = panel.querySelector("img");
  art.src = spell ? spell.art : "assets/comic/card-card-back.png";
  get("played-owner").textContent = side === "player" ? "Sen" : "Rakip";
  get("played-name").textContent = spell ? spell.name : "Kapalı tuzak";
  if (isReaction) get("played-owner").textContent += " · Tuzak açıldı";
  panel.hidden = false;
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
  const name = yours ? "Sen" : "Rakip";
  if (event.type === "cancelled") return "Postayla Tokat 3 hasar verdi. Zarflı kart oynanamadı.";
  if (event.type === "trap") return name + " bir tuzak kurdu.";
  if (event.type === "attack") {
    const summary = [];
    if (event.trapKey) summary.push(spells[event.trapKey].name + " açıldı.");
    summary.push(event.damage ? event.damage + " hasar." : "Hasar engellendi.");
    if (event.buried) summary.push("Kaz en yeni kartı destenin altına götürdü.");
    if (event.sacrificedTrap) summary.push("Masayla birlikte tuzak da devrildi.");
    return summary.join(" ");
  }
  if (event.trapKey === "carbon") return "Karbon Kopya açıldı. " + spells[event.key].name + " kopyalandı.";
  switch (event.key) {
    case "spark": return yours ? "Rakibin en eski kartı zarflandı." : "En eski kartın zarflandı. Oynarsan 3 hasar alırsın.";
    case "flicker": return (yours ? "Rakip" : "Sen") + " sonraki tura 1 eksik enerjiyle başlayacak.";
    case "comet": return "İki salyangoz. Sıradaki turlarınızda birer kart hakkı.";
    case "polish": return name + " atılan son numarayı eline geri aldı.";
    case "soup": return name + " " + event.healed + " can yeniledi.";
    case "cat": return name + " " + event.redrawn + " kartı yeniden çekti.";
    case "loan": return "+1 enerji şimdi, −1 enerji sonraki tur.";
    case "receipt": return "Kurulu tuzak kapalı olarak destenin altına döndü.";
    default: return spells[event.key].name;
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
    showImpact("ZARF! −3", side, false);
    playSound("spark");
    message = "Zarf açıldı. 3 hasar.";
    render();
    await pause(reducedMotion.matches ? 90 : 310);
    if (current !== revision) return;
    animation = null;
  }

  if (event.type !== "cancelled") revealCard(side, event.key || null);
  if (isAttack) {
    const launch = event.key === "flip" ? 420 : 260;
    animation = { side, other, launch, start: performance.now(), stage: "cast" };
    message = spell.name;
    render();
    await pause(reducedMotion.matches ? 100 : launch);
    if (current !== revision) return;
  }

  duel = state;
  duel.busy = true;
  message = moveMessage(event);
  if (event.mailHit && event.type !== "cancelled") message = "Zarf: −3 can. " + message;
  if (event.trapKey) revealCard(other, event.trapKey, true);

  if (isAttack) {
    startImpact(other, event.trapKey ? "trap" : "hit", event.damage ? [other] : [], event.trapKey);
    showImpact(event.damage ? "−" + event.damage : "Sıyrıldı", other, Boolean(event.trapKey));
    playSound(event.trapKey ? spells[event.trapKey].sound : spell.sound);
  } else if (event.type === "cancelled") {
    startImpact(side, "hit", [side]);
    playSound("knockout");
  } else {
    playSound(event.trapKey ? spells[event.trapKey].sound : spell?.sound || "set");
    if (event.healed) showImpact("+" + event.healed + " can", side, true);
    if (event.key === "flicker") showImpact("Sonraki tur −1", other, true);
    if (event.key === "spark") showImpact("Zarf takıldı", other, true);
  }

  if (isAttack && duel.winner) playSound("knockout");
  render();
  await pause(reducedMotion.matches ? 100 : isAttack || duel.winner ? 470 : 230);
  if (current !== revision) return;
  animation = null;
  duel.busy = false;
  render();
}

function turnMessage(event) {
  if (event.fine) return "Hüzünlü Tuba: " + (event.side === "player" ? "sana " : "rakibe ") + event.fine + " hasar.";
  if (duel.turn !== "player") return "Sıra rakipte.";
  if (event.reducedBy.cheese || event.reducedBy.debt) return "Bu tur " + duel.player.energy + " enerjin var.";
  return event.drawn ? "Destenden bir kart çektin." : "Yeni kart çekemedin.";
}

async function presentTurn(state, event) {
  const current = revision;
  duel = state;
  message = turnMessage(event);
  if (event.fine) {
    duel.busy = true;
    revealCard(opposite(event.side), event.trapKey, true);
    playSound("tuba");
    startImpact(event.side, "mirror", [event.side]);
    showImpact("Tuba −" + event.fine, event.side, true);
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
  title.textContent = spell.name;

  const cost = document.createElement("span");
  cost.className = "card-cost";
  cost.textContent = spell.cost;
  cost.setAttribute("aria-label", spell.cost + " enerji");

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
  type.textContent = spell.type;
  const description = document.createElement("span");
  description.className = "card-description";
  description.textContent = spell.description;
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
setupPreferences();
render();
