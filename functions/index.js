// ==============================================
// 🚀 index.js — Backend principal (Firebase Functions)
// Projeto YouMart Cobrança
// ==============================================

import express from "express";
import fetch from "node-fetch";
import { onRequest } from "firebase-functions/v2/https";
import { logger } from "firebase-functions";
import admin from "firebase-admin";
import cors from "cors";

const app = express();
app.use(cors({ origin: true }));
app.use(express.json());

// ==============================================
// 🔧 Helpers de resposta padronizada
// ==============================================
function ok(res, data, code = 200) {
  return res.status(code).json({ ok: true, data });
}
function fail(res, e, code = 500, extra = {}) {
  const msg = (e && e.message) ? e.message : String(e);
  return res.status(code).json({ ok: false, error: msg, ...extra });
}

// ==============================================
// 🧩 Middleware Global de Logs Automáticos
// ==============================================
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    const logInfo = `${req.method} ${req.originalUrl} → ${res.statusCode} (${duration}ms)`;

    if (res.statusCode >= 500) {
      console.error("🔥 ERRO GRAVE:", logInfo);
      logger.error("🔥 ERRO GRAVE:", logInfo);
    } else if (res.statusCode >= 400) {
      console.warn("⚠️ AVISO:", logInfo);
      logger.warn("⚠️ AVISO:", logInfo);
    } else {
      console.log("✅ OK:", logInfo);
      logger.info("✅ OK:", logInfo);
    }
  });
  next();
});

// ==============================================
// 🔧 Configurações Supabase
// ==============================================
const SUPABASE_URL =
  process.env.SUPABASE_URL || "https://yefsjpnosuvmnwzmldwx.supabase.co";
const SUPABASE_KEY =
  process.env.SUPABASE_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InllZnNqcG5vc3V2bW53em1sZHd4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk3ODk2OTgsImV4cCI6MjA3NTM2NTY5OH0.ciCPNO_y7V2nY78QGxLm-YUCSmTPMHpQvTcfQ5OSKbY";

// ==============================================
// 🔥 Inicialização Firebase Admin
// ==============================================
if (!admin.apps.length) admin.initializeApp();

// ==============================================
// 🔐 Middleware — Verificação do token Firebase
// ==============================================
async function verifyFirebaseToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return fail(res, new Error("Token ausente"), 401);
    }
    const token = authHeader.split("Bearer ")[1];
    const decoded = await admin.auth().verifyIdToken(token);
    req.user = decoded;
    return next();
  } catch (err) {
    console.error("❌ Token inválido:", err.message);
    return fail(res, err, 401);
  }
}

// ==============================================
// 🩺 Healthcheck
// ==============================================
app.get("/api/health", async (_req, res) => {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
    });
    return ok(res, { supabase_ok: r.ok, supabase_status: r.status, now: Date.now() });
  } catch (e) {
    console.error("💥 Erro no healthcheck:", e.message);
    return fail(res, e, 500);
  }
});

// ==============================================
// 🧩 LOGIN
// ==============================================
app.post("/api/login", verifyFirebaseToken, async (req, res) => {
  const { uid, email } = req.user;
  const query = `${SUPABASE_URL}/rest/v1/colaboradores?select=*&firebase_uid=eq.${encodeURIComponent(uid)}`;
  logger.info("🔍 Consultando Supabase:", query);

  try {
    const response = await fetch(query, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
    });

    const status = response.status;
    const text = await response.text();
    logger.info("📡 Supabase status:", status);

    let data = [];
    try {
      data = JSON.parse(text);
    } catch (e) {
      console.error("❌ JSON inválido da resposta Supabase:", e.message);
    }

    if (status !== 200) {
      return fail(res, new Error(`Erro Supabase (${status})`), status, { raw: text });
    }

    const exists = Array.isArray(data) && data.length > 0;
    if (exists) {
      const colaborador = data[0];

      // Atualiza último login (não bloqueia a resposta se falhar)
      fetch(`${SUPABASE_URL}/rest/v1/colaboradores?id=eq.${colaborador.id}`, {
        method: "PATCH",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({ ultimo_login: new Date().toISOString() }),
      }).catch((e) => console.warn("⚠️ Falha ao atualizar ultimo_login:", e.message));

      return ok(res, { registrado_supabase: true, colaborador });
    } else {
      return ok(res, {
        registrado_supabase: false,
        needs_registration: true,
        firebase_uid: uid,
        email,
        info: "⚠️ Nenhum registro encontrado na tabela colaboradores",
      });
    }
  } catch (error) {
    console.error("🔥 Erro geral no /api/login:", error);
    return fail(res, error, 500);
  }
});

// ==============================================
// 🧾 REGISTER
// ==============================================
app.post("/api/register", verifyFirebaseToken, async (req, res) => {
  const { uid, email } = req.user;
  const { nome_completo, cpf, telefone, funcao, nivel, foto_url = null } = req.body || {};

  try {
    // validações mínimas
    if (!nome_completo || !nivel) {
      return fail(res, new Error("Campos obrigatórios faltando: nome_completo, nivel"), 400);
    }

    const payload = {
      nome_completo,
      cpf: cpf || null,
      telefone: telefone || null,
      funcao: funcao || null,
      nivel,
      email,
      firebase_uid: uid,
      foto_url,
      status: 1,
      data_registro: new Date().toISOString(),
    };

    const insert = await fetch(`${SUPABASE_URL}/rest/v1/colaboradores`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify(payload),
    });

    const bodyText = await insert.text();
    logger.info("🧾 Insert response:", insert.status, bodyText);

    if (!insert.ok) {
      // Supabase costuma devolver JSON; tentamos decodificar para detalhar
      let parsed;
      try { parsed = JSON.parse(bodyText); } catch {}
      const detail = parsed?.message || bodyText;
      return fail(res, new Error(detail), insert.status);
    }

    let colaboradorCriado = null;
    try { colaboradorCriado = JSON.parse(bodyText)?.[0] || payload; } catch { colaboradorCriado = payload; }

    return ok(res, { message: "Cadastro criado com sucesso!", colaborador: colaboradorCriado });
  } catch (error) {
    console.error("❌ Erro no /api/register:", error);
    return fail(res, error, 500);
  }
});

// ==============================================
// 💣 Captura Global de Erros e Rejeições
// ==============================================
process.on("unhandledRejection", (reason) => {
  console.error("🔥 Promessa rejeitada sem tratamento:", reason);
  logger.error("🔥 Promessa rejeitada sem tratamento:", reason);
});
process.on("uncaughtException", (err) => {
  console.error("💥 Erro inesperado no servidor:", err);
  logger.error("💥 Erro inesperado no servidor:", err);
});

// ==============================================
// ☁️ Exporta função Firebase (Cloud Functions 2nd Gen)
// ==============================================
export const api = onRequest(
  { region: "southamerica-east1", timeoutSeconds: 120, memory: "512MiB" },
  app
);

