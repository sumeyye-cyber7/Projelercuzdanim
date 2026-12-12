// app.js: Arayüzü yönetir ve Supabase ile konuşur.
import {
  KATEGORILER,
  paraBicimle,
  tutarCoz,
  islemGecerliMi,
  ayaGoreFiltrele,
  ozetHesapla,
  kategoriyeGoreGider,
  gunlereGoreGrupla,
  gunEtiketi,
  ayAdi,
  ayKaydir,
} from './src/hesap.js';

// Her kategorinin simgesi ve rengi
const KATEGORI_GORUNUM = {
  Market: { simge: '🛒', renk: '#f59e0b' },
  Yemek: { simge: '🍽️', renk: '#ef4444' },
  Ulaşım: { simge: '🚌', renk: '#3b82f6' },
  Kira: { simge: '🏠', renk: '#8b5cf6' },
  Faturalar: { simge: '🧾', renk: '#06b6d4' },
  Eğitim: { simge: '🎓', renk: '#6366f1' },
  Eğlence: { simge: '🎬', renk: '#ec4899' },
  Sağlık: { simge: '💊', renk: '#14b8a6' },
  Maaş: { simge: '💼', renk: '#10b981' },
  Burs: { simge: '🎓', renk: '#22c55e' },
  'Ek iş': { simge: '💻', renk: '#84cc16' },
  Hediye: { simge: '🎁', renk: '#f97316' },
  Diğer: { simge: '📦', renk: '#94a3b8' },
};

const $ = (id) => document.getElementById(id);
const hataKutusu = $('hata');
const form = $('islem-formu');
const tutarGirdisi = $('tutar');
const aciklamaGirdisi = $('aciklama');
const tarihGirdisi = $('tarih');
const turDugmeleri = document.querySelectorAll('.segment button');

let db = null;
let islemler = [];
let seciliTur = 'gider';
let seciliKategori = KATEGORILER.gider[0];
const bugun = bugununTarihi();
let donem = { yil: Number(bugun.slice(0, 4)), ay: Number(bugun.slice(5, 7)) };

// Bilgisayarın saatine göre bugünün tarihi: "YYYY-AA-GG"
function bugununTarihi() {
  const t = new Date();
  const iki = (n) => String(n).padStart(2, '0');
  return `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}`;
}

function hataGoster(mesaj) {
  hataKutusu.textContent = mesaj;
  hataKutusu.hidden = false;
}

function hatayiGizle() {
  hataKutusu.hidden = true;
}

// Yardımcı: etiket, sınıf ve yazı ile yeni bir HTML öğesi oluşturur
function ogeOlustur(etiket, sinif, yazi) {
  const oge = document.createElement(etiket);
  if (sinif) oge.className = sinif;
  if (yazi !== undefined) oge.textContent = yazi; // textContent: kullanıcı metni HTML olarak çalışmaz
  return oge;
}

// Eksi tutarları tipografik eksi işaretiyle yazar: -390 → "−₺390,00"
function isaretliPara(tutar) {
  return tutar < 0 ? `−${paraBicimle(-tutar)}` : `+${paraBicimle(tutar)}`;
}

function gorunum(kategori) {
  return KATEGORI_GORUNUM[kategori] || KATEGORI_GORUNUM['Diğer'];
}

// ---------- Ekranı çizme ----------

function ozetiCiz(ayIslemleri) {
  const ozet = ozetHesapla(ayIslemleri);
  const gelirSayisi = ayIslemleri.filter((i) => i.tur === 'gelir').length;
  const giderSayisi = ayIslemleri.filter((i) => i.tur === 'gider').length;

  $('ay-etiketi').textContent = ayAdi(donem.yil, donem.ay);
  $('bakiye').textContent = paraBicimle(ozet.bakiye);
  $('gelir').textContent = paraBicimle(ozet.gelir);
  $('gider').textContent = paraBicimle(ozet.gider);
  $('gelir-not').textContent = `${gelirSayisi} işlem`;
  $('gider-not').textContent = `${giderSayisi} işlem`;
  let not = `${ayAdi(donem.yil, donem.ay)} artıda`;
  if (ozet.bakiye < 0) not = `${ayAdi(donem.yil, donem.ay)} ekside`;
  if (ayIslemleri.length === 0) not = 'Bu ay henüz işlem yok';
  $('bakiye-not').textContent = not;
}

function listeyiCiz(ayIslemleri) {
  const liste = $('islem-listesi');
  liste.innerHTML = '';
  $('islem-sayisi').textContent = ayIslemleri.length;
  $('bos-durum').hidden = ayIslemleri.length > 0;

  for (const grup of gunlereGoreGrupla(ayIslemleri)) {
    const gunOzeti = ozetHesapla(grup.islemler);
    const baslik = ogeOlustur('div', 'gun-basligi');
    baslik.append(
      ogeOlustur('span', '', gunEtiketi(grup.tarih, bugun)),
      ogeOlustur('span', '', isaretliPara(gunOzeti.bakiye)),
    );
    liste.append(baslik);

    for (const islem of grup.islemler) {
      const { simge, renk } = gorunum(islem.kategori);
      const satir = ogeOlustur('div', 'islem');

      const simgeKutusu = ogeOlustur('span', 'simge', simge);
      simgeKutusu.style.background = `${renk}22`; // rengin %13 opak hâli

      const bilgi = ogeOlustur('div', 'islem-bilgi');
      bilgi.append(ogeOlustur('strong', '', islem.aciklama), ogeOlustur('span', '', islem.kategori));

      const isaret = islem.tur === 'gelir' ? '+' : '−';
      const tutar = ogeOlustur(
        'span',
        `islem-tutar ${islem.tur === 'gelir' ? 'tutar-gelir' : ''}`,
        `${isaret}${paraBicimle(Number(islem.tutar))}`,
      );

      const sil = ogeOlustur('button', 'sil', '×');
      sil.type = 'button';
      sil.title = 'Sil';
      sil.setAttribute('aria-label', `${islem.aciklama} işlemini sil`);
      sil.addEventListener('click', () => islemSil(islem));

      satir.append(simgeKutusu, bilgi, tutar, sil);
      liste.append(satir);
    }
  }
}

