import { describe, it, expect } from 'vitest';
import {
  kurusaYuvarla,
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
} from '../src/hesap.js';

const ornekIslemler = [
  { id: 1, aciklama: 'Burs', tutar: 3500, tur: 'gelir', kategori: 'Burs', tarih: '2026-12-01' },
  { id: 2, aciklama: 'Yurt', tutar: 2750, tur: 'gider', kategori: 'Kira', tarih: '2026-12-01' },
  { id: 3, aciklama: 'Market', tutar: 845.6, tur: 'gider', kategori: 'Market', tarih: '2026-12-02' },
  { id: 4, aciklama: 'Pizza', tutar: 154.4, tur: 'gider', kategori: 'Market', tarih: '2026-12-03' },
  { id: 5, aciklama: 'Eski ay', tutar: 100, tur: 'gider', kategori: 'Yemek', tarih: '2026-11-30' },
];

const gecerliIslem = {
  aciklama: 'Market alışverişi',
  tutar: 120.5,
  tur: 'gider',
  kategori: 'Market',
  tarih: '2026-12-08',
};

describe('kurusaYuvarla', () => {
  it('0.1 + 0.2 sonucunu 0.3 yapar', () => {
    expect(kurusaYuvarla(0.1 + 0.2)).toBe(0.3);
  });
});

describe('paraBicimle', () => {
  it('Türk lirası biçiminde yazar', () => {
    // Intl bazı ortamlarda ₺ işaretinden sonra görünmez boşluk koyar, onu temizliyoruz
    expect(paraBicimle(1234.5).replace(/\s/g, '')).toBe('₺1.234,50');
  });
});

describe('tutarCoz', () => {
  it('virgüllü ve noktalı ondalıkları okur', () => {
    expect(tutarCoz('12,5')).toBe(12.5);
    expect(tutarCoz('12.5')).toBe(12.5);
  });

  it('binlik ayırıcılı Türkçe yazımı okur', () => {
    expect(tutarCoz('1.250,75')).toBe(1250.75);
  });

  it('sayı olmayan ya da 2 basamaktan fazla kuruşlu metni reddeder', () => {
    expect(tutarCoz('abc')).toBeNaN();
    expect(tutarCoz('')).toBeNaN();
    expect(tutarCoz('10,999')).toBeNaN();
  });
});

describe('islemGecerliMi', () => {
  it('doğru bir işlemi kabul eder', () => {
    expect(islemGecerliMi(gecerliIslem).gecerli).toBe(true);
  });

  it('boş açıklamayı reddeder', () => {
    expect(islemGecerliMi({ ...gecerliIslem, aciklama: '   ' }).gecerli).toBe(false);
  });

  it('sıfır, eksi ve sayı olmayan tutarı reddeder', () => {
    expect(islemGecerliMi({ ...gecerliIslem, tutar: 0 }).gecerli).toBe(false);
    expect(islemGecerliMi({ ...gecerliIslem, tutar: -5 }).gecerli).toBe(false);
    expect(islemGecerliMi({ ...gecerliIslem, tutar: NaN }).gecerli).toBe(false);
  });

  it('türe uymayan kategoriyi reddeder', () => {
    expect(islemGecerliMi({ ...gecerliIslem, tur: 'gelir', kategori: 'Market' }).gecerli).toBe(false);
  });
});

describe('ayaGoreFiltrele', () => {
  it('yalnızca seçilen ayın işlemlerini döndürür', () => {
    const sonuc = ayaGoreFiltrele(ornekIslemler, 2026, 12);
    expect(sonuc.map((i) => i.id)).toEqual([1, 2, 3, 4]);
  });

  it('tek basamaklı ayı doğru bulur', () => {
    expect(ayaGoreFiltrele([{ tarih: '2026-03-15' }], 2026, 3)).toHaveLength(1);
  });
});

describe('ozetHesapla', () => {
  it('geliri, gideri ve bakiyeyi hesaplar', () => {
    const aralik = ayaGoreFiltrele(ornekIslemler, 2026, 12);
    expect(ozetHesapla(aralik)).toEqual({ gelir: 3500, gider: 3750, bakiye: -250 });
  });

  it('boş listede hepsi sıfır olur', () => {
    expect(ozetHesapla([])).toEqual({ gelir: 0, gider: 0, bakiye: 0 });
  });
});

describe('kategoriyeGoreGider', () => {
  it('giderleri kategoriye göre toplar ve büyükten küçüğe sıralar', () => {
    const aralik = ayaGoreFiltrele(ornekIslemler, 2026, 12);
    expect(kategoriyeGoreGider(aralik)).toEqual([
      { kategori: 'Kira', toplam: 2750, yuzde: 73 },
      { kategori: 'Market', toplam: 1000, yuzde: 27 },
    ]);
  });

  it('gelirleri hesaba katmaz', () => {
    expect(kategoriyeGoreGider([ornekIslemler[0]])).toEqual([]);
  });
});

describe('gunlereGoreGrupla', () => {
  it('işlemleri güne göre gruplar, en yeni gün en üstte', () => {
    const aralik = ayaGoreFiltrele(ornekIslemler, 2026, 12);
    const gruplar = gunlereGoreGrupla(aralik);
    expect(gruplar.map((g) => g.tarih)).toEqual(['2026-12-03', '2026-12-02', '2026-12-01']);
    expect(gruplar[2].islemler).toHaveLength(2);
  });
});

describe('gunEtiketi', () => {
  it('bugün ve dün için kısa etiket yazar', () => {
    expect(gunEtiketi('2026-12-08', '2026-12-08')).toBe('Bugün');
    expect(gunEtiketi('2026-12-07', '2026-12-08')).toBe('Dün');
  });

  it('diğer günlerde gün, ay ve hafta gününü yazar', () => {
    expect(gunEtiketi('2026-12-04', '2026-12-08')).toBe('4 Aralık Cuma');
  });
});

describe('ayAdi ve ayKaydir', () => {
  it('ay adını Türkçe yazar', () => {
    expect(ayAdi(2026, 12)).toBe('Aralık 2026');
  });

  it('aralıktan sonra yeni yılın ocağına geçer', () => {
    expect(ayKaydir({ yil: 2026, ay: 12 }, 1)).toEqual({ yil: 2027, ay: 1 });
    expect(ayKaydir({ yil: 2027, ay: 1 }, -1)).toEqual({ yil: 2026, ay: 12 });
  });
});
