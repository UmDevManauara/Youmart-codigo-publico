import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// =========================================
// 🔧 Configuração Firebase
// =========================================
const firebaseConfig = {
  apiKey: "AIzaSyDaShqUiQ358PihUCtPXaoCQho-jvcZHmA",
  authDomain: "youmartwebapp.firebaseapp.com",
  projectId: "youmartwebapp",
  storageBucket: "youmartwebapp.firebasestorage.app",
  messagingSenderId: "325363758571",
  appId: "1:325363758571:web:f03fa9ef7cc92d41ad95ae",
};

// =========================================
// 🚀 Inicializa Firebase
// =========================================
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// =========================================
// 🎯 Função de Login
// =========================================
const form = document.getElementById("login-form");
const messageBox = document.getElementById("message-box");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  messageBox.textContent = "Autenticando...";

  const email = form.email.value.trim();
  const password = form.password.value.trim();

  try {
    // 🔐 Login Firebase
    const { user } = await signInWithEmailAndPassword(auth, email, password);
    const token = await user.getIdToken();

    // 🔍 Verifica existência no Supabase
    const res = await fetch("/api/login", {
      method: "POST",
      mode: "cors",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await res.json();

    if (res.ok && data.ok && data.registrado_supabase) {
      console.log("✅ Login completo:", data.colaborador);
      window.location.href = "/dashboard.html";
    } else if (data.needs_registration) {
      console.log("🆕 Primeiro login detectado:", data.email);
      // Redireciona para o cadastro, passando UID e email
      window.location.href = `/cadastro.html?uid=${data.firebase_uid}&email=${encodeURIComponent(
        data.email
      )}`;
    } else {
      console.error("Erro no backend:", data);
      messageBox.textContent = "⚠️ Falha ao validar login.";
    }
  } catch (err) {
    console.error("⚠️ Falha no login:", err);
    messageBox.textContent = "⚠️ Falha no login: " + err.message;
  }
});
