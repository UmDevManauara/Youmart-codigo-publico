// server.js
import express from "express";
import open from "open";
import fetch from "node-fetch";

const app = express();
const PORT = 8080;

// === CONFIGURAÇÕES DO SUPABASE ===
const SUPABASE_URL = "https://yefsjpnosuvmnwzmldwx.supabase.co";
const SUPABASE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InllZnNqcG5vc3V2bW53em1sZHd4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk3ODk2OTgsImV4cCI6MjA3NTM2NTY5OH0.ciCPNO_y7V2nY78QGxLm-YUCSmTPMHpQvTcfQ5OSKbY";

// === SERVE A PASTA PUBLIC ===
app.use(express.static("public"));

// === ROTA DE TESTE DO BANCO ===
app.get("/api/health", async (req, res) => {
  const start = Date.now();
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1`, {
      method: "OPTIONS",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
    });
    const latency = Date.now() - start;
    if (response.ok) {
      res.json({
        online: true,
        latency: `${latency} ms`,
        message: "Conexão com o banco bem-sucedida 🚀",
      });
    } else {
      res.status(response.status).json({
        online: false,
        latency: `${latency} ms`,
        message: "Banco respondeu com erro.",
      });
    }
  } catch (err) {
    const latency = Date.now() - start;
    res.status(500).json({
      online: false,
      latency: `${latency} ms`,
      message: "Erro ao conectar ao Supabase.",
      error: err.message,
    });
  }
});

// === ROTA RAIZ → REDIRECIONA PARA LOGIN ===
app.get("/", (req, res) => {
  res.redirect("/login.html");
});

// === INICIA SERVIDOR E ABRE O NAVEGADOR ===
app.listen(PORT, async () => {
  console.log(`✅ Servidor rodando em http://localhost:${PORT}`);
  console.log(`➡️  Teste: http://localhost:${PORT}/api/health`);

  try {
    await open(`http://localhost:${PORT}`);
    console.log("🌐 Navegador aberto automaticamente!");
  } catch (err) {
    console.log("⚠️  Não foi possível abrir o navegador:", err.message);
  }
});
