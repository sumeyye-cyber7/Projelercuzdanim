// Saf fonksiyonlar: yalnızca girdilerine bakar, ekrana ve Supabase'e dokunmaz.
// Bu yüzden hepsi Vitest ile kolayca test edilebilir.

export const KATEGORILER = {
  gider: ['Market', 'Yemek', 'Ulaşım', 'Kira', 'Faturalar', 'Eğitim', 'Eğlence', 'Sağlık', 'Diğer'],
  gelir: ['Maaş', 'Burs', 'Ek iş', 'Hediye', 'Diğer'],
};

/**
 * Kuruş hatalarını önlemek için sayıyı 2 basamağa yuvarlar.
 * (0.1 + 0.2 gibi işlemler JavaScript'te 0.30000000000000004 çıkar.)
 * @param {number} sayi
 * @returns {number}
 */
export function kurusaYuvarla(sayi) {
  return Math.round(sayi * 100) / 100;
}

/**
 * Tutarı Türk lirası biçiminde yazar: 1234.5 → "₺1.234,50"
 * @param {number} tutar
 * @returns {string}
 */
export function paraBicimle(tutar) {
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(tutar);
}

/**
 * Formdan gelen işlemi kontrol eder.
 * @param {{ aciklama: unknown, tutar: unknown, tur: unknown, kategori: unknown, tarih: unknown }} islem
 * @returns {{ gecerli: boolean, hata: string }}
 */
export function islemGecerliMi(islem) {
  const { aciklama, tutar, tur, kategori, tarih } = islem;
  if (typeof aciklama !== 'string' || aciklama.trim().length < 1 || aciklama.trim().length > 60) {
    return { gecerli: false, hata: 'Açıklama 1 ile 60 karakter arasında olmalı.' };
  }
  if (typeof tutar !== 'number' || !Number.isFinite(tutar) || tutar <= 0) {
    return { gecerli: false, hata: 'Tutar sıfırdan büyük bir sayı olmalı.' };
  }
  if (tutar > 1000000) {
    return { gecerli: false, hata: 'Tutar 1.000.000 TL\'yi geçemez.' };
  }
  if (tur !== 'gelir' && tur !== 'gider') {
    return { gecerli: false, hata: 'Tür gelir ya da gider olmalı.' };
  }
  if (!KATEGORILER[tur].includes(kategori)) {
    return { gecerli: false, hata: 'Geçerli bir kategori seç.' };
  }
  if (typeof tarih !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(tarih)) {
    return { gecerli: false, hata: 'Tarih YYYY-AA-GG biçiminde olmalı.' };
  }
  return { gecerli: true, hata: '' };
}

/**
 * Yalnızca seçilen aya ait işlemleri döndürür.
 * @param {{ tarih: string }[]} islemler
 * @param {number} yil  ör. 2026
 * @param {number} ay   1-12
 */
export function ayaGoreFiltrele(islemler, yil, ay) {
  const onEk = `${yil}-${String(ay).padStart(2, '0')}-`;
  return islemler.filter((islem) => islem.tarih.startsWith(onEk));
}

/**
 * Toplam geliri, gideri ve bakiyeyi hesaplar.
 * @param {{ tur: string, tutar: number }[]} islemler
 * @returns {{ gelir: number, gider: number, bakiye: number }}
 */
export function ozetHesapla(islemler) {
  let gelir = 0;
  let gider = 0;
  for (const islem of islemler) {
    if (islem.tur === 'gelir') gelir += Number(islem.tutar);
    else if (islem.tur === 'gider') gider += Number(islem.tutar);
  }
  gelir = kurusaYuvarla(gelir);
  gider = kurusaYuvarla(gider);
  return { gelir, gider, bakiye: kurusaYuvarla(gelir - gider) };
}

/**
 * Giderleri kategoriye göre toplar, büyükten küçüğe sıralar ve yüzdesini hesaplar.
 * @param {{ tur: string, kategori: string, tutar: number }[]} islemler
 * @returns {{ kategori: string, toplam: number, yuzde: number }[]}
 */
export function kategoriyeGoreGider(islemler) {
  const toplamlar = {};
  for (const islem of islemler) {
    if (islem.tur !== 'gider') continue;
    toplamlar[islem.kategori] = (toplamlar[islem.kategori] || 0) + Number(islem.tutar);
  }
  const genelToplam = Object.values(toplamlar).reduce((a, b) => a + b, 0);
  return Object.entries(toplamlar)
    .map(([kategori, toplam]) => ({
      kategori,
      toplam: kurusaYuvarla(toplam),
      yuzde: genelToplam === 0 ? 0 : Math.round((toplam / genelToplam) * 100),
    }))
    .sort((a, b) => b.toplam - a.toplam);
}

/**
 * İşlemleri güne göre gruplar, en yeni gün en üstte.
 * @param {{ tarih: string }[]} islemler
 * @returns {{ tarih: string, islemler: object[] }[]}
 */
export function gunlereGoreGrupla(islemler) {
  const gruplar = new Map();
  for (const islem of islemler) {
    if (!gruplar.has(islem.tarih)) gruplar.set(islem.tarih, []);
    gruplar.get(islem.tarih).push(islem);
  }
  return [...gruplar.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([tarih, gunIslemleri]) => ({ tarih, islemler: gunIslemleri }));
}

/**
 * Ay adını yazar: (2026, 12) → "Aralık 2026"
 * @param {number} yil
 * @param {number} ay 1-12
 */
export function ayAdi(yil, ay) {
  const adlar = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz',
    'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  return `${adlar[ay - 1]} ${yil}`;
}

/**
 * Bir ay ileri ya da geri gider: ({2026, 12}, +1) → {2027, 1}
 * @param {{ yil: number, ay: number }} donem
 * @param {number} adim  +1 ya da -1
 */
export function ayKaydir(donem, adim) {
  const toplamAy = donem.yil * 12 + (donem.ay - 1) + adim;
  return { yil: Math.floor(toplamAy / 12), ay: (toplamAy % 12) + 1 };
}

/**
 * Kullanıcının yazdığı tutarı sayıya çevirir. Virgül de nokta da kabul edilir.
 * "1.250,75" → 1250.75, "12,5" → 12.5, "abc" → NaN
 * @param {string} metin
 * @returns {number}
 */
export function tutarCoz(metin) {
  if (typeof metin !== 'string') return NaN;
  let temiz = metin.trim().replace(/\s|₺/g, '');
  if (temiz === '') return NaN;
  // Hem nokta hem virgül varsa: nokta binlik ayırıcı, virgül ondalık (Türkçe yazım)
  if (temiz.includes(',') && temiz.includes('.')) temiz = temiz.replace(/\./g, '');
  temiz = temiz.replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(temiz)) return NaN;
  return Number(temiz);
}

/**
 * Liste başlığı için gün etiketi: bugünse "Bugün", dünse "Dün", değilse "5 Aralık Cuma".
 * @param {string} tarih  "YYYY-AA-GG"
 * @param {string} bugun  "YYYY-AA-GG"
 */
export function gunEtiketi(tarih, bugun) {
  const [y, a, g] = tarih.split('-').map(Number);
  const [by, ba, bg] = bugun.split('-').map(Number);
  const fark = Math.round((Date.UTC(by, ba - 1, bg) - Date.UTC(y, a - 1, g)) / 86400000);
  if (fark === 0) return 'Bugün';
  if (fark === 1) return 'Dün';
  const aylar = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz',
    'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const gunler = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const haftaGunu = new Date(Date.UTC(y, a - 1, g)).getUTCDay();
  return `${g} ${aylar[a - 1]} ${gunler[haftaGunu]}`;
}
