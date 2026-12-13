# Wizard Duel

Ana menüyü açmak için `index.html` dosyasını tarayıcıda aç. Oyun İngilizce açılır. Ana menüdeki **Language** alanından **Türkçe**yi seçebilirsin. Oyuncu adını gir, bir büyücü seç veya **Random / Rastgele** seçeneğini kullan. Menüden ses seviyesini ayarlayabilir, hareketi azaltabilir ve tercihlerini bu cihazda saklayabilirsin. Oda maçlarında ad ve büyücü seçimi odaya girerken kaydedilir. İki oyuncu da aynı büyücüyü seçebilir.

Ana menüde **Edit Deck / Deste düzenle** ile 22 kartlık desteni oluşturabilirsin. Her karttan en fazla üç kopya seçebilir ve en az bir Saldırı bulundurursun. **Starter Deck / Başlangıç destesi** hazır listeyi geri getirir. Kaydettiğin deste sonraki tek oyunculu ve oda maçlarında kullanılır.

## Yerel oda testi

Node.js ve npm ile proje kökünde şu komutu çalıştır.

```powershell
npx wrangler dev --config online/wrangler.jsonc --ip 127.0.0.1 --port 8787
```

Oyunu iki tarayıcı sekmesinde aç. İngilizce arayüzde birinde **Play a Friend → Create Room**, diğerinde **Play a Friend → Join** ile altı karakterli kodu kullan. Türkçe arayüzde aynı düğmeler **Arkadaşla oyna**, **Oda oluştur** ve **Katıl** adlarıyla görünür. Maç sonunda iki oyuncu da rövanşı seçerse yeni düello başlar.

## GitHub Pages ve Cloudflare

Cloudflare hesabında Wrangler ile oturum açıp oda Worker’ını yayınla.

```powershell
npx wrangler login
npx wrangler deploy --config online/wrangler.jsonc
```

`online/config.js` dosyasındaki `productionRoomUrl` değişkenine yayınlanan Worker adresini `wss://` ile gir. Ardından projeyi GitHub Pages’te yayınla. Oda kodları ve hamleler Worker üzerinden geçer. Tarayıcı yalnızca kendi elini alır. Odalar son sunucu etkinliğinden 24 saat sonra silinir. Bağlantı kesilirse aynı açık sekmeden oda menüsünü kullanarak geri dönülebilir.

[Cloudflare WebSocket örneği](https://developers.cloudflare.com/durable-objects/examples/websocket-server/)


## Kart fikirleri

Bu sürümdeki şaka büyüleri [r/magicbuilding tartışmasından](https://www.reddit.com/r/magicbuilding/comments/1f9n8yo/what_is_the_dumbest_funniest_or_weirdest_spell_in/) uyarlandı. Eldiven ve tuba fikirleri Punzer_Tenk, peynirli çizmeler Ok-Fudge8848, salyangozlar Dr_Dave_1999 ve görünmez seyirci pinkeyes34 yorumlarından. Aynı yere ışınlanma fikri silinmiş bir yorumdan geliyor. Can, enerji ve tuzak kuralları Wizard Duel için uyarlandı.
