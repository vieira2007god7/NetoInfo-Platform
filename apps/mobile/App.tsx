import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

interface InventoryEntry {
  id: string;
  equipmentId: string;
  workOrderId: string | null;
  hostName: string;
  collectedAtUtc: string;
  inventoryJson: string;
}

interface EquipmentSummary {
  id: string;
  category: string;
  manufacturer: string | null;
  model: string | null;
  serialNumber: string | null;
  isActive: boolean;
}

interface WorkOrderItemSummary {
  id: string;
  descriptionSnapshot: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

interface WorkOrderStatusEntry {
  id: string;
  newStatus: string;
  changedAtUtc: string;
  reason: string | null;
}

interface WorkOrderSummary {
  id: string;
  number: string;
  clientNameSnapshot: string;
  equipmentDescriptionSnapshot: string | null;
  status: string;
  problemDescription: string;
  openedAtUtc: string;
  items?: WorkOrderItemSummary[];
  statusHistory?: WorkOrderStatusEntry[];
}

const cards = [
  ["01", "Meus atendimentos", "Consulte o andamento de servicos."],
  ["02", "Diagnostico", "Relatorios tecnicos vinculados ao equipamento."],
  ["03", "Orcamentos", "Acompanhe servicos e aprovacoes."],
  ["04", "Catalogo", "Produtos e equipamentos disponiveis."]
] as const;

export default function App() {
  const [apiUrl, setApiUrl] = useState("http://127.0.0.1:5080");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [equipmentId, setEquipmentId] = useState("");
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [sessionUser, setSessionUser] = useState<string | null>(null);
  const [inventories, setInventories] = useState<InventoryEntry[]>([]);
  const [orderInventories, setOrderInventories] = useState<InventoryEntry[]>([]);
  const [equipmentList, setEquipmentList] = useState<EquipmentSummary[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrderSummary[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<WorkOrderSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState("Pronto para conectar na API.");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const normalizedBase = () => apiUrl.trim().replace(/\/+$/, "");

  const buildAuthHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (csrfToken) {
      headers["X-CSRF-TOKEN"] = csrfToken;
    }
    return headers;
  };

  const fetchCsrf = async (base: string): Promise<string> => {
    const res = await fetch(`${base}/api/v1/security/csrf`, {
      method: "GET",
      credentials: "include"
    });
    if (!res.ok) {
      throw new Error(`Falha ao obter CSRF (${res.status}).`);
    }
    const data = (await res.json()) as { requestToken?: string };
    if (!data.requestToken) {
      throw new Error("Servidor nao retornou requestToken.");
    }
    setCsrfToken(data.requestToken);
    return data.requestToken;
  };

  const handleLoginAndSession = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");
      if (!email.trim() || !password) throw new Error("Informe e-mail e senha.");

      const token1 = await fetchCsrf(base);
      const loginRes = await fetch(`${base}/api/v1/security/login`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": token1
        },
        body: JSON.stringify({ email: email.trim(), password })
      });
      if (!loginRes.ok) {
        const txt = await loginRes.text();
        throw new Error(txt || `Falha no login (${loginRes.status}).`);
      }

