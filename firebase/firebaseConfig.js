// Importações base do Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-analytics.js";

// Configuração do seu projeto Firebase
const firebaseConfig = {
  apiKey: "AIzaSyDaShqUiQ358PihUCtPXaoCQho-jvcZHmA",
  authDomain: "youmartwebapp.firebaseapp.com",
  projectId: "youmartwebapp",
  storageBucket: "youmartwebapp.firebasestorage.app",
  messagingSenderId: "325363758571",
  appId: "1:325363758571:web:f03fa9ef7cc92d41ad95ae",
  measurementId: "G-NY1LPFCFBH"
};

// Inicializa o Firebase e exporta
export const app = initializeApp(firebaseConfig);
export const analytics = getAnalytics(app);
