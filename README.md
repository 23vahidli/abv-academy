# Kurs idarəetmə

Kurs üçün veb-proqram: **idarəçi, müəllim, valideyn və şagird** üçün ayrı girişlər. Telefona proqram kimi quraşdırılır.

## Nə var

| Kim | Nə görür və edir |
|---|---|
| **İdarəçi** | Hər şeyi. Panel (bu ayın gəliri, borclular, bu günün dərsləri, 6 aylıq gəlir qrafiki), insanlar (hesab yaratmaq, şifrə sıfırlamaq, arxiv), qruplar və həftəlik cədvəl, ödənişlər (qismən ödəniş, endirim, qəbzlər, WhatsApp xatırlatma, CSV), davamiyyət, imtahanlar və reytinq, ev tapşırıqları, elanlar, ayarlar və ehtiyat nüsxə |
| **Müəllim** | Yalnız öz qrupları: bu günün dərsləri, davamiyyət (gəldi / gecikdi / üzrlü / gəlmədi), imtahan nəticələri, ev tapşırığı, şagird haqqında qeyd, elan |
| **Valideyn** | Yalnız öz övladı: bu ayın ödənişi və 6 aylıq tarixçə, imtahan balları, qrupdakı yeri, davamiyyət, müəllim qeydləri, tapşırıqlar, elanlar |
| **Şagird** | Yalnız özü: nəticələri, qrupdakı yeri, davamiyyəti, tapşırıqları, elanlar |

Hər kəs öz şifrəsini profildən (yuxarı sağdakı ad) dəyişə bilər.

## Rejimlər

- **Sınaq rejimi** — `config.js` faylında `firebase: null` olanda. Nümunə məlumatlarla işləyir, hər şey yalnız həmin cihazda saxlanılır. Hesablar: `admin`, `muellim`, `valideyn`, `sagird` — şifrə `123456`.
- **Onlayn rejim** — Firebase qoşulanda. Hər kəs öz telefonundan daxil olur, məlumatlar ortaq bazada saxlanılır. Firebase-in pulsuz planı 100+ şagirdli kurs üçün kifayətdir.

## Onlayn rejimi qoşmaq (təxminən 10 dəqiqə, bir dəfəlik)

1. **console.firebase.google.com** açın, Google hesabınızla daxil olun → **Create a project** → ad yazın (məs. `kursum`) → Google Analytics-i söndürə bilərsiniz → **Create**.
2. Layihədə **Build → Authentication → Get started → Email/Password** → birinci düyməni aktiv edin → **Save**.
3. **Build → Firestore Database → Create database** → yer olaraq `eur3 (europe-west)` seçin → **production mode** → **Create**.
4. Firestore-da **Rules** bölməsinə keçin, oradakı mətni silib bu layihədəki **`firestore.rules`** faylının bütün mətnini yapışdırın → **Publish**.
5. Layihənin əsas səhifəsində **`</>`** (Web) ikonuna basın → tətbiqə ad yazın → **Register app**. Göstərilən `firebaseConfig = { ... }` hissəsini köçürün.
6. Bu kodu Claude-a göndərin (və ya GitHub-da `config.js` faylında `firebase: null` yerinə özünüz yapışdırın).
7. Saytı açın — **«İlk quraşdırma»** ekranı çıxacaq. Kursun adını yazın və idarəçi hesabınızı yaradın. Bundan sonra müəllim, şagird və valideyn hesablarını «İnsanlar» bölməsindən yaradırsınız.

> `firebaseConfig` gizli məlumat deyil — o, hər bir Firebase saytında açıq görünür. Təhlükəsizliyi `firestore.rules` qaydaları təmin edir: valideyn başqa uşağın balını, şagird başqasının ödənişini, müəllim ödənişləri görə bilməz.

## Şifrəni unudan olsa

İdarəçi: **İnsanlar → şəxs → Düzəlt → Şifrəni sıfırla**. Onlayn rejimdə əvvəlcə Firebase konsolunda **Authentication → Users** bölməsindən həmin şəxsin hesabını (`istifadeciadi@kurs.app`) silmək lazımdır — proqram sonra yeni hesab yaradır və bütün tarixçəni ona köçürür.

## Telefona quraşdırmaq

Saytı telefonda açın → brauzer menyusu → **«Ana ekrana əlavə et»**.

## Fayllar

- `index.html` — görünüş
- `app.js` — bütün məntiq
- `config.js` — Firebase ayarları
- `firestore.rules` — təhlükəsizlik qaydaları (Firebase konsoluna yapışdırılır)
- `manifest.webmanifest`, `sw.js`, `icon*` — telefona quraşdırma