      await fetchCsrf(base);
      const meRes = await fetch(`${base}/api/v1/security/me`, {
        method: "GET",
        credentials: "include"
      });
      if (meRes.ok) {
        const me = (await meRes.json()) as { authenticated?: boolean; email?: string | null };
        setSessionUser(me.authenticated ? (me.email ?? email.trim()) : email.trim());
      } else {
        setSessionUser(email.trim());
      }
      setStatusMsg("Sessao autenticada e token CSRF renovado.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao autenticar.");
    } finally {
      setBusy(false);
    }
  };

  const handleLoadInventories = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      const eq = equipmentId.trim();
      if (!base) throw new Error("Informe a URL base da API.");
      if (!eq) throw new Error("Informe o UUID do equipamento.");

      const res = await fetch(`${base}/api/v1/equipment/${encodeURIComponent(eq)}/inventories?limit=10`, {
        method: "GET",
        credentials: "include",
        headers: buildAuthHeaders()
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `Falha ao buscar inventarios (${res.status}).`);
      }
      const list = (await res.json()) as InventoryEntry[];
      setInventories(Array.isArray(list) ? list : []);
      setStatusMsg(`Inventarios carregados: ${Array.isArray(list) ? list.length : 0}.`);
    } catch (err) {
      setInventories([]);
      setErrorMsg(err instanceof Error ? err.message : "Erro ao consultar inventarios.");
    } finally {
      setBusy(false);
    }
  };

  const handleLoadEquipment = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");

      const res = await fetch(`${base}/api/v1/equipment`, {
        method: "GET",
        credentials: "include",
        headers: buildAuthHeaders()
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `Falha ao listar equipamentos (${res.status}).`);
      }
      const list = (await res.json()) as EquipmentSummary[];
      const items = Array.isArray(list) ? list : [];
      setEquipmentList(items);
      if (!equipmentId.trim() && items.length > 0) {
        setEquipmentId(items[0].id);
      }
      setStatusMsg(`Equipamentos carregados: ${items.length}.`);
    } catch (err) {
      setEquipmentList([]);
      setErrorMsg(err instanceof Error ? err.message : "Erro ao listar equipamentos.");
    } finally {
      setBusy(false);
    }
  };

  const handleLoadWorkOrders = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");

      const res = await fetch(`${base}/api/v1/work-orders`, {
        method: "GET",
        credentials: "include",
        headers: buildAuthHeaders()
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `Falha ao listar ordens de servico (${res.status}).`);
      }
      const list = (await res.json()) as WorkOrderSummary[];
      const orders = Array.isArray(list) ? list : [];
      setWorkOrders(orders);
      setStatusMsg(`Ordens de servico carregadas: ${orders.length}.`);
    } catch (err) {
      setWorkOrders([]);
      setErrorMsg(err instanceof Error ? err.message : "Erro ao listar ordens de servico.");
    } finally {
      setBusy(false);
    }
  };

  const handleOpenWorkOrderDetail = async (orderId: string) => {
    setBusy(true);
    setErrorMsg(null);
    setOrderInventories([]);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");

      const res = await fetch(`${base}/api/v1/work-orders/${encodeURIComponent(orderId)}`, {
        method: "GET",
        credentials: "include",
        headers: buildAuthHeaders()
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `Falha ao carregar detalhe da OS (${res.status}).`);
      }
      const detail = (await res.json()) as WorkOrderSummary;
      setSelectedOrder(detail);

      let linkedCount = 0;
      const invRes = await fetch(
        `${base}/api/v1/work-orders/${encodeURIComponent(orderId)}/inventories?limit=10`,
        {
          method: "GET",
          credentials: "include",
          headers: buildAuthHeaders()
        }
      );
      if (invRes.ok) {
        const invList = (await invRes.json()) as InventoryEntry[];
        const items = Array.isArray(invList) ? invList : [];
        setOrderInventories(items);
        linkedCount = items.length;
      }

      setStatusMsg(`OS ${detail.number} carregada (${linkedCount} inventario(s) vinculado(s)).`);
    } catch (err) {
      setOrderInventories([]);
      setErrorMsg(err instanceof Error ? err.message : "Erro ao carregar detalhe da OS.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={s.container}>
        <Text style={s.brand}>
          NETOINFO<Text style={s.dot}>.</Text>
        </Text>
        <Text style={s.kicker}>TECNOLOGIA E MANUTENCAO</Text>

        <View style={s.hero}>
          <Text style={s.label}>PLATAFORMA NETOINFO</Text>
          <Text style={s.title}>Tecnologia sob controle.</Text>
          <Text style={s.subtitle}>Atendimento, diagnostico e gestao em um so lugar.</Text>
        </View>

        <Text style={s.section}>ACESSO RAPIDO</Text>
        {cards.map(([n, t, d]) => (
          <View key={n} style={s.card}>
            <Text style={s.number}>{n}</Text>
            <View style={s.body}>
              <Text style={s.cardTitle}>{t}</Text>
              <Text style={s.description}>{d}</Text>
            </View>
          </View>
        ))}

        <Text style={[s.section, { marginTop: 24 }]}>API, OS, EQUIPAMENTOS & INVENTARIOS</Text>
        <View style={s.box}>
          <Text style={s.fieldLabel}>URL da API</Text>
          <TextInput
            style={s.input}
            value={apiUrl}
            onChangeText={setApiUrl}
            autoCapitalize="none"
            placeholder="http://127.0.0.1:5080"
            placeholderTextColor="#71869c"
          />

          <Text style={s.fieldLabel}>E-mail</Text>
          <TextInput
            style={s.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="admin@netoinfo.local"
            placeholderTextColor="#71869c"
          />

          <Text style={s.fieldLabel}>Senha</Text>
          <TextInput
            style={s.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="********"
            placeholderTextColor="#71869c"
          />

          <Pressable style={s.btn} onPress={() => void handleLoginAndSession()} disabled={busy}>
            <Text style={s.btnText}>{busy ? "Processando..." : "Entrar & Renovar CSRF"}</Text>
          </Pressable>

          <View style={s.rowBtns}>
            <Pressable style={[s.btn, s.btnAlt, s.flexBtn]} onPress={() => void handleLoadWorkOrders()} disabled={busy}>
              <Text style={s.btnTextLight}>Listar OS</Text>
            </Pressable>
            <Pressable style={[s.btn, s.btnAlt, s.flexBtn]} onPress={() => void handleLoadEquipment()} disabled={busy}>
              <Text style={s.btnTextLight}>Listar Equipamentos</Text>
            </Pressable>
          </View>

          <Text style={s.fieldLabel}>Equipment ID (UUID)</Text>
          <TextInput
            style={s.input}
            value={equipmentId}
            onChangeText={setEquipmentId}
            autoCapitalize="none"
            placeholder="00000000-0000-0000-0000-000000000000"
            placeholderTextColor="#71869c"
          />

          <Pressable style={[s.btn, s.btnAlt]} onPress={() => void handleLoadInventories()} disabled={busy}>
            <Text style={s.btnTextLight}>Buscar Inventarios</Text>
          </Pressable>

          {busy && <ActivityIndicator color="#4cc4cb" style={{ marginTop: 10 }} />}
          <Text style={s.meta}>
            Sessao: {sessionUser ?? "Nao autenticada"} · CSRF: {csrfToken ? "Ativo" : "Pendente"}
          </Text>
          <Text style={s.status}>{statusMsg}</Text>
          {errorMsg && <Text style={s.error}>{errorMsg}</Text>}

          {equipmentList.map((eq) => (
            <Pressable
              key={eq.id}
              style={s.invItem}
              onPress={() => {
                setEquipmentId(eq.id);
                setStatusMsg(`Equipamento selecionado: ${eq.id}`);
              }}
            >
              <Text style={s.invTitle}>
                {eq.category} · {[eq.manufacturer, eq.model].filter(Boolean).join(" ") || "Sem modelo"}
              </Text>
              <Text style={s.invJson}>
                ID: {eq.id} {eq.serialNumber ? `· S/N: ${eq.serialNumber}` : ""}
              </Text>
            </Pressable>
          ))}

          {workOrders.map((wo) => (
            <Pressable
              key={wo.id}
              style={s.invItem}
              onPress={() => void handleOpenWorkOrderDetail(wo.id)}
            >
              <Text style={s.invTitle}>
                OS {wo.number} · {wo.status} · {wo.clientNameSnapshot}
              </Text>
              <Text style={s.invJson} numberOfLines={3}>
                {wo.problemDescription}
              </Text>
            </Pressable>
          ))}

          {selectedOrder && (
            <View style={s.detailBox}>
              <Text style={s.invTitle}>
                Detalhe OS {selectedOrder.number} ({selectedOrder.status})
              </Text>
              <Text style={s.invJson}>Cliente: {selectedOrder.clientNameSnapshot}</Text>
              {selectedOrder.equipmentDescriptionSnapshot && (
                <Text style={s.invJson}>Equipamento: {selectedOrder.equipmentDescriptionSnapshot}</Text>
              )}
              <Text style={s.invJson}>Problema: {selectedOrder.problemDescription}</Text>
              <Text style={s.invJson}>
                Itens: {selectedOrder.items?.length ?? 0} · Historico: {selectedOrder.statusHistory?.length ?? 0} · Inventarios: {orderInventories.length}
              </Text>
              {orderInventories.map((inv) => (
                <View key={inv.id} style={s.invItem}>
                  <Text style={s.invTitle}>
                    {inv.hostName} · {inv.collectedAtUtc}
                  </Text>
                  <Text style={s.invJson} numberOfLines={5}>
                    {inv.inventoryJson}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {inventories.map((inv) => (
            <View key={inv.id} style={s.invItem}>
              <Text style={s.invTitle}>
                {inv.hostName} · {inv.collectedAtUtc}
              </Text>
              <Text style={s.invJson} numberOfLines={6}>
                {inv.inventoryJson}
              </Text>
            </View>
          ))}
        </View>

        <Text style={s.foot}>VERSAO 0.1.0 · FUNDACAO EM DESENVOLVIMENTO</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0b1220" },
  container: { padding: 24, paddingTop: 30 },
  brand: { color: "#f1f6fa", fontSize: 24, fontWeight: "900", letterSpacing: 3 },
  dot: { color: "#4cc4cb" },
  kicker: { color: "#71869c", fontSize: 9, letterSpacing: 2, marginTop: 4 },
  hero: { paddingVertical: 36 },
  label: { color: "#4cc4cb", fontSize: 10, letterSpacing: 2 },
  title: { color: "#f1f6fa", fontSize: 38, fontWeight: "800", lineHeight: 43, marginTop: 14 },
  subtitle: { color: "#a9b9ca", fontSize: 15, lineHeight: 24, marginTop: 12 },
  section: { color: "#4cc4cb", fontSize: 10, letterSpacing: 2, marginBottom: 14 },
  card: {
    borderWidth: 1,
    borderColor: "#29384d",
    backgroundColor: "#111d2e",
    padding: 18,
    marginBottom: 10,
    flexDirection: "row",
    gap: 16
  },
  number: { color: "#4cc4cb", fontSize: 12, fontWeight: "700" },
  body: { flex: 1 },
  cardTitle: { color: "#eef3f8", fontSize: 16, fontWeight: "700" },
  description: { color: "#9eafc2", fontSize: 12, lineHeight: 19, marginTop: 5 },
  box: {
    borderWidth: 1,
    borderColor: "#29384d",
    backgroundColor: "#111d2e",
    padding: 16,
    gap: 8
  },
  fieldLabel: { color: "#9eafc2", fontSize: 11, fontWeight: "600", marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: "#29384d",
    backgroundColor: "#0b1220",
    color: "#f1f6fa",
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13
  },
  rowBtns: { flexDirection: "row", gap: 8 },
  flexBtn: { flex: 1 },
  btn: {
    backgroundColor: "#4cc4cb",
    paddingVertical: 11,
    alignItems: "center",
    marginTop: 8
  },
  btnAlt: {
    backgroundColor: "#1e3a4c",
    borderWidth: 1,
    borderColor: "#4cc4cb"
  },
  btnText: { color: "#0b1220", fontWeight: "700", fontSize: 13 },
  btnTextLight: { color: "#eef3f8", fontWeight: "700", fontSize: 13 },
  meta: { color: "#a9b9ca", fontSize: 11, marginTop: 8 },
  status: { color: "#4cc4cb", fontSize: 12 },
  error: { color: "#ff7b7b", fontSize: 12 },
  invItem: {
    borderWidth: 1,
    borderColor: "#29384d",
    backgroundColor: "#0b1220",
    padding: 10,
    marginTop: 8
  },
  detailBox: {
    borderWidth: 1,
    borderColor: "#4cc4cb",
    backgroundColor: "#0b1220",
    padding: 12,
    marginTop: 8,
    gap: 4
  },
  invTitle: { color: "#eef3f8", fontSize: 12, fontWeight: "700" },
  invJson: { color: "#9eafc2", fontSize: 11, marginTop: 4 },
  foot: { color: "#71869c", fontSize: 9, letterSpacing: 1, marginTop: 34, marginBottom: 20 }
});
