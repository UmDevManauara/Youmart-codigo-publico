import { createClient } from "@supabase/supabase-js";

// ==========================================================
// 🔧 Configuração do cliente Supabase
// ==========================================================
const SUPABASE_URL = process.env.SUPABASE_URL || "https://yefsjpnosuvmnwzmldwx.supabase.co";
const SUPABASE_SERVICE_ROLE =
  process.env.SUPABASE_SERVICE_ROLE ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InllZnNqcG5vc3V2bW53em1sZHd4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk3ODk2OTgsImV4cCI6MjA3NTM2NTY5OH0.ciCPNO_y7V2nY78QGxLm-YUCSmTPMHpQvTcfQ5OSKbY";

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE) {
  throw new Error("Faltam SUPABASE_URL / SUPABASE_SERVICE_ROLE nas variáveis de ambiente.");
}

export const supa = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE, {
  auth: { persistSession: false },
  global: { headers: { "x-client-info": "youmart-cobranca-api" } },
});

// ==========================================================
// 🧑‍💼 Colaboradores
// ==========================================================
export async function getColaboradorByUID(firebase_uid) {
  const { data, error } = await supa
    .from("colaboradores")
    .select("id,nome_completo,email,nivel,status,foto_url")
    .eq("firebase_uid", firebase_uid)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createColaborador({
  nome_completo,
  email,
  nivel = 1,
  firebase_uid,
  funcao = "Monitor",
  telefone = null,
  cpf = null,
  foto_url = null,
}) {
  const { data, error } = await supa
    .from("colaboradores")
    .insert([
      { nome_completo, email, nivel, firebase_uid, funcao, telefone, cpf, foto_url },
    ])
    .select("id,nome_completo,email,nivel,foto_url")
    .single();
  if (error) throw error;
  return data;
}

// ==========================================================
// 👥 Clientes
// ==========================================================
export async function listClientes({ search = "", page = 1, pageSize = 20 } = {}) {
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let q = supa
    .from("clientes")
    .select("*", { count: "exact" })
    .order("id", { ascending: false });

  if (search)
    q = q.or(
      `nome_real.ilike.%${search}%,nome_provisorio.ilike.%${search}%,email.ilike.%${search}%`
    );

  const { data, count, error } = await q.range(from, to);
  if (error) throw error;
  return { rows: data || [], total: count || 0, page, pageSize };
}

export async function getClienteById(id) {
  const { data, error } = await supa.from("clientes").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

// ==========================================================
// 📋 Ocorrências
// ==========================================================
export async function listOcorrenciasResumo({
  status = [],
  condominio,
  monitor,
  dtIni,
  dtFim,
  page = 1,
  pageSize = 20,
} = {}) {
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let q = supa
    .from("ocorrencias")
    .select(
      "id,id_ocorrencia,id_cliente,data_ocorrencia,hora_inicial,tipo_item,produto_nome,preco_unitario,quantidade,preco_total,status_ocorrencia,monitor,condominio,observacoes,data_registro",
      { count: "exact" }
    )
    .order("data_ocorrencia", { ascending: false });

  if (status?.length) q = q.in("status_ocorrencia", status.map((s) => s.toUpperCase()));
  if (condominio) q = q.ilike("condominio", `%${condominio}%`);
  if (monitor) q = q.ilike("monitor", `%${monitor}%`);
  if (dtIni) q = q.gte("data_ocorrencia", dtIni);
  if (dtFim) q = q.lte("data_ocorrencia", dtFim);

  const { data, count, error } = await q.range(from, to);
  if (error) throw error;
  return { rows: data || [], total: count || 0, page, pageSize };
}

// ==========================================================
// 💰 Cobranças
// ==========================================================
export async function upsertCobranca(payload) {
  const { data, error } = await supa
    .from("cobrancas")
    .upsert(payload)
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function getCobrancaById(id) {
  const { data, error } = await supa.from("cobrancas").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

// ==========================================================
// 🔗 Cobrancas_Ocorrencias (vínculo)
// ==========================================================
export async function vincularOcorrenciaCobranca({
  id_cobranca,
  id_ocorrencia,
  cobrador = null,
  origem_vinculo = "INICIAL",
  observacao = null,
}) {
  const { data, error } = await supa
    .from("cobrancas_ocorrencias")
    .insert([
      { id_cobranca, id_ocorrencia, cobrador, origem_vinculo, observacao },
    ])
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

// ==========================================================
// 🕓 Histórico de Cobranças
// ==========================================================
export async function registrarHistoricoCobranca(evento) {
  const { data, error } = await supa
    .from("historico_cobrancas")
    .insert([evento])
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

// ==========================================================
// 📊 KPIs (Painel de Resumo)
// ==========================================================
export async function getDashboardKPIs() {
  const [
    { count: clientes },
    { count: ocorrencias },
    { count: cobrancas },
    { data: valores, error: err3 },
  ] = await Promise.all([
    supa.from("clientes").select("*", { count: "exact", head: true }),
    supa.from("ocorrencias").select("*", { count: "exact", head: true }),
    supa.from("cobrancas").select("*", { count: "exact", head: true }),
    supa.from("cobrancas").select("valor_total,valor_pago"),
  ]);

  let valorPendente = 0;
  if (!err3 && Array.isArray(valores)) {
    valorPendente = valores.reduce(
      (acc, r) => acc + (Number(r.valor_total) - Number(r.valor_pago || 0)),
      0
    );
  }

  return {
    clientes: clientes || 0,
    ocorrencias: ocorrencias || 0,
    cobrancas: cobrancas || 0,
    valorPendente,
  };
}
