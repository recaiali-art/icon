/**
 * Türkçe arama: Türkçe kelimeleri, Phosphor ikonlarının İngilizce ad ve etiketlerine çevirir.
 * Yeni kelime eklemek için listeye `'türkçe': ['english', ...]` satırı eklemen yeterli.
 */
const TR_EN: Record<string, string[]> = {
  // duygular ve insanlar
  kalp: ['heart'], sevgi: ['heart', 'love'], aşk: ['heart', 'love'], beğeni: ['heart', 'thumbs-up', 'like'], beğen: ['thumbs-up', 'like'],
  gülen: ['smiley'], gülümseme: ['smiley'], surat: ['smiley'], yüz: ['smiley', 'face'], mutlu: ['smiley'], üzgün: ['smiley-sad'],
  kişi: ['user', 'person'], insan: ['user', 'person'], kullanıcı: ['user'], profil: ['user', 'user-circle'], kişiler: ['users'], insanlar: ['users'],
  grup: ['users-three', 'group'], aile: ['users-three', 'family'], bebek: ['baby'], çocuk: ['baby', 'child'], öğrenci: ['student', 'graduation-cap'],
  öğretmen: ['chalkboard-teacher', 'teacher'], el: ['hand'], alkış: ['hands-clapping'], göz: ['eye'], kulak: ['ear'], beyin: ['brain'],
  // iletişim
  sohbet: ['chat'], mesaj: ['chat', 'message'], mesajlar: ['chat', 'message'], konuşma: ['chat', 'speech'], balon: ['chat', 'bubble'],
  posta: ['envelope', 'mail'], eposta: ['envelope', 'mail', 'at'], mektup: ['envelope'], zarf: ['envelope'], gönder: ['paper-plane', 'send'],
  telefon: ['phone'], arama: ['phone', 'magnifying-glass'], ara: ['magnifying-glass', 'search'], bildirim: ['bell', 'notification'], zil: ['bell'],
  duyuru: ['megaphone'], megafon: ['megaphone'], paylaş: ['share'], bağlantı: ['link'], link: ['link'], yorum: ['chat', 'comment'],
  // medya
  müzik: ['music'], nota: ['music-note'], şarkı: ['music'], kulaklık: ['headphones'], mikrofon: ['microphone'], hoparlör: ['speaker'], ses: ['speaker', 'sound'],
  kamera: ['camera'], fotoğraf: ['camera', 'image'], foto: ['camera', 'image'], resim: ['image', 'picture'], görsel: ['image'], galeri: ['images'],
  video: ['video'], film: ['film'], sinema: ['film', 'popcorn'], oynat: ['play'], durdur: ['pause', 'stop'], radyo: ['radio'], televizyon: ['television'],
  tv: ['television'], podcast: ['microphone', 'podcast'], kayıt: ['record'],
  // para ve alışveriş
  para: ['money', 'currency', 'coins'], cüzdan: ['wallet'], banka: ['bank'], kredi: ['credit-card'], kart: ['credit-card', 'card'],
  ödeme: ['credit-card', 'payment'], fatura: ['receipt'], fiş: ['receipt'], bozuk: ['coins'], madeni: ['coins'], altın: ['coins', 'gold'],
  dolar: ['currency-dollar'], euro: ['currency-eur'], lira: ['currency-try', 'money'], tasarruf: ['piggy-bank'], kumbara: ['piggy-bank'],
  grafik: ['chart'], istatistik: ['chart'], yatırım: ['chart-line-up', 'trend-up'], borsa: ['chart-line-up'], hesap: ['calculator'],
  hesapmakinesi: ['calculator'], alışveriş: ['shopping'], sepet: ['basket', 'shopping-cart'], çanta: ['bag', 'handbag'], mağaza: ['storefront', 'store'],
  dükkan: ['storefront'], hediye: ['gift'], etiket: ['tag'], indirim: ['tag', 'percent'], fiyat: ['tag'], paket: ['package'], kargo: ['package', 'truck'],
  // sağlık ve spor
  sağlık: ['heartbeat', 'health', 'first-aid'], nabız: ['heartbeat', 'pulse'], ilaç: ['pill'], hap: ['pill'], doktor: ['stethoscope'],
  hastane: ['hospital'], ilkyardım: ['first-aid'], şırınga: ['syringe'], aşı: ['syringe'], spor: ['barbell', 'sport'], halter: ['barbell'],
  koşu: ['person-simple-run', 'sneaker'], yürüyüş: ['person-simple-walk', 'footprints'], bisiklet: ['bicycle'], futbol: ['soccer-ball'],
  basketbol: ['basketball'], top: ['ball', 'soccer-ball'], yoga: ['person-simple-tai-chi'], uyku: ['moon', 'bed'], yatak: ['bed'], su: ['drop', 'water'],
  // yemek
  yemek: ['fork-knife', 'food'], restoran: ['fork-knife'], çatal: ['fork-knife'], kahve: ['coffee'], çay: ['coffee', 'tea'], fincan: ['coffee'],
  pizza: ['pizza'], hamburger: ['hamburger'], burger: ['hamburger'], dondurma: ['ice-cream'], pasta: ['cake'], kek: ['cake'], doğumgünü: ['cake'],
  meyve: ['apple', 'orange'], elma: ['apple'], armut: ['pear'], havuç: ['carrot'], sebze: ['carrot'], ekmek: ['bread'], şarap: ['wine'],
  bira: ['beer'], içecek: ['drink', 'cup'], bardak: ['cup'], tencere: ['cooking-pot'], mutfak: ['cooking-pot', 'chef-hat'], aşçı: ['chef-hat'],
  tarif: ['cooking-pot', 'book'], beslenme: ['bowl-food', 'fork-knife'], kase: ['bowl-food'], kurabiye: ['cookie'],
  // seyahat ve harita
  harita: ['map'], konum: ['map-pin'], yer: ['map-pin'], adres: ['map-pin'], pusula: ['compass'], dünya: ['globe'], küre: ['globe'], gezi: ['airplane', 'suitcase'],
  seyahat: ['airplane', 'suitcase'], tatil: ['suitcase', 'umbrella'], valiz: ['suitcase'], bavul: ['suitcase'], uçak: ['airplane'], araba: ['car'],
  otomobil: ['car'], otobüs: ['bus'], tren: ['train'], gemi: ['boat'], tekne: ['boat'], taksi: ['taxi'], kamyon: ['truck'], yol: ['road', 'path'],
  bina: ['buildings'], şehir: ['buildings', 'city'], ev: ['house', 'home'], otel: ['bed', 'building'], çadır: ['tent'], kamp: ['tent', 'campfire'],
  dağ: ['mountains'], deniz: ['waves'], plaj: ['umbrella-simple', 'beach'], bayrak: ['flag'], roket: ['rocket'],
  // hava ve doğa
  hava: ['cloud-sun', 'weather'], havadurumu: ['cloud-sun'], güneş: ['sun'], ay: ['moon'], yıldız: ['star'], bulut: ['cloud'], yağmur: ['cloud-rain', 'umbrella'],
  şemsiye: ['umbrella'], kar: ['snowflake'], kartanesi: ['snowflake'], şimşek: ['lightning'], yıldırım: ['lightning'], elektrik: ['lightning', 'plug'],
  rüzgar: ['wind'], sıcaklık: ['thermometer'], termometre: ['thermometer'], ateş: ['fire', 'flame'], alev: ['fire', 'flame'], damla: ['drop'],
  gökkuşağı: ['rainbow'], doğa: ['leaf', 'tree'], yaprak: ['leaf'], ağaç: ['tree'], orman: ['tree-evergreen', 'tree'], çiçek: ['flower'],
  bitki: ['plant', 'leaf'], filiz: ['plant'], kaktüs: ['cactus'], hayvan: ['paw-print', 'dog', 'cat'], kedi: ['cat'], köpek: ['dog'],
  pati: ['paw-print'], evcil: ['paw-print'], kuş: ['bird'], balık: ['fish'], kelebek: ['butterfly'], böcek: ['bug'], at: ['horse'], tavşan: ['rabbit'],
  // eğitim ve ofis
  kitap: ['book'], okuma: ['book-open', 'book'], kitaplık: ['books'], okul: ['graduation-cap', 'student'], mezuniyet: ['graduation-cap'],
  ders: ['book', 'chalkboard'], tahta: ['chalkboard'], kalem: ['pencil'], kurşunkalem: ['pencil'], yazı: ['pencil', 'text'], not: ['note', 'notepad'],
  notlar: ['note', 'notepad'], defter: ['notebook', 'notepad'], belge: ['file', 'document'], dosya: ['file', 'folder'], klasör: ['folder'],
  liste: ['list', 'checklist'], görev: ['check-square', 'list-checks'], yapılacak: ['list-checks', 'check-square'], onay: ['check', 'check-circle'],
  tik: ['check'], takvim: ['calendar'], tarih: ['calendar'], saat: ['clock'], zaman: ['clock', 'timer'], alarm: ['alarm'], kronometre: ['timer'],
  sayaç: ['timer'], çalışma: ['briefcase'], iş: ['briefcase'], ofis: ['briefcase', 'office'], çantası: ['briefcase'], yazıcı: ['printer'],
  ataç: ['paperclip'], ek: ['paperclip'], makas: ['scissors'], cetvel: ['ruler'], sınav: ['exam', 'clipboard-text'], test: ['exam', 'clipboard'],
  pano: ['clipboard'], soru: ['question'], bilgi: ['info'], fikir: ['lightbulb'], ampul: ['lightbulb'], hedef: ['target'], ödül: ['trophy', 'medal'],
  kupa: ['trophy'], madalya: ['medal'], taç: ['crown'], elmas: ['diamond'], dil: ['translate'], çeviri: ['translate'], alfabe: ['text-aa'],
  harf: ['text-aa', 'text-t'], matematik: ['math-operations', 'calculator'], bilim: ['flask', 'atom'], deney: ['flask'], atom: ['atom'],
  // tasarım ve teknoloji
  tasarım: ['paint-brush', 'palette'], fırça: ['paint-brush'], boya: ['paint-bucket', 'paint-brush'], renk: ['palette', 'eyedropper'], palet: ['palette'],
  çizim: ['pencil', 'pen-nib'], sihir: ['magic-wand', 'sparkle'], parıltı: ['sparkle'], yapayzeka: ['sparkle', 'robot', 'brain'], yz: ['sparkle', 'robot'],
  robot: ['robot'], kod: ['code'], yazılım: ['code'], terminal: ['terminal'], bilgisayar: ['desktop', 'laptop', 'computer'], dizüstü: ['laptop'],
  tablet: ['device-tablet'], cep: ['device-mobile'], mobil: ['device-mobile'], ekran: ['monitor'], klavye: ['keyboard'], fare: ['mouse'],
  işlemci: ['cpu'], veritabanı: ['database'], sunucu: ['hard-drives', 'database'], internet: ['globe', 'wifi'], wifi: ['wifi'], kablosuz: ['wifi'],
  bluetooth: ['bluetooth'], pil: ['battery'], batarya: ['battery'], şarj: ['battery-charging', 'plug'], indir: ['download'], yükle: ['upload'],
  bulutdepo: ['cloud-arrow-up'], kilit: ['lock'], güvenlik: ['shield', 'lock'], kalkan: ['shield'], anahtar: ['key'], şifre: ['password', 'key', 'lock'],
  parmakizi: ['fingerprint'], ayar: ['gear'], ayarlar: ['gear'], dişli: ['gear'], araç: ['wrench', 'toolbox'], anahtartakımı: ['wrench'], çekiç: ['hammer'],
  oyun: ['game-controller'], oyunkolu: ['game-controller'], yapboz: ['puzzle-piece'], bulmaca: ['puzzle-piece'], zar: ['dice'], satranç: ['chess'],
  // genel
  ana: ['house'], anasayfa: ['house'], sil: ['trash'], çöp: ['trash'], ekle: ['plus'], artı: ['plus'], eksi: ['minus'], çarpı: ['x'], kapat: ['x'],
  ok: ['arrow'], oklar: ['arrows'], yukarı: ['arrow-up'], aşağı: ['arrow-down'], sağ: ['arrow-right'], sol: ['arrow-left'], yenile: ['arrow-clockwise'],
  büyüteç: ['magnifying-glass'], bul: ['magnifying-glass'], filtre: ['funnel'], menü: ['list'], paylaşım: ['share'], kaydet: ['floppy-disk', 'bookmark'],
  yerimi: ['bookmark'], favori: ['star', 'heart'], uyarı: ['warning'], tehlike: ['warning'], hata: ['bug', 'warning'], yardım: ['question', 'lifebuoy'],
  lamba: ['lamp', 'lightbulb'], kapı: ['door'], pencere: ['window'], koltuk: ['armchair'], sandalye: ['chair'], alet: ['wrench'], müzikaleti: ['guitar'],
  gitar: ['guitar'], piyano: ['piano-keys'], davul: ['drum'], tiyatro: ['mask-happy'], maske: ['mask-happy'], parti: ['confetti', 'balloon'],
  kutlama: ['confetti'], balonlar: ['balloon'], mum: ['candle'], dua: ['hands-praying'], cami: ['mosque'], kandil: ['lamp'],
  sessiz: ['speaker-x'], kitle: ['users'],
};

/** ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u: "cicek" yazan da "çiçek"i bulsun. */
const ASCII: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };
export function fold(t: string): string {
  return t.replace(/[çğıöşü]/g, (c) => ASCII[c] ?? c);
}

const FOLDED = new Map<string, string[]>();
for (const [tr, en] of Object.entries(TR_EN)) {
  const k = fold(tr);
  FOLDED.set(k, [...new Set([...(FOLDED.get(k) ?? []), ...en])]);
}

/** Bir Türkçe kelimenin İngilizce karşılıkları; bilinmiyorsa boş liste. */
export function trToEn(word: string): string[] {
  const w = word.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
  // Object.hasOwn: "constructor" gibi yazılar nesnenin kendi özelliklerine denk gelmesin.
  return (Object.hasOwn(TR_EN, w) ? TR_EN[w] : undefined) ?? FOLDED.get(fold(w)) ?? [];
}
