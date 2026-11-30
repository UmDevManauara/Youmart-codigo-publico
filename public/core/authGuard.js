// ==========================================
// 🔐 authGuard.js — verificação central
// ==========================================
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDaShqUiQ358PihUCtPXaoCQho-jvcZHmA",
  authDomain: "youmartwebapp.firebaseapp.com",
  projectId: "youmartwebapp",
  storageBucket: "youmartwebapp.firebasestorage.app",
  messagingSenderId: "325363758571",
  appId: "1:325363758571:web:f03fa9ef7cc92d41ad95ae",
};

// 🚀 Garante inicialização única
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

// ✅ Garante que retorna mesmo se usuário estiver nulo inicialmente
export async function validarSessaoFirebase() {
  return new Promise((resolve) => {
    onAuthStateChanged(auth, (user) => {
      if (!user) {
        console.warn("❌ Usuário não autenticado — redirecionando para login");
        window.location.href = "/login.html";
      } else {
        console.log("✅ Usuário autenticado:", user.email);
        resolve(user);
      }
    });
  });
}

export { auth, signOut };
