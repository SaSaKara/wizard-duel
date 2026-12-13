"use strict";

globalThis.WizardCopy = {
  labels: {
    playFriend: { en: "Play a Friend", tr: "Arkadaşla oyna" },
    soundOn: { en: "Sound On", tr: "Ses açık" },
    soundOff: { en: "Sound Off", tr: "Ses kapalı" },
    mainMenu: { en: "Main Menu", tr: "Ana menü" },
    restart: { en: "Restart", tr: "Yeniden başla" },
    playerName: { en: "Player Name", tr: "Oyuncu adı" },
    language: { en: "Language", tr: "Dil" },
    wizard: { en: "Wizard", tr: "Büyücü" },
    wizard_random: { en: "Random", tr: "Rastgele" },
    wizard_spoon: { en: "Spoon", tr: "Kaşıkçı" },
    wizard_kettle: { en: "Kettle", tr: "Çaydanlık" },
    wizard_paper: { en: "Paper", tr: "Kâğıtçı" },
    settings: { en: "Settings", tr: "Ayarlar" },
    volume: { en: "Volume", tr: "Ses seviyesi" },
    volumeValue: { en: "{value}%", tr: "%{value}" },
    reduceMotion: { en: "Reduce Motion", tr: "Hareketi azalt" },
    remember: { en: "Remember Settings", tr: "Bu cihazda hatırla" },
    playComputer: { en: "Play the Computer", tr: "Bilgisayara karşı" },
    resume: { en: "Resume Match", tr: "Maça dön" },
    arena: { en: "Duel Arena", tr: "Düello sahnesi" },
    controls: { en: "Match Controls", tr: "Hamleler" },
    rematch: { en: "Rematch", tr: "Rövanş" },
    endTurn: { en: "End Turn", tr: "Turu bitir" },
    yourHand: { en: "Your Cards", tr: "Elindeki kartlar" },
    friendDuel: { en: "Duel a Friend", tr: "Arkadaş düellosu" },
    roomCode: { en: "Room Code", tr: "Oda kodu" },
    createRoom: { en: "Create Room", tr: "Oda oluştur" },
    joinRoom: { en: "Join", tr: "Katıl" },
    reconnect: { en: "Reconnect", tr: "Yeniden bağlan" },
    leaveRoom: { en: "Leave Room", tr: "Odadan çık" },
    close: { en: "Close", tr: "Kapat" },
    computer: { en: "Computer", tr: "Bilgisayar" },
    opening: { en: "Spoons at the ready?", tr: "Kaşıklar hazır mı?" },
    firstYou: { en: "You go first.", tr: "İlk hamle senin." },
    firstOpponent: { en: "Your opponent goes first.", tr: "İlk hamle rakibin." },
    roomMissing: { en: "No room found with that code.", tr: "Bu kodla bir oda bulunamadı." },
    roomFull: { en: "This room is full.", tr: "Bu oda dolu." },
    roomOffline: { en: "Couldn’t reach the room server.", tr: "Oda sunucusuna ulaşılamadı." },
    roomUnconfigured: { en: "The room server hasn’t been configured.", tr: "Oda sunucusunun adresi henüz ayarlanmadı." },
    roomConnecting: { en: "Connecting…", tr: "Bağlanıyor…" },
    roomWaiting: { en: "Send this code to your friend to join.", tr: "Arkadaşına bu kodu gönder. Bağlanmasını bekliyoruz." },
    roomCodeRequired: { en: "Enter the six-character room code.", tr: "Altı karakterli oda kodunu gir." },
    moveRejected: { en: "That move couldn’t be played.", tr: "Hamle uygulanamadı." },
    rejoined: { en: "You rejoined the room.", tr: "Odaya yeniden bağlandın." },
    opponentDisconnected: { en: "Your opponent disconnected.", tr: "Rakibin bağlantısı kesildi." },
    disconnected: { en: "You disconnected. Open the room menu to reconnect.", tr: "Bağlantı kesildi. Oda menüsünden yeniden bağlanabilirsin." },
    trapSet: { en: "Trap Set", tr: "Tuzak kurulu" },
    noTrap: { en: "No Trap", tr: "Tuzak yok" },
    mailed: { en: "Mailed", tr: "Zarf" },
    cheese: { en: "Cheese −1", tr: "Peynir −1" },
    debt: { en: "Debt −1", tr: "Borç −1" },
    snailNext: { en: "Next turn · 1 card", tr: "Sonraki tur: 1 kart" },
    snailReady: { en: "This turn · 1 card", tr: "Bu tur: 1 kart" },
    snailSpent: { en: "Card limit reached", tr: "Kart hakkı bitti" },
    drawGame: { en: "Draw", tr: "Berabere" },
    won: { en: "You won!", tr: "Kazandın!" },
    lost: { en: "Your opponent won.", tr: "Rakip kazandı." },
    waitingRematch: { en: "Waiting for Opponent…", tr: "Rakip bekleniyor…" },
    yourHealth: { en: "Your Health", tr: "Canın" },
    opponentHealth: { en: "Opponent’s Health", tr: "Rakibin canı" },
    yourTurn: { en: "Your Turn", tr: "Senin turun" },
    opponentTurn: { en: "Opponent’s Turn", tr: "Rakibin turu" },
    energyTotal: { en: "{current} / {max} energy", tr: "{current} / {max} enerji" },
    energyCost: { en: "{cost} energy", tr: "{cost} enerji" },
    deckCount: { en: "Deck {count}", tr: "Deste {count}" },
    editDeck: { en: "Edit Deck", tr: "Deste düzenle" },
    starterDeck: { en: "Starter Deck", tr: "Başlangıç destesi" },
    saveDeck: { en: "Save Deck", tr: "Desteyi kaydet" },
    cancel: { en: "Cancel", tr: "Vazgeç" },
    deckTotal: { en: "{count} / {max} cards", tr: "{count} / {max} kart" },
    deckRules: { en: "Up to {limit} copies per card. Include at least one Attack.", tr: "Her karttan en çok {limit} kopya. Destende en az bir Saldırı olsun." },
    deckAdd: { en: "Add {card}", tr: "{card} ekle" },
    deckRemove: { en: "Remove {card}", tr: "{card} çıkar" },
    roomInvalidDeck: { en: "This deck can’t be used in a room. Check your deck in the main menu.", tr: "Bu deste oda maçında kullanılamıyor. Ana menüden desteni kontrol et." },
    discardCount: { en: "Discard {count}", tr: "Atılan {count}" },
    handCount: { en: "Hand {count} / {max}", tr: "El {count} / {max}" },
    opponentHand: { en: "Opponent’s hand {count}", tr: "Rakibin eli {count}" },
    trick: { en: "Trick", tr: "Hile" },
    trap: { en: "Trap", tr: "Tuzak" },
    attack: { en: "Attack", tr: "Saldırı" },
    cardMailed: { en: "Mail −3 HP", tr: "Zarf: −3 can" },
    you: { en: "You", tr: "Sen" },
    opponent: { en: "Opponent", tr: "Rakip" },
    hiddenTrap: { en: "Face-down Trap", tr: "Kapalı tuzak" },
    trapTriggered: { en: "Trap Triggered", tr: "Tuzak açıldı" },
    mailedOut: { en: "{spell} dealt 3 damage. The mailed card was cancelled.", tr: "{spell} 3 hasar verdi. Zarflı kart oynanamadı." },
    trapYou: { en: "You set a trap.", tr: "Bir tuzak kurdun." },
    trapOpponent: { en: "Your opponent set a trap.", tr: "Rakip bir tuzak kurdu." },
    trapSprung: { en: "{spell} triggered.", tr: "{spell} açıldı." },
    damage: { en: "{damage} damage.", tr: "{damage} hasar." },
    blocked: { en: "Damage blocked.", tr: "Hasar engellendi." },
    gooseBuried: { en: "The goose buried the newest card at the bottom of the deck.", tr: "Kaz en yeni kartı destenin altına götürdü." },
    trapFlipped: { en: "Your trap went over with the table.", tr: "Masayla birlikte tuzak da devrildi." },
    opponentTrapFlipped: { en: "The opponent’s trap went over with the table.", tr: "Rakibin tuzağı masayla birlikte devrildi." },
    copyTriggered: { en: "{trap} triggered and copied {spell}.", tr: "{trap} açıldı. {spell} kopyalandı." },
    mailSent: { en: "You mailed your opponent’s oldest card.", tr: "Rakibin en eski kartı zarflandı." },
    mailReceived: { en: "Your oldest card is mailed. It deals 3 damage to you when played.", tr: "En eski kartın zarflandı. Oynarsan 3 hasar alırsın." },
    cheeseYou: { en: "You start your next turn with 1 less energy.", tr: "Sonraki tura 1 eksik enerjiyle başlayacaksın." },
    cheeseOpponent: { en: "Your opponent starts their next turn with 1 less energy.", tr: "Rakip sonraki tura 1 eksik enerjiyle başlayacak." },
    snails: { en: "Two snails. You each get one card play on your next turn.", tr: "İki salyangoz. Sıradaki turlarınızda birer kart hakkı." },
    encoreYou: { en: "You took back your last discarded spell.", tr: "Atılan son numarayı eline geri aldın." },
    encoreOpponent: { en: "Your opponent took back their last discarded spell.", tr: "Rakip atılan son numarayı eline geri aldı." },
    healedYou: { en: "You recovered {hp} HP.", tr: "{hp} can yeniledin." },
    healedOpponent: { en: "Your opponent recovered {hp} HP.", tr: "Rakip {hp} can yeniledi." },
    redrewYou: { en: "You redrew your hand ({count}).", tr: "Elini yeniden çektin ({count} kart)." },
    redrewOpponent: { en: "Your opponent redrew their hand ({count}).", tr: "Rakip elini yeniden çekti ({count} kart)." },
    borrowed: { en: "+1 energy now, −1 next turn.", tr: "+1 enerji şimdi, −1 enerji sonraki tur." },
    returnedTrap: { en: "The trap went to the bottom of the deck face down.", tr: "Kurulu tuzak kapalı olarak destenin altına döndü." },
    mailImpact: { en: "MAIL! −3", tr: "ZARF! −3" },
    mailOpened: { en: "You opened the envelope. 3 damage.", tr: "Zarf açıldı. 3 hasar." },
    opponentMailOpened: { en: "Your opponent opened the envelope. 3 damage.", tr: "Rakip zarfı açtı. 3 hasar." },
    mailPenalty: { en: "Mail dealt 3 damage.", tr: "Zarf: −3 can." },
    dodged: { en: "Dodged", tr: "Sıyrıldı" },
    healedImpact: { en: "+{hp} HP", tr: "+{hp} can" },
    nextTurnLoss: { en: "Next turn −1", tr: "Sonraki tur −1" },
    mailAttached: { en: "Mailed!", tr: "Zarf takıldı" },
    tubaYou: { en: "{spell} dealt {damage} damage to you.", tr: "{spell} sana {damage} hasar verdi." },
    tubaOpponent: { en: "{spell} dealt {damage} damage to your opponent.", tr: "{spell} rakibe {damage} hasar verdi." },
    theirTurnNotice: { en: "It’s your opponent’s turn.", tr: "Sıra rakipte." },
    reducedEnergy: { en: "You have {count} energy this turn.", tr: "Bu tur {count} enerjin var." },
    cardDrawn: { en: "You drew a card.", tr: "Destenden bir kart çektin." },
    noCardDrawn: { en: "You couldn’t draw a card.", tr: "Yeni kart çekemedin." },
    tubaImpact: { en: "Tuba −{damage}", tr: "Tuba −{damage}" }
  },
  spells: {
    spark: {
      en: { name: "Slap by Mail", description: "Mail your opponent’s oldest card. Playing it deals 3 damage to them first." },
      tr: { name: "Postayla Tokat", description: "Rakibin en eski kartını zarfla. Oynarsa önce 3 hasar alır." }
    },
    flicker: {
      en: { name: "Boot Cheese", description: "Your opponent starts their next turn with 1 less energy." },
      tr: { name: "Çizmede Peynir", description: "Rakip sonraki tura −1 enerjiyle başlar." }
    },
    comet: {
      en: { name: "Two Snails", description: "You each get one card play on your next turn." },
      tr: { name: "İki Salyangoz", description: "İkinizin de sonraki turunda en fazla birer kart." }
    },
    seal: {
      en: { name: "Teleport in Place", description: "Block 2 damage from the next attack." },
      tr: { name: "Olduğun Yere Işınlan", description: "İlk saldırının 2 hasarından sıyrıl." }
    },
    mirror: {
      en: { name: "Sad Tuba", description: "At the end of your opponent’s turn, deal 1 damage per unspent energy, up to 3." },
      tr: { name: "Hüzünlü Tuba", description: "Rakip tur sonunda kalan enerjisi kadar hasar alır. En çok 3." }
    },
    polish: {
      en: { name: "Rent-a-Cheer", description: "Take back your last discarded Trick or Attack. Skip copies of Rent-a-Cheer." },
      tr: { name: "Kiralık Alkış", description: "Son attığın Hile/Saldırıyı geri al. Alkış hariç." }
    },
    soup: {
      en: { name: "Bowlless Soup", description: "Put your newest remaining card on the bottom of your deck. Heal 5 HP." },
      tr: { name: "Kâsesiz Çorba", description: "En yeni diğer kartını destenin altına koy. +5 can." }
    },
    cat: {
      en: { name: "Library Cat", description: "Put the rest of your hand on the bottom of your deck. Draw the same number of cards." },
      tr: { name: "Kütüphane Kedisi", description: "Diğer el kartlarını destenin altına koy. O kadar kart çek." }
    },
    loan: {
      en: { name: "Tomorrow’s Battery", description: "Gain 1 energy now. Start your next turn with 1 less energy." },
      tr: { name: "Yarının Pilini Çal", description: "Şimdi +1 enerji, sonraki tur −1." }
    },
    carbon: {
      en: { name: "Carbon Copy", description: "Copy your opponent’s first Trick to your hand. If your hand is full, the trap waits." },
      tr: { name: "Karbon Kopya", description: "Rakibin ilk Hilesini eline kopyala. Elin doluysa bekle." }
    },
    receipt: {
      en: { name: "Trap Return Slip", description: "Put your opponent’s trap face down on the bottom of their deck." },
      tr: { name: "Tuzak İade Fişi", description: "Rakibin tuzağını kapalı olarak destesinin altına koy." }
    },
    exam: {
      en: { name: "Pop Quiz", description: "Deal damage equal to the number of cards in your opponent’s hand." },
      tr: { name: "Habersiz Yoklama", description: "Rakibin elindeki kart sayısı kadar hasar ver." }
    },
    goose: {
      en: { name: "Pickpocket Goose", description: "Deal 3 damage. On a hit, bury your opponent’s newest card at the bottom of their deck." },
      tr: { name: "Kapkaççı Kaz", description: "3 hasar. İsabet ederse rakibin en yeni kartı destesinin altına." }
    },
    flip: {
      en: { name: "Table Flip", description: "Deal 3 damage. If you have a trap set, sacrifice it to deal 5." },
      tr: { name: "Masa Devrildi", description: "3 hasar. Tuzak kuruluysa onu harcayıp 5 hasar ver." }
    }
  }
};
