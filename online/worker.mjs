import "../rules.js";
import "../roster.js";

const { makeDuel, applyMove, opposite, upgradeDuel, encoreIndex, validDeck } = globalThis.WizardRules;
const { normalizeChoice, chooseLineup, normalizeName } = globalThis.WizardRoster;
const codePattern = /^[A-Z0-9]{6}$/;

export default {
  fetch(request, env) {
    const match = new URL(request.url).pathname.match(/^\/room\/([A-Z0-9]{6})$/);
    if (!match || !codePattern.test(match[1])) return new Response("Room not found", { status: 404 });
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("WebSocket required", { status: 426 });
    }
    return env.ROOMS.getByName(match[1]).fetch(request);
  }
};

export class Room {
  constructor(ctx) {
    this.ctx = ctx;
  }

  async fetch(request) {
    const url = new URL(request.url);
    const token = url.searchParams.get("token");
    const mode = url.searchParams.get("mode");
    const choice = normalizeChoice(url.searchParams.get("wizard"));
    const playerName = normalizeName(url.searchParams.get("name"));
    const deck = url.searchParams.get("deck")?.split(",") ?? null;
    if (!/^[a-f0-9]{48}$/.test(token || "") || !["create", "join"].includes(mode)) {
      return new Response("Invalid session", { status: 400 });
    }

    return this.ctx.blockConcurrencyWhile(async () => {
      let room = await this.ctx.storage.get("room");
      if (!room && mode === "create") {
        room = {
          seats: { player: token, rival: null }, choices: { player: choice },
          names: { player: playerName }, decks: { player: deck }, duel: null, ready: [], first: "player"
        };
      }

      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      const reject = reason => {
        server.accept();
        server.send(JSON.stringify({ type: "error", reason }));
        server.close(1008, reason);
        return new Response(null, { status: 101, webSocket: client });
      };
      if (deck !== null && !validDeck(deck)) return reject("deck");
      if (!room) return reject("missing");
      upgradeDuel(room.duel);
      room.choices ??= {};
      room.names ??= {};
      room.decks ??= {};

      let seat = Object.keys(room.seats).find(key => room.seats[key] === token);
      if (!seat) {
        if (mode === "create" || room.seats.rival) return reject("full");
        seat = "rival";
        room.seats.rival = token;
        room.choices.rival = choice;
        room.names.rival = playerName;
        room.decks.rival = deck;
      }
      const fresh = !room.duel && Boolean(room.seats.rival);
      if (fresh) room.duel = makeDuel(room.first, room.decks);
      if (room.duel) room.wizards ??= chooseLineup(room.choices.player, room.choices.rival);

      for (const old of this.ctx.getWebSockets(seat)) old.close(4000, "Replaced");
      this.ctx.acceptWebSocket(server, [seat]);
      await this.save(room);
      this.broadcast(room, fresh ? { type: "opening" } : null);
      return new Response(null, { status: 101, webSocket: client });
    });
  }

  async webSocketMessage(socket, raw) {
    if (typeof raw !== "string" || raw.length > 128) return;
    let input;
    try { input = JSON.parse(raw); } catch { return; }
    if (!input || typeof input !== "object") return;
    return this.ctx.blockConcurrencyWhile(async () => {
      const room = await this.ctx.storage.get("room");
      const seat = this.ctx.getTags(socket)[0];
      if (!room?.duel || !seat || this.ctx.getWebSockets().filter(peer => peer.readyState === 1).length !== 2) {
        socket.send(JSON.stringify({ type: "notice" }));
        return;
      }

      upgradeDuel(room.duel);
      let event = null;
      if (input.type === "rematch" && room.duel.winner) {
        if (!room.ready.includes(seat)) room.ready.push(seat);
        if (room.ready.length === 2) {
          room.first = opposite(room.first);
          room.duel = makeDuel(room.first, room.decks);
          room.wizards = chooseLineup(room.choices?.player, room.choices?.rival);
          room.ready = [];
          event = { type: "opening" };
        }
      } else {
        event = applyMove(room.duel, seat, input);
        if (!event) {
          socket.send(JSON.stringify({ type: "notice" }));
          return;
        }
      }
      await this.save(room);
      this.broadcast(room, event);
    });
  }

  async webSocketClose(socket) {
    if (socket.readyState === 2) socket.close(1000, "Disconnected");
    await this.ctx.blockConcurrencyWhile(async () => {
      const room = await this.ctx.storage.get("room");
      if (room) this.broadcast(room, null, socket);
    });
  }

  async webSocketError(socket) {
    return this.webSocketClose(socket);
  }

  async save(room) {
    await this.ctx.storage.put("room", room);
    await this.ctx.storage.setAlarm(Date.now() + 24 * 60 * 60 * 1000);
  }

  async alarm() {
    for (const socket of this.ctx.getWebSockets()) socket.close(1000, "Room expired");
    await this.ctx.storage.deleteAll();
  }

  broadcast(room, event, exclude) {
    upgradeDuel(room.duel);
    const peers = this.ctx.getWebSockets().filter(socket => socket !== exclude && socket.readyState === 1);
    for (const socket of peers) {
      const seat = this.ctx.getTags(socket)[0];
      const mapSide = side => !side || side === "draw" ? side : side === seat ? "player" : "rival";
      const view = (wizard, own) => ({
        hp: wizard.hp, energy: wizard.energy, energyLimit: wizard.energyLimit,
        trap: own ? wizard.trap : Boolean(wizard.trap), snail: wizard.snail,
        cheese: wizard.cheese, debt: wizard.debt,
        mailId: own ? wizard.mailId : Boolean(wizard.mailId),
        deck: wizard.deck.length, discard: wizard.discard.length, handSize: wizard.hand.length,
        hand: own ? wizard.hand : [],
        canEncore: own ? encoreIndex(wizard) >= 0 : undefined
      });
      const duel = room.duel && {
        player: view(room.duel[seat], true),
        rival: view(room.duel[opposite(seat)], false),
        turn: mapSide(room.duel.turn), winner: mapSide(room.duel.winner)
      };
      const lineup = room.wizards && { player: room.wizards[seat], rival: room.wizards[opposite(seat)] };
      socket.send(JSON.stringify({
        wizards: lineup,
        names: { player: normalizeName(room.names?.[seat]), rival: normalizeName(room.names?.[opposite(seat)]) },
        type: "state", duel, connected: peers.length === 2, ready: room.ready.includes(seat),
        event: event?.side ? { ...event, side: mapSide(event.side) } : event
      }));
    }
  }
}
