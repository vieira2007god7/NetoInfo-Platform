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

interface ClientSummary {
  id: string;
  name: string;
  isActive?: boolean;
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

function formatInventoryPretty(rawJson: string): string {
  try {
    return JSON.stringify(JSON.parse(rawJson), null, 2);
  } catch {
    return rawJson;
  }
}

function summarizeMobileInventoryJson(rawJson: string): string {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    const parts: string[] = [];
    if (typeof parsed.hostName === "string" && parsed.hostName.trim()) parts.push(`Host: ${parsed.hostName.trim()}`);
    if (typeof parsed.os === "string" && parsed.os.trim()) parts.push(`OS: ${parsed.os.trim()}`);
    if (typeof parsed.operatingSystem === "string" && parsed.operatingSystem.trim()) parts.push(`SO: ${parsed.operatingSystem.trim()}`);
    if (typeof parsed.cpu === "string" && parsed.cpu.trim()) parts.push(`CPU: ${parsed.cpu.trim()}`);
    if (typeof parsed.processor === "string" && parsed.processor.trim()) parts.push(`CPU: ${parsed.processor.trim()}`);
    if (typeof parsed.ramGb === "number") parts.push(`RAM: ${parsed.ramGb} GB`);
    if (typeof parsed.storageGb === "number") parts.push(`Disco: ${parsed.storageGb} GB`);
    if (typeof parsed.diskGb === "number") parts.push(`Disco: ${parsed.diskGb} GB`);
    if (typeof parsed.ipAddress === "string" && parsed.ipAddress.trim()) parts.push(`IP: ${parsed.ipAddress.trim()}`);
    return parts.length > 0 ? parts.join(" · ") : "Inventario JSON";
  } catch {
    return "JSON bruto";
  }
}
export default function App() {
  const [apiUrl, setApiUrl] = useState("http://127.0.0.1:5080");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [equipmentId, setEquipmentId] = useState("");
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [sessionUser, setSessionUser] = useState<string | null>(null);

  const [inventories, setInventories] = useState<InventoryEntry[]>([]);
  const [orderInventories, setOrderInventories] = useState<InventoryEntry[]>([]);
  const [inspectedInventoryId, setInspectedInventoryId] = useState<string | null>(null);

  const [equipmentList, setEquipmentList] = useState<EquipmentSummary[]>([]);
  const [editingEquipmentId, setEditingEquipmentId] = useState<string | null>(null);
  const [eqCategory, setEqCategory] = useState("Notebook");
  const [eqManufacturer, setEqManufacturer] = useState("");
  const [eqModel, setEqModel] = useState("");
  const [eqSerialNumber, setEqSerialNumber] = useState("");
  const [eqIsActive, setEqIsActive] = useState(true);

  const [workOrders, setWorkOrders] = useState<WorkOrderSummary[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<WorkOrderSummary | null>(null);
  const [clientOptions, setClientOptions] = useState<ClientSummary[]>([]);
  const [woClientId, setWoClientId] = useState("");
  const [woProblemDescription, setWoProblemDescription] = useState("");
  const [woInitialAssessment, setWoInitialAssessment] = useState("");

  const [nextStatus, setNextStatus] = useState("InProgress");
  const [statusReason, setStatusReason] = useState("");
  const [itemDescription, setItemDescription] = useState("");
  const [itemQuantity, setItemQuantity] = useState("1");
  const [itemUnitPrice, setItemUnitPrice] = useState("0");
  const [inventoryHostName, setInventoryHostName] = useState("");
  const [inventoryJsonInput, setInventoryJsonInput] = useState("{}");

  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState("Pronto para conectar na API.");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const normalizedBase = () => apiUrl.trim().replace(/\/+$/, "");

  const buildAuthHeaders = (tokenOverride?: string | null): Record<string, string> => {
    const headers: Record<string, string> = {};
    const activeToken = tokenOverride ?? csrfToken;
    if (activeToken) {
      headers["X-CSRF-TOKEN"] = activeToken;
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

  const loadOrdersList = async (base: string): Promise<WorkOrderSummary[]> => {
    const res = await fetch(`${base}/api/v1/work-orders`, {
      method: "GET",
      credentials: "include"
    });
    if (!res.ok) {
      throw new Error(`Falha ao listar ordens de servico (${res.status}).`);
    }
    const data = (await res.json()) as WorkOrderSummary[];
    const safeList = Array.isArray(data) ? data : [];
    setWorkOrders(safeList);
    return safeList;
  };

  const handleLoginAndSession = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");
      if (!email.trim() || !password) throw new Error("Informe e-mail e senha.");

      const token = await fetchCsrf(base);
      const loginRes = await fetch(`${base}/api/v1/security/login`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...buildAuthHeaders(token)
        },
        body: JSON.stringify({
          email: email.trim(),
          password
        })
      });

      if (!loginRes.ok) {
        const bodyText = await loginRes.text();
        throw new Error(`Falha no login (${loginRes.status}): ${bodyText}`);
      }

      const freshToken = await fetchCsrf(base);
      const meRes = await fetch(`${base}/api/v1/security/me`, {
        method: "GET",
        credentials: "include",
        headers: buildAuthHeaders(freshToken)
      });

      if (meRes.ok) {
        const meData = (await meRes.json()) as { email?: string; name?: string };
        setSessionUser(meData.email ?? meData.name ?? email.trim());
      } else {
        setSessionUser(email.trim());
      }
      setStatusMsg("Sessao autenticada com sucesso.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao autenticar.");
    } finally {
      setBusy(false);
    }
  };

  const handleLoadClients = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");
      const res = await fetch(`${base}/api/v1/clients`, {
        method: "GET",
        credentials: "include"
      });
      if (!res.ok) {
        throw new Error(`Falha ao carregar clientes (${res.status}).`);
      }
      const data = (await res.json()) as ClientSummary[];
      const safe = Array.isArray(data) ? data : [];
      setClientOptions(safe);
      if (!woClientId && safe.length > 0) {
        setWoClientId(safe[0].id);
      }
      setStatusMsg(`Clientes carregados (${safe.length}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao carregar clientes.");
    } finally {
      setBusy(false);
    }
  };

  const handleLoadEquipmentList = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");
      const res = await fetch(`${base}/api/v1/equipment?includeInactive=true`, {
        method: "GET",
        credentials: "include"
      });
      if (!res.ok) {
        throw new Error(`Falha ao carregar equipamentos (${res.status}).`);
      }
      const data = (await res.json()) as EquipmentSummary[];
      const safe = Array.isArray(data) ? data : [];
      setEquipmentList(safe);
      if (!equipmentId.trim() && safe.length > 0) {
        setEquipmentId(safe[0].id);
      }
      setStatusMsg(`Equipamentos carregados (${safe.length}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao carregar equipamentos.");
    } finally {
      setBusy(false);
    }
  };

  const handleLoadCatalogs = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");
      const orders = await loadOrdersList(base);
      const eqRes = await fetch(`${base}/api/v1/equipment?includeInactive=true`, {
        method: "GET",
        credentials: "include"
      });
      if (eqRes.ok) {
        const eqData = (await eqRes.json()) as EquipmentSummary[];
        setEquipmentList(Array.isArray(eqData) ? eqData : []);
      }
      setStatusMsg(`Catalogo atualizado (${orders.length} OS).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao carregar catalogos.");
    } finally {
      setBusy(false);
    }
  };

  const handleSelectWorkOrder = async (woId: string) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");
      const res = await fetch(`${base}/api/v1/work-orders/${encodeURIComponent(woId)}`, {
        method: "GET",
        credentials: "include"
      });
      if (!res.ok) {
        throw new Error(`Falha ao carregar detalhe da OS (${res.status}).`);
      }
      const detail = (await res.json()) as WorkOrderSummary;
      setSelectedOrder(detail);
      setStatusMsg(`OS ${detail.number} carregada.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao carregar OS.");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateWorkOrder = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");
      const clientIdClean = woClientId.trim();
      const problemClean = woProblemDescription.trim();
      if (!clientIdClean) throw new Error("Informe ou selecione o ID do cliente.");
      if (!problemClean) throw new Error("Descreva o problema da Ordem de Servico.");

      const eqClean = equipmentId.trim();
      const token = csrfToken ?? (await fetchCsrf(base));
      const payload = {
        clientId: clientIdClean,
        equipmentId: eqClean ? eqClean : null,
        problemDescription: problemClean,
        initialAssessment: woInitialAssessment.trim() ? woInitialAssessment.trim() : null
      };

      const res = await fetch(`${base}/api/v1/work-orders`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...buildAuthHeaders(token)
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const bodyText = await res.text();
        throw new Error(`Falha ao criar Ordem de Servico (${res.status}): ${bodyText}`);
      }

      const created = (await res.json()) as WorkOrderSummary;
      setSelectedOrder(created);
      setWoProblemDescription("");
      setWoInitialAssessment("");
      await loadOrdersList(base);
      setStatusMsg(`Ordem de Servico ${created.number ?? created.id} aberta com sucesso.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao criar Ordem de Servico.");
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateWorkOrderStatus = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");
      if (!selectedOrder) throw new Error("Selecione uma Ordem de Servico primeiro.");
      const nextStatusClean = nextStatus.trim();
      const statusReasonClean = statusReason.trim();
      if (nextStatusClean === "Cancelled" && !statusReasonClean) {
        throw new Error("Informe o motivo para cancelar a Ordem de Servico.");
      }

      const token = csrfToken ?? (await fetchCsrf(base));
      const res = await fetch(`${base}/api/v1/work-orders/${encodeURIComponent(selectedOrder.id)}/status`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...buildAuthHeaders(token)
        },
        body: JSON.stringify({
          newStatus: nextStatusClean,
          reason: statusReasonClean ? statusReasonClean : null
        })
      });

      if (!res.ok) {
        const bodyText = await res.text();
        throw new Error(`Falha ao atualizar status (${res.status}): ${bodyText}`);
      }

      setStatusReason("");
      await handleSelectWorkOrder(selectedOrder.id);
      await loadOrdersList(base);
      setStatusMsg("Status da Ordem de Servico atualizado.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao atualizar status.");
    } finally {
      setBusy(false);
    }
  };

  const handleAddWorkOrderItem = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");
      if (!selectedOrder) throw new Error("Selecione uma Ordem de Servico primeiro.");
      const descClean = itemDescription.trim();
      if (!descClean) throw new Error("Informe a descricao do item.");

      const qty = Number(itemQuantity);
      const price = Number(itemUnitPrice);
      if (!Number.isFinite(qty) || qty <= 0) throw new Error("Quantidade invalida.");
      if (!Number.isFinite(price) || price < 0) throw new Error("Valor unitario invalido.");

      const token = csrfToken ?? (await fetchCsrf(base));
      const res = await fetch(`${base}/api/v1/work-orders/${encodeURIComponent(selectedOrder.id)}/items`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...buildAuthHeaders(token)
        },
        body: JSON.stringify({
          itemType: "Service",
          description: descClean,
          quantity: qty,
          unitPrice: price,
          discount: 0
        })
      });

      if (!res.ok) {
        const bodyText = await res.text();
        throw new Error(`Falha ao adicionar item (${res.status}): ${bodyText}`);
      }

      setItemDescription("");
      setItemQuantity("1");
      setItemUnitPrice("0");
      await handleSelectWorkOrder(selectedOrder.id);
      await loadOrdersList(base);
      setStatusMsg("Item adicionado a Ordem de Servico.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao adicionar item.");
    } finally {
      setBusy(false);
    }
  };

  const handleLoadInventories = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");
      const eq = equipmentId.trim();
      if (!eq) throw new Error("Informe o ID do equipamento.");

      const res = await fetch(`${base}/api/v1/equipment/${encodeURIComponent(eq)}/inventories?limit=10`, {
        method: "GET",
        credentials: "include"
      });
      if (!res.ok) {
        throw new Error(`Falha ao carregar inventarios (${res.status}).`);
      }
      const list = (await res.json()) as InventoryEntry[];
      const safe = Array.isArray(list) ? list : [];
      setInventories(safe);
      setStatusMsg(`Inventarios carregados (${safe.length}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao carregar inventarios.");
    } finally {
      setBusy(false);
    }
  };

  const handleLoadWorkOrderInventories = async (woId: string) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");
      const res = await fetch(`${base}/api/v1/work-orders/${encodeURIComponent(woId)}/inventories?limit=10`, {
        method: "GET",
        credentials: "include"
      });
      if (!res.ok) {
        throw new Error(`Falha ao carregar inventarios da OS (${res.status}).`);
      }
      const list = (await res.json()) as InventoryEntry[];
      const safe = Array.isArray(list) ? list : [];
      setOrderInventories(safe);
      setStatusMsg(`Inventarios da OS carregados (${safe.length}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao carregar inventarios da OS.");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitInventory = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");
      const eq = equipmentId.trim();
      if (!eq) throw new Error("Informe o ID do equipamento.");
      if (!inventoryHostName.trim()) throw new Error("Informe o nome do host.");
      const inventoryPayloadRaw = inventoryJsonInput.trim() || "{}";
      try {
        JSON.parse(inventoryPayloadRaw);
      } catch {
        throw new Error("JSON de inventario invalido.");
      }

      const token = csrfToken ?? (await fetchCsrf(base));
      const res = await fetch(`${base}/api/v1/inventories`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...buildAuthHeaders(token)
        },
        body: JSON.stringify({
          equipmentId: eq,
          workOrderId: selectedOrder ? selectedOrder.id : null,
          hostName: inventoryHostName.trim(),
          inventoryJson: inventoryPayloadRaw
        })
      });

      if (!res.ok) {
        const bodyText = await res.text();
        throw new Error(`Falha ao enviar inventario (${res.status}): ${bodyText}`);
      }

      setInventoryHostName("");
      await handleLoadInventories();
      setStatusMsg("Inventario enviado com sucesso.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao enviar inventario.");
    } finally {
      setBusy(false);
    }
  };
// [SAMPLE-INV-JSON] Preenche exemplo estruturado de inventario
  const handleFillSampleInventoryJson = () => {
    const sampleHost = inventoryHostName.trim() || "DESK-01";
    const samplePayload = JSON.stringify({
      hostName: sampleHost,
      collectedAtUtc: new Date().toISOString(),
      os: { name: "Windows 11 Pro", version: "24H2" },
      cpu: { model: "Intel Core i5", cores: 6 },
      memory: { totalGb: 16 },
      storage: [{ mount: "C:", freeGb: 120, totalGb: 476 }]
    });
    setInventoryJsonInput(samplePayload);
  };


  const resetEquipmentForm = () => {
    setEditingEquipmentId(null);
    setEqCategory("Notebook");
    setEqManufacturer("");
    setEqModel("");
    setEqSerialNumber("");
    setEqIsActive(true);
  };
  const handleDeactivateEquipment = async (item: EquipmentSummary) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");

      const token = csrfToken ?? (await fetchCsrf(base));
      const res = await fetch(`${base}/api/v1/equipment/${encodeURIComponent(item.id)}`, {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...buildAuthHeaders(token)
        },
        body: JSON.stringify({
          category: item.category,
          manufacturer: item.manufacturer ?? null,
          model: item.model ?? null,
          serialNumber: item.serialNumber ?? null,
          isActive: false
        })
      });

      if (!res.ok) {
        const bodyText = await res.text();
        throw new Error(`Falha ao inativar equipamento (${res.status}): ${bodyText}`);
      }

      if (editingEquipmentId === item.id) {
        resetEquipmentForm();
      }
      setStatusMsg(`Equipamento ${item.category} inativado.`);
      await handleLoadEquipmentList();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao inativar equipamento.");
    } finally {
      setBusy(false);
    }
  };

  const handleStartEditEquipment = (item: EquipmentSummary) => {
    setEditingEquipmentId(item.id);
    setEqCategory(item.category);
    setEqManufacturer(item.manufacturer ?? "");
    setEqModel(item.model ?? "");
    setEqSerialNumber(item.serialNumber ?? "");
    setEqIsActive(Boolean(item.isActive));
    setEquipmentId(item.id);
    setErrorMsg(null);
    setStatusMsg(`Editando equipamento ${item.category}.`);
  };

  const handleSaveEquipment = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");
      const categoryClean = eqCategory.trim();
      if (!categoryClean) throw new Error("Informe a categoria do equipamento.");

      const token = csrfToken ?? (await fetchCsrf(base));
      const payload = {
        category: categoryClean,
        manufacturer: eqManufacturer.trim() ? eqManufacturer.trim() : null,
        model: eqModel.trim() ? eqModel.trim() : null,
        serialNumber: eqSerialNumber.trim() ? eqSerialNumber.trim() : null,
        isActive: eqIsActive
      };

      const isEdit = Boolean(editingEquipmentId);
      const url = isEdit
        ? `${base}/api/v1/equipment/${encodeURIComponent(editingEquipmentId as string)}`
        : `${base}/api/v1/equipment`;
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...buildAuthHeaders(token)
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const bodyText = await res.text();
        throw new Error(`Falha ao salvar equipamento (${res.status}): ${bodyText}`);
      }

      const saved = (await res.json()) as EquipmentSummary;
      setEquipmentId(saved.id);
      resetEquipmentForm();
      setStatusMsg(isEdit ? "Equipamento atualizado com sucesso." : "Equipamento cadastrado com sucesso.");

      const listRes = await fetch(`${base}/api/v1/equipment?includeInactive=true`, {
        method: "GET",
        credentials: "include"
      });
      if (listRes.ok) {
        const listData = (await listRes.json()) as EquipmentSummary[];
        setEquipmentList(Array.isArray(listData) ? listData : []);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao salvar equipamento.");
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

        <View style={s.card}>
          <View style={s.body}>
            <Text style={s.cardTitle}>Conexao e Sessao</Text>
            <Text style={s.description}>
              {sessionUser ? `Autenticado como: ${sessionUser}` : "Sessao nao autenticada."}
            </Text>
            <TextInput
              style={s.input}
              value={apiUrl}
              onChangeText={setApiUrl}
              placeholder="URL da API (ex.: http://127.0.0.1:5080)"
              placeholderTextColor="#71869c"
            />
            <TextInput
              style={s.input}
              value={email}
              onChangeText={setEmail}
              placeholder="E-mail"
              placeholderTextColor="#71869c"
            />
            <TextInput
              style={s.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="Senha"
              placeholderTextColor="#71869c"
            />
            <View style={s.rowActions}>
              <Pressable style={s.primaryBtn} onPress={() => void handleLoginAndSession()} disabled={busy}>
                <Text style={s.primaryBtnText}>Entrar</Text>
              </Pressable>
              <Pressable style={s.secondaryBtn} onPress={() => void handleLoadCatalogs()} disabled={busy}>
                <Text style={s.secondaryBtnText}>Carregar OS e Catalogo</Text>
              </Pressable>
            </View>
            {busy ? <ActivityIndicator style={{ marginTop: 10 }} color="#4cc4cb" /> : null}
            <Text style={s.statusText}>{statusMsg}</Text>
            {errorMsg ? <Text style={s.errorText}>{errorMsg}</Text> : null}
          </View>
        </View>

        <View style={s.card}>
          <View style={s.body}>
            <Text style={s.cardTitle}>Nova Ordem de Servico</Text>
            <Text style={s.description}>
              Abra uma OS vinculada ao cliente e, opcionalmente, ao equipamento selecionado.
            </Text>
            <View style={s.rowActions}>
              <Pressable style={s.secondaryBtn} onPress={() => void handleLoadClients()} disabled={busy}>
                <Text style={s.secondaryBtnText}>Carregar clientes</Text>
              </Pressable>
            </View>
            {clientOptions.length > 0 ? (
              <View style={s.listBox}>
                {clientOptions.map((cl) => (
                  <Pressable
                    key={cl.id}
                    style={[s.toggleRow, woClientId === cl.id ? s.selectedRow : null]}
                    onPress={() => setWoClientId(cl.id)}
                  >
                    <Text style={s.toggleText}>
                      {woClientId === cl.id ? "[Selecionado] " : ""}
                      {cl.name} ({cl.id})
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <TextInput
              style={s.input}
              value={woClientId}
              onChangeText={setWoClientId}
              placeholder="UUID do cliente"
              placeholderTextColor="#71869c"
            />
            <TextInput
              style={s.input}
              value={equipmentId}
              onChangeText={setEquipmentId}
              placeholder="UUID do equipamento (opcional)"
              placeholderTextColor="#71869c"
            />
            <TextInput
              style={s.input}
              value={woProblemDescription}
              onChangeText={setWoProblemDescription}
              placeholder="Descricao do problema relatado"
              placeholderTextColor="#71869c"
            />
            <TextInput
              style={s.input}
              value={woInitialAssessment}
              onChangeText={setWoInitialAssessment}
              placeholder="Diagnostico inicial / observacao (opcional)"
              placeholderTextColor="#71869c"
            />
            <View style={s.rowActions}>
              <Pressable style={s.primaryBtn} onPress={() => void handleCreateWorkOrder()} disabled={busy}>
                <Text style={s.primaryBtnText}>Abrir Ordem de Servico</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <View style={s.card}>
          <View style={s.body}>
            <Text style={s.cardTitle}>Ordens de Servico ({workOrders.length})</Text>
            {workOrders.map((wo) => (
              <View key={wo.id} style={s.listItem}>
                <Text style={s.listTitle}>
                  {wo.number} · {wo.status}
                </Text>
                <Text style={s.listMeta}>
                  Cliente: {wo.clientNameSnapshot} · {wo.problemDescription}
                </Text>
                <Pressable style={s.miniBtn} onPress={() => void handleSelectWorkOrder(wo.id)}>
                  <Text style={s.miniBtnText}>Detalhar OS</Text>
                </Pressable>
              </View>
            ))}

            {selectedOrder ? (
              <View style={s.detailBox}>
                <Text style={s.listTitle}>
                  Detalhe: {selectedOrder.number} ({selectedOrder.status})
                </Text>
                <Text style={s.listMeta}>Problema: {selectedOrder.problemDescription}</Text>
                <TextInput
                  style={s.input}
                  value={nextStatus}
                  onChangeText={setNextStatus}
                  placeholder="Proximo status (ex.: InProgress, Completed)"
                  placeholderTextColor="#71869c"
                />
                <TextInput
                  style={s.input}
                  value={statusReason}
                  onChangeText={setStatusReason}
                  placeholder="Motivo da transicao (opcional)"
                  placeholderTextColor="#71869c"
                />
                <Pressable style={s.secondaryBtn} onPress={() => void handleUpdateWorkOrderStatus()} disabled={busy}>
                  <Text style={s.secondaryBtnText}>Atualizar status</Text>
                </Pressable>

                <TextInput
                  style={s.input}
                  value={itemDescription}
                  onChangeText={setItemDescription}
                  placeholder="Descricao do item/servico"
                  placeholderTextColor="#71869c"
                />
                <TextInput
                  style={s.input}
                  value={itemQuantity}
                  onChangeText={setItemQuantity}
                  placeholder="Quantidade"
                  placeholderTextColor="#71869c"
                />
                <TextInput
                  style={s.input}
                  value={itemUnitPrice}
                  onChangeText={setItemUnitPrice}
                  placeholder="Valor unitario"
                  placeholderTextColor="#71869c"
                />
                <Pressable style={s.secondaryBtn} onPress={() => void handleAddWorkOrderItem()} disabled={busy}>
                  <Text style={s.secondaryBtnText}>Adicionar item</Text>
                </Pressable>

                <Pressable
                  style={s.miniBtn}
                  onPress={() => void handleLoadWorkOrderInventories(selectedOrder.id)}
                  disabled={busy}
                >
                  <Text style={s.miniBtnText}>Inventarios da OS ({orderInventories.length})</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        </View>

        <View style={s.card}>
          <View style={s.body}>
            <Text style={s.cardTitle}>
              {editingEquipmentId ? "Editar equipamento" : "Novo equipamento"}
            </Text>
            <Text style={s.description}>
              Cadastre ou atualize equipamentos vinculados ao catalogo da API.
            </Text>
            <TextInput
              style={s.input}
              value={eqCategory}
              onChangeText={setEqCategory}
              placeholder="Categoria (ex.: Notebook, Desktop, Impressora)"
              placeholderTextColor="#71869c"
            />
            <TextInput
              style={s.input}
              value={eqManufacturer}
              onChangeText={setEqManufacturer}
              placeholder="Fabricante (opcional)"
              placeholderTextColor="#71869c"
            />
            <TextInput
              style={s.input}
              value={eqModel}
              onChangeText={setEqModel}
              placeholder="Modelo (opcional)"
              placeholderTextColor="#71869c"
            />
            <TextInput
              style={s.input}
              value={eqSerialNumber}
              onChangeText={setEqSerialNumber}
              placeholder="Numero de serie (opcional)"
              placeholderTextColor="#71869c"
            />
            <Pressable style={s.toggleRow} onPress={() => setEqIsActive((prev) => !prev)}>
              <Text style={s.toggleText}>
                Status: {eqIsActive ? "Ativo (isActive = true)" : "Inativo (isActive = false)"}
              </Text>
            </Pressable>
            <View style={s.rowActions}>
              <Pressable style={s.primaryBtn} onPress={() => void handleSaveEquipment()} disabled={busy}>
                <Text style={s.primaryBtnText}>
                  {editingEquipmentId ? "Salvar alteracoes" : "Cadastrar equipamento"}
                </Text>
              </Pressable>
              {editingEquipmentId ? (
                <Pressable style={s.secondaryBtn} onPress={resetEquipmentForm} disabled={busy}>
                  <Text style={s.secondaryBtnText}>Cancelar edicao</Text>
                </Pressable>
              ) : null}
              <Pressable style={s.secondaryBtn} onPress={() => void handleLoadEquipmentList()} disabled={busy}>
                <Text style={s.secondaryBtnText}>Listar equipamentos</Text>
              </Pressable>
            </View>
            {equipmentList.length > 0 ? (
              <View style={s.listBox}>
                {equipmentList.map((eq) => (
                  <View key={eq.id} style={s.listItem}>
                    <Text style={s.listTitle}>
                      {eq.category} {eq.manufacturer ? `- ${eq.manufacturer}` : ""} {eq.model ? eq.model : ""}
                    </Text>
                    <Text style={s.listMeta}>
                      SN: {eq.serialNumber ?? "-"} | {eq.isActive ? "Ativo" : "Inativo"}
                    </Text>
                    <View style={s.rowActions}>
                      <Pressable style={s.miniBtn} onPress={() => handleStartEditEquipment(eq)}>
                        <Text style={s.miniBtnText}>Editar</Text>
                      </Pressable>
                      <Pressable style={s.miniBtn} onPress={() => setEquipmentId(eq.id)}>
                        <Text style={s.miniBtnText}>Usar ID</Text>
                      </Pressable>
                      {eq.isActive ? (
                        <Pressable style={s.miniBtn} onPress={() => void handleDeactivateEquipment(eq)} disabled={busy}>
                          <Text style={s.miniBtnText}>Inativar</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        </View>

        <View style={s.card}>
          <View style={s.body}>
            <Text style={s.cardTitle}>Inventario de Hardware</Text>
            <TextInput
              style={s.input}
              value={equipmentId}
              onChangeText={setEquipmentId}
              placeholder="UUID do equipamento"
              placeholderTextColor="#71869c"
            />
            <TextInput
              style={s.input}
              value={inventoryHostName}
              onChangeText={setInventoryHostName}
              placeholder="Hostname (ex.: DESK-01)"
              placeholderTextColor="#71869c"
            />
            <TextInput
              style={s.input}
              value={inventoryJsonInput}
              onChangeText={setInventoryJsonInput}
              placeholder="JSON de inventario"
              placeholderTextColor="#71869c"
            />
            <View style={s.rowActions}>
              <Pressable style={s.primaryBtn} onPress={() => void handleSubmitInventory()} disabled={busy}>
                <Text style={s.primaryBtnText}>Enviar inventario</Text>
              </Pressable>              <Pressable style={s.secondaryBtn} onPress={handleFillSampleInventoryJson} disabled={busy}>
                <Text style={s.secondaryBtnText}>JSON exemplo</Text>
              </Pressable>
              <Pressable style={s.secondaryBtn} onPress={() => void handleLoadInventories()} disabled={busy}>
                <Text style={s.secondaryBtnText}>Listar inventarios ({inventories.length})</Text>
              </Pressable>
            </View>
            {orderInventories.map((inv) => {
              const isOpen = inspectedInventoryId === inv.id;
              return (
                <View key={`wo-${inv.id}`} style={s.listItem}>
                  <Text style={s.listTitle}>OS · {inv.hostName}</Text>
                  <Text style={s.listMeta}>
                    {summarizeMobileInventoryJson(inv.inventoryJson)} | {inv.collectedAtUtc}
                  </Text>
                  <View style={s.rowActions}>
                    <Pressable
                      style={s.miniBtn}
                      onPress={() => setInspectedInventoryId(isOpen ? null : inv.id)}
                    >
                      <Text style={s.miniBtnText}>{isOpen ? "Ocultar JSON" : "Inspecionar"}</Text>
                    </Pressable>
                  </View>
                  {isOpen ? <Text style={s.listMeta}>{formatInventoryPretty(inv.inventoryJson)}</Text> : null}
                </View>
              );
            })}
            {inventories.map((inv) => {
              const isOpen = inspectedInventoryId === inv.id;
              return (
                <View key={inv.id} style={s.listItem}>
                  <Text style={s.listTitle}>{inv.hostName}</Text>
                  <Text style={s.listMeta}>
                    {summarizeMobileInventoryJson(inv.inventoryJson)} | {inv.collectedAtUtc}
                  </Text>
                  <View style={s.rowActions}>
                    <Pressable
                      style={s.miniBtn}
                      onPress={() => setInspectedInventoryId(isOpen ? null : inv.id)}
                    >
                      <Text style={s.miniBtnText}>{isOpen ? "Ocultar JSON" : "Inspecionar"}</Text>
                    </Pressable>
                  </View>
                  {isOpen ? <Text style={s.listMeta}>{formatInventoryPretty(inv.inventoryJson)}</Text> : null}
                </View>
              );
            })}
          </View>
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

        <Text style={s.foot}>VERSAO 0.1.0 · FUNDACAO EM DESENVOLVIMENTO</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  selectedRow: {
    borderColor: "#4cc4cb",
    backgroundColor: "#14263b"
  },
  safe: { flex: 1, backgroundColor: "#0b1220" },
  container: { padding: 24, paddingTop: 30 },
  brand: { color: "#f1f6fa", fontSize: 24, fontWeight: "900", letterSpacing: 3 },
  dot: { color: "#4cc4cb" },
  kicker: { color: "#71869c", fontSize: 9, letterSpacing: 2, marginTop: 4 },
  hero: { paddingVertical: 32 },
  label: { color: "#4cc4cb", fontSize: 10, letterSpacing: 2 },
  title: { color: "#f1f6fa", fontSize: 36, fontWeight: "800", lineHeight: 42, marginTop: 14 },
  subtitle: { color: "#a9b9ca", fontSize: 15, lineHeight: 22, marginTop: 12 },
  section: { color: "#4cc4cb", fontSize: 10, letterSpacing: 2, marginTop: 16, marginBottom: 14 },
  card: {
    borderWidth: 1,
    borderColor: "#29384d",
    backgroundColor: "#111d2e",
    padding: 18,
    marginBottom: 12,
    flexDirection: "row",
    gap: 16
  },
  number: { color: "#4cc4cb", fontSize: 12, fontWeight: "700" },
  body: { flex: 1 },
  cardTitle: { color: "#eef3f8", fontSize: 16, fontWeight: "700" },
  description: { color: "#9eafc2", fontSize: 12, lineHeight: 19, marginTop: 5 },
  input: {
    borderWidth: 1,
    borderColor: "#29384d",
    backgroundColor: "#0b1220",
    color: "#f1f6fa",
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 8,
    fontSize: 13
  },
  toggleRow: {
    borderWidth: 1,
    borderColor: "#29384d",
    backgroundColor: "#0e1828",
    padding: 10,
    marginTop: 8
  },
  toggleText: {
    color: "#4cc4cb",
    fontSize: 12,
    fontWeight: "700"
  },
  rowActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10
  },
  primaryBtn: {
    backgroundColor: "#4cc4cb",
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  primaryBtnText: {
    color: "#0b1220",
    fontSize: 12,
    fontWeight: "800"
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: "#4cc4cb",
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  secondaryBtnText: {
    color: "#4cc4cb",
    fontSize: 12,
    fontWeight: "700"
  },
  listBox: {
    marginTop: 10,
    gap: 8
  },
  listItem: {
    borderWidth: 1,
    borderColor: "#29384d",
    backgroundColor: "#0b1220",
    padding: 10,
    marginTop: 8
  },
  listTitle: {
    color: "#eef3f8",
    fontSize: 13,
    fontWeight: "700"
  },
  listMeta: {
    color: "#9eafc2",
    fontSize: 11,
    marginTop: 3
  },
  miniBtn: {
    alignSelf: "flex-start",
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#4cc4cb",
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  miniBtnText: {
    color: "#4cc4cb",
    fontSize: 11,
    fontWeight: "700"
  },
  detailBox: {
    borderWidth: 1,
    borderColor: "#29384d",
    backgroundColor: "#0e1828",
    padding: 12,
    marginTop: 10
  },
  statusText: {
    color: "#a9b9ca",
    fontSize: 12,
    marginTop: 10
  },
  errorText: {
    color: "#ff7b7b",
    fontSize: 12,
    marginTop: 6
  },
  foot: { color: "#71869c", fontSize: 9, letterSpacing: 1, marginTop: 24, marginBottom: 20 }
});
