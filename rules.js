"use strict";

globalThis.WizardRules = (() => {
  const spells = {
    spark: { name: "Postayla Tokat", kind: "trick", cost: 1, sound: "set", description: "Rakibin en eski kartını zarfla. Oynarsa önce 3 hasar alır." },
    flicker: { name: "Çizmede Peynir", kind: "trick", cost: 1, sound: "flicker", description: "Rakip sonraki tura −1 enerjiyle başlar." },
    comet: { name: "İki Salyangoz", kind: "trick", cost: 2, sound: "set", description: "İkinizin de sonraki turunda en fazla birer kart." },
    seal: { name: "Olduğun Yere Işınlan", kind: "trap", cost: 1, trigger: "attack", sound: "trap", description: "İlk saldırının 2 hasarından sıyrıl." },
    mirror: { name: "Hüzünlü Tuba", kind: "trap", cost: 1, trigger: "end", sound: "tuba", description: "Rakip tur sonunda kalan enerjisi kadar hasar alır. En çok 3." },
    polish: { name: "Kiralık Alkış", kind: "trick", cost: 1, sound: "set", description: "Son attığın Hile/Saldırıyı geri al. Alkış hariç." },
    soup: { name: "Kâsesiz Çorba", kind: "trick", cost: 2, sound: "set", description: "En yeni diğer kartını destenin altına koy. +5 can." },
    cat: { name: "Kütüphane Kedisi", kind: "trick", cost: 1, sound: "draw", description: "Diğer el kartlarını destenin altına koy. O kadar kart çek." },
    loan: { name: "Yarının Pilini Çal", kind: "trick", cost: 0, sound: "set", description: "Şimdi +1 enerji, sonraki tur −1." },
    carbon: { name: "Karbon Kopya", kind: "trap", cost: 1, trigger: "trick", sound: "draw", description: "Rakibin ilk Hilesini eline kopyala. Elin doluysa bekle." },
    receipt: { name: "Tuzak İade Fişi", kind: "trick", cost: 1, sound: "draw", description: "Rakibin tuzağını kapalı olarak destesinin altına koy." },
    exam: { name: "Habersiz Yoklama", kind: "attack", cost: 2, sound: "hit", description: "Rakibin elindeki kart sayısı kadar hasar ver." },
    goose: { name: "Kapkaççı Kaz", kind: "attack", cost: 2, sound: "hit", description: "3 hasar. İsabet ederse rakibin en yeni kartı destesinin altına." },
    flip: { name: "Masa Devrildi", kind: "attack", cost: 2, sound: "comet", description: "3 hasar. Kendi tuzağını da harcarsan 5." }
  };
  const spellTypes = { trick: "Hile", trap: "Tuzak", attack: "Saldırı" };
  for (const [key, spell] of Object.entries(spells)) {
    spell.type = spellTypes[spell.kind];
    spell.art = "assets/comic/prank-" + key + ".png";
  }

  const deckList = [
    ...Object.keys(spells), "spark", "mirror",
    "exam", "exam", "goose", "goose", "flip", "flip"
  ];
  const rulesVersion = 2;
  const handLimit = 5;
  const opposite = side => side === "player" ? "rival" : "player";
  const handSize = wizard => wizard.handSize ?? wizard.hand.length;

  function shuffle(cards) {
    const shuffled = [...cards];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  function fresh() {
    const deck = shuffle(deckList);
    if (!deck.slice(-4).some(key => spells[key].kind === "attack")) {
      const index = deck.findLastIndex(key => spells[key].kind === "attack");
      [deck[index], deck[deck.length - 4]] = [deck[deck.length - 4], deck[index]];
    }
    return {
      hp: 20, energy: 3, energyLimit: 3, trap: null, snail: null,
      cheese: false, debt: false, mailId: null, deck, hand: [], discard: [], nextId: 0
    };
  }

  function addToHand(wizard, key) {
    wizard.hand.push({ id: ++wizard.nextId, key });
  }

  function drawCard(wizard) {
    if (wizard.hand.length >= handLimit) return false;
    if (!wizard.deck.length) {
      wizard.deck = shuffle(wizard.discard);
      wizard.discard = [];
    }
    if (!wizard.deck.length) return false;
    addToHand(wizard, wizard.deck.pop());
    return true;
  }

  function makeDuel(turn = "player") {
    const duel = { player: fresh(), rival: fresh(), turn, winner: null, version: rulesVersion };
    for (const wizard of [duel.player, duel.rival]) {
      for (let i = 0; i < 4; i++) drawCard(wizard);
    }
    return duel;
  }

  function upgradeDuel(duel) {
    if (!duel || duel.version === rulesVersion) return;
    const replacements = { spark: "flip", flicker: "goose", comet: "exam" };
    const replace = key => replacements[key] || key;
    for (const wizard of [duel.player, duel.rival]) {
      wizard.hand.forEach(card => { card.key = replace(card.key); });
      wizard.discard = wizard.discard.map(replace);
      wizard.deck = shuffle([...wizard.deck.map(replace), "spark", "flicker", "comet", "soup", "cat", "loan", "carbon", "receipt"]);
      Object.assign(wizard, { energyLimit: 3, snail: null, cheese: false, debt: false, mailId: null });
    }
    duel.version = rulesVersion;
  }

  function encoreIndex(wizard) {
    return wizard.discard.findLastIndex(key => key !== "polish" && spells[key].kind !== "trap");
  }

  function canPlay(wizard, card, opponent) {
    const spell = spells[card.key];
    if (!spell || wizard.energy < spell.cost || wizard.snail === "spent") return false;
    if (spell.kind === "trap") return !wizard.trap;
    switch (card.key) {
      case "spark": return !opponent.mailId && handSize(opponent) > 0;
      case "flicker": return !opponent.cheese;
      case "comet": return !wizard.snail && !opponent.snail;
      case "polish": return wizard.canEncore ?? encoreIndex(wizard) >= 0;
      case "soup": return wizard.hp < 20 && handSize(wizard) > 1;
      case "cat": return handSize(wizard) > 1;
      case "loan": return !wizard.debt;
      case "receipt": return Boolean(opponent.trap);
      case "exam": return handSize(opponent) > 0;
      default: return true;
    }
  }

  function removeCard(wizard, index) {
    const [card] = wizard.hand.splice(index, 1);
    if (wizard.mailId === card.id) wizard.mailId = null;
    return card;
  }

  function trapsOn(wizard, trigger) {
    return wizard.trap && spells[wizard.trap].trigger === trigger;
  }

  function springTrap(wizard) {
    const key = wizard.trap;
    wizard.trap = null;
    wizard.discard.push(key);
    return key;
  }

  function dealDamage(wizard, damage) {
    wizard.hp = Math.max(0, wizard.hp - damage);
  }

  function finishIfDefeated(duel, side) {
    if (duel.player.hp && duel.rival.hp) return;
    if (!duel.player.hp && !duel.rival.hp) duel.winner = "draw";
    else duel.winner = duel[side].hp ? side : opposite(side);
  }

  function endTurn(duel, side, caster, target) {
    const trapKey = trapsOn(target, "end") && caster.energy > 0 ? springTrap(target) : null;
    const fine = trapKey ? Math.min(caster.energy, 3) : 0;
    dealDamage(caster, fine);
    finishIfDefeated(duel, side);
    if (caster.snail !== "next") caster.snail = null;

    if (duel.winner) return { type: "end", side, trapKey, fine, drawn: false };
    duel.turn = opposite(side);
    target.energyLimit = 3 - Number(target.cheese) - Number(target.debt);
    target.energy = target.energyLimit;
    const reducedBy = { cheese: target.cheese, debt: target.debt };
    target.cheese = false;
    target.debt = false;
    if (target.snail === "next") target.snail = "ready";
    const drawn = drawCard(target);
    return { type: "end", side, trapKey, fine, drawn, reducedBy };
  }

  function attackPower(key, caster, target) {
    if (key === "exam") return handSize(target);
    if (key === "flip" && caster.trap) return 5;
    return 3;
  }

  function resolveAttack(caster, target, key) {
    const power = attackPower(key, caster, target) + (caster.boost || 0);
    caster.boost = 0;
    const sacrificedTrap = key === "flip" && Boolean(caster.trap);
    if (sacrificedTrap) springTrap(caster);
    const trapKey = trapsOn(target, "attack") ? springTrap(target) : null;
    const damage = Math.max(0, power - (trapKey ? 2 : 0));
    dealDamage(target, damage);
    const buried = key === "goose" && damage > 0 && target.hand.length > 0;
    if (buried) target.deck.unshift(removeCard(target, target.hand.length - 1).key);
    return { type: "attack", damage, trapKey, sacrificedTrap, buried };
  }

  function resolveTrick(caster, target, key) {
    switch (key) {
      case "spark":
        target.mailId = target.hand[0].id;
        break;
      case "flicker":
        target.cheese = true;
        break;
      case "comet":
        caster.snail = target.snail = "next";
        break;
      case "polish": {
        const [repeat] = caster.discard.splice(encoreIndex(caster), 1);
        addToHand(caster, repeat);
        break;
      }
      case "soup": {
        caster.deck.unshift(removeCard(caster, caster.hand.length - 1).key);
        const healed = Math.min(5, 20 - caster.hp);
        caster.hp += healed;
        return { healed };
      }
      case "cat": {
        const previous = caster.hand.splice(0).map(card => card.key);
        caster.mailId = null;
        let redrawn = 0;
        while (redrawn < previous.length && drawCard(caster)) redrawn++;
        caster.deck.unshift(...previous);
        for (let i = redrawn; i < previous.length; i++) drawCard(caster);
        return { redrawn: previous.length };
      }
      case "loan":
        caster.energy++;
        caster.energyLimit++;
        caster.debt = true;
        break;
      case "receipt":
        target.deck.unshift(target.trap);
        target.trap = null;
        break;
    }
    return {};
  }

  function applyMove(duel, side, move) {
    if (side !== duel.turn || duel.winner) return null;
    const caster = duel[side];
    const target = duel[opposite(side)];
    if (move.type === "end") return endTurn(duel, side, caster, target);
    if (move.type !== "play") return null;
    const index = caster.hand.findIndex(card => card.id === move.id);
    const card = caster.hand[index];
    if (!card || !canPlay(caster, card, target)) return null;

    const spell = spells[card.key];
    const opensMail = caster.mailId === card.id;
    removeCard(caster, index);
    caster.energy -= spell.cost;
    if (caster.snail === "ready") caster.snail = "spent";
    const event = { side, mailHit: opensMail ? 3 : 0 };
    if (spell.kind !== "trap") event.key = card.key;
    if (opensMail) {
      dealDamage(caster, event.mailHit);
      finishIfDefeated(duel, side);
      if (duel.winner) {
        caster.discard.push(card.key);
        return { ...event, type: "cancelled" };
      }
    }

    if (spell.kind === "trap") {
      caster.trap = card.key;
      return { ...event, type: "trap" };
    }
    if (spell.kind === "attack") {
      caster.discard.push(card.key);
      const attack = resolveAttack(caster, target, card.key);
      finishIfDefeated(duel, side);
      return { ...event, ...attack };
    }

    const details = resolveTrick(caster, target, card.key);
    caster.discard.push(card.key);
    const trapKey = trapsOn(target, "trick") && target.hand.length < handLimit ? springTrap(target) : null;
    if (trapKey) addToHand(target, card.key);
    return { ...event, type: "trick", trapKey, ...details };
  }

  return { spells, handLimit, handSize, makeDuel, upgradeDuel, canPlay, opposite, applyMove, encoreIndex, attackPower };
})();
