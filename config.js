// Kurs proqramının ayarları.
// Firebase layihəsini yaratdıqdan sonra "firebase: null" yerinə
// Firebase konsolunun verdiyi firebaseConfig obyektini yapışdırın, məsələn:
//
// firebase: {
//   apiKey: "AIza...",
//   authDomain: "kursum-123.firebaseapp.com",
//   projectId: "kursum-123",
//   storageBucket: "kursum-123.appspot.com",
//   messagingSenderId: "1234567890",
//   appId: "1:1234567890:web:abc123"
// },
//
// firebase boş qaldıqda proqram SINAQ REJİMİNDƏ işləyir (məlumat yalnız həmin cihazda saxlanılır).
window.KURS_CONFIG = {
  firebase: {
    apiKey: "AIzaSyAERQ7ZsFA0-uWztYd8aQrdXG_WZ15wWZs",
    authDomain: "abv-academy.firebaseapp.com",
    projectId: "abv-academy",
    storageBucket: "abv-academy.firebasestorage.app",
    messagingSenderId: "186885715341",
    appId: "1:186885715341:web:e8932717224faffcac79c4"
  },
  // İstifadəçi adları arxa planda "ad@bu-domen" şəklində e-poçta çevrilir. Dəyişməyin.
  loginDomain: "kurs.app"
};
