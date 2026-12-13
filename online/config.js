const productionRoomUrl = "wss://wizard-duel-rooms.ard-game-online.workers.dev";
const localRoomUrl = "ws://127.0.0.1:8787";
window.WIZARD_ROOM_URL = ["", "localhost", "127.0.0.1"].includes(location.hostname)
  ? localRoomUrl : productionRoomUrl;