function dagilimiCiz(ayIslemleri) {
  const kutu = $('dagilim');
  kutu.innerHTML = '';
  const satirlar = kategoriyeGoreGider(ayIslemleri);

  if (satirlar.length === 0) {
    kutu.append(ogeOlustur('p', 'dagilim-bos', 'Bu ay gider yok.'));
    return;
  }

  for (const { kategori, toplam, yuzde } of satirlar) {
    const { simge, renk } = gorunum(kategori);
    const satir = ogeOlustur('div', 'dagilim-satir');

    const ust = ogeOlustur('div', 'dagilim-ust');
    ust.append(
      ogeOlustur('strong', '', `${simge}  ${kategori}`),
      ogeOlustur('span', '', `${paraBicimle(toplam)} · %${yuzde}`),
    );

    const cubuk = ogeOlustur('div', 'cubuk');
    const dolu = ogeOlustur('div', 'cubuk-dolu');
    dolu.style.width = `${Math.max(yuzde, 2)}%`;
    dolu.style.background = renk;
    cubuk.append(dolu);

    satir.append(ust, cubuk);
    kutu.append(satir);
  }
}

function kategorileriCiz() {
  const kutu = $('kategoriler');
  kutu.innerHTML = '';
  for (const kategori of KATEGORILER[seciliTur]) {
    const cip = ogeOlustur('button', `cip ${kategori === seciliKategori ? 'secili' : ''}`,
      `${gorunum(kategori).simge} ${kategori}`);
    cip.type = 'button';
    cip.addEventListener('click', () => {
      seciliKategori = kategori;
      kategorileriCiz();
    });
    kutu.append(cip);
  }
}

function ekraniGuncelle() {
  const ayIslemleri = ayaGoreFiltrele(islemler, donem.yil, donem.ay);
  ozetiCiz(ayIslemleri);
  listeyiCiz(ayIslemleri);
  dagilimiCiz(ayIslemleri);
}

// ---------- Supabase işlemleri ----------

async function islemleriYukle() {
  const { data, error } = await db
    .from('islemler')
    .select('*')
    .order('tarih', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) return hataGoster('İşlemler yüklenemedi: ' + error.message);
  islemler = data;
  ekraniGuncelle();
}

async function islemEkle(yeniIslem) {
  const { error } = await db.from('islemler').insert(yeniIslem);
  if (error) return hataGoster('İşlem eklenemedi: ' + error.message);
  // Eklenen işlemin ayına geç, kullanıcı eklediğini görsün
  donem = { yil: Number(yeniIslem.tarih.slice(0, 4)), ay: Number(yeniIslem.tarih.slice(5, 7)) };
  await islemleriYukle();
}

async function islemSil(islem) {
  const { error } = await db.from('islemler').delete().eq('id', islem.id);
  if (error) return hataGoster('İşlem silinemedi: ' + error.message);
  await islemleriYukle();
}

// ---------- Olaylar ----------

for (const dugme of turDugmeleri) {
  dugme.addEventListener('click', () => {
    seciliTur = dugme.dataset.tur;
    seciliKategori = KATEGORILER[seciliTur][0];
    turDugmeleri.forEach((d) => {
      d.classList.toggle('secili', d === dugme);
      d.setAttribute('aria-checked', String(d === dugme));
    });
    kategorileriCiz();
  });
}

$('onceki-ay').addEventListener('click', () => {
  donem = ayKaydir(donem, -1);
  ekraniGuncelle();
});

$('sonraki-ay').addEventListener('click', () => {
  donem = ayKaydir(donem, 1);
  ekraniGuncelle();
});

form.addEventListener('submit', async (olay) => {
  olay.preventDefault();
  const yeniIslem = {
    aciklama: aciklamaGirdisi.value.trim(),
    tutar: tutarCoz(tutarGirdisi.value),
    tur: seciliTur,
    kategori: seciliKategori,
    tarih: tarihGirdisi.value,
  };
  const kontrol = islemGecerliMi(yeniIslem);
  if (!kontrol.gecerli) return hataGoster(kontrol.hata);

  hatayiGizle();
  await islemEkle(yeniIslem);
  tutarGirdisi.value = '';
  aciklamaGirdisi.value = '';
  tutarGirdisi.focus();
});

// ---------- Başlangıç ----------

async function baslat() {
  tarihGirdisi.value = bugun;
  kategorileriCiz();
  ekraniGuncelle();

  if (!window.api) {
    return hataGoster('Bu uygulama Electron ile çalışır. Terminalde "npm start" yaz.');
  }
  if ((await window.api.platformGetir()) === 'darwin') document.body.classList.add('mac');

  const ayarlar = await window.api.ayarlariGetir();
  if (!ayarlar.supabaseUrl || !ayarlar.supabaseKey) {
    return hataGoster('.env dosyası bulunamadı ya da boş. .env.example dosyasını kopyalayıp doldur.');
  }
  db = window.supabase.createClient(ayarlar.supabaseUrl, ayarlar.supabaseKey);
  await islemleriYukle();
}

baslat();
