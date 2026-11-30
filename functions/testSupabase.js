// ======================================================
// 🧪 testSupabase.js — Teste local do supabaseClient.js
// ======================================================

// ⚙️ Configura variáveis de ambiente antes do import
process.env.SUPABASE_URL = "https://yefsjpnosuvmnwzmldwx.supabase.co";
process.env.SUPABASE_SERVICE_ROLE =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InllZnNqcG5vc3V2bW53em1sZHd4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk3ODk2OTgsImV4cCI6MjA3NTM2NTY5OH0.ciCPNO_y7V2nY78QGxLm-YUCSmTPMHpQvTcfQ5OSKbY";

const {
  getColaboradorByUID,
  createColaborador,
  listClientes,
  getClienteById,
  listOcorrenciasResumo,
  upsertCobranca,
  getDashboardKPIs,
} = await import("./supabaseClient.js");

// Utilitário visual para logs
const section = (title) => {
  console.log("\n" + "═".repeat(60));
  console.log("🔹 " + title);
  console.log("═".repeat(60));
};

async function runTests() {
  try {
    // 1️⃣ Teste: Colaborador inexistente
    section("getColaboradorByUID (UID inexistente)");
    console.log(await getColaboradorByUID("uid_inexistente_teste"));

    // 2️⃣ Teste: Criação de colaborador mock
    section("createColaborador (mock)");
    const randomEmail = `teste_local_${Date.now()}@youmart.com.br`;
    const randomUID = `uid_teste_${Date.now()}`;

    const novoColab = await createColaborador({
      nome_completo: "Usuário Teste Local",
      email: randomEmail,
      nivel: 1,
      firebase_uid: randomUID,
      funcao: "Monitor",
    });
    console.log(novoColab);

    // 3️⃣ Teste: Clientes
    section("listClientes");
    const clientes = await listClientes({ page: 1, pageSize: 5 });
    console.table(clientes.rows);

    if (clientes.rows.length > 0) {
      section("getClienteById");
      console.log(await getClienteById(clientes.rows[0].id));
    }

    // 4️⃣ Teste: Ocorrências
    section("listOcorrenciasResumo");
    const ocorr = await listOcorrenciasResumo({ page: 1, pageSize: 3 });
    console.table(ocorr.rows);

    // 5️⃣ Teste: Cobranças
    section("upsertCobranca (mock)");
    const tiposPermitidos = ["COBRANCA", "ACORDO", "JUDICIAL"];
    const tipoAleatorio = tiposPermitidos[Math.floor(Math.random() * tiposPermitidos.length)];

    const cobranca = await upsertCobranca({
      id_cliente: clientes.rows[0]?.id || null,
      tipo: tipoAleatorio,
      valor_total: 123.45,
      valor_pago: 0,
      cobrador: "Teste Local",
    });

    console.log(cobranca);

    // 6️⃣ Teste: KPIs
    section("getDashboardKPIs");
    console.log(await getDashboardKPIs());

    console.log("\n✅ Todos os testes foram executados com sucesso!");
  } catch (err) {
    console.error("❌ Erro durante os testes:", err.message);
  }
}

runTests();
