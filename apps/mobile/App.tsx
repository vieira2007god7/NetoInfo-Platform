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

interface MobileEquipmentItem {
  id: string;
  category: string;
  manufacturer?: string | null;
  model?: string | null;
  serialNumber?: string | null;
  assetTag?: string | null;
  isActive?: boolean;
}

interface InventoryEntry {
  id: string;
  equipmentId: string;
  workOrderId: string | null;
  hostName: string;
  collectedAtUtc: string;
  inventoryJson: string;
}

interface ClientSummary {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  isActive: boolean;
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

const MOBILE_ALLOWED_TRANSITIONS: Record<string, string[]> = {
  Open: ["AwaitingApproval", "InProgress", "Cancelled"],
  AwaitingApproval: ["InProgress", "Cancelled"],
  InProgress: ["AwaitingParts", "AwaitingPickup", "Completed", "Cancelled"],
  AwaitingParts: ["InProgress", "Cancelled"],
  AwaitingPickup: ["Completed", "Cancelled"],
  Completed: [],
  Cancelled: []
};

function summarizeMobileInventory(rawJson: string): string {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    const parts: string[] = [];
    if (typeof parsed.os === "string" && parsed.os.trim()) parts.push(`OS: ${parsed.os.trim()}`);
    if (typeof parsed.cpu === "string" && parsed.cpu.trim()) parts.push(`CPU: ${parsed.cpu.trim()}`);
    if (typeof parsed.ramGb === "number") parts.push(`RAM: ${parsed.ramGb} GB`);
    return parts.length > 0 ? parts.join(" | ") : "Inventario JSON";
  } catch {
    return "JSON bruto";
  }
}

const cards = [
  ["01", "Meus atendimentos", "Consulte o andamento de servicos."],
  ["02", "Diagnostico", "Relatorios tecnicos vinculados ao equipamento."],
  ["03", "Orcamentos", "Acompanhe servicos e aprovacoes."],
  ["04", "Catalogo", "Produtos e equipamentos disponiveis."]
] as const;

const DEFAULT_INVENTORY_JSON = JSON.stringify(
  {
    os: "Windows 11 Pro",
    cpu: "Intel Core i5",
    ramGb: 16,
    notes: "Coleta rapida em campo"
  },
  null,
  2
);

export default function App() {
  const [apiUrl, setApiUrl] = useState("http://127.0.0.1:5080");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [equipmentId, setEquipmentId] = useState("");
  const [equipmentOptions, setEquipmentOptions] = useState<MobileEquipmentItem[]>([]);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [sessionUser, setSessionUser] = useState<string | null>(null);
  const [inventories, setInventories] = useState<InventoryEntry[]>([]);
  const [clients, setClients] = useState<ClientSummary[]>([]);
  const [equipmentList, setEquipmentList] = useState<EquipmentSummary[]>([]);
  const [editingEquipmentId, setEditingEquipmentId] = useState<string | null>(null);
  const [eqCategory, setEqCategory] = useState("Notebook");
  const [eqManufacturer, setEqManufacturer] = useState("");
  const [eqModel, setEqModel] = useState("");
  const [eqSerialNumber, setEqSerialNumber] = useState("");
  const [eqIsActive, setEqIsActive] = useState(true);
  const [selectedClientId, setSelectedClientId] = useState("");
  const [selectedEquipmentId, setSelectedEquipmentId] = useState("");
  const [intakeContactName, setIntakeContactName] = useState("");
  const [problemDescription, setProblemDescription] = useState("");
  const [initialAssessment, setInitialAssessment] = useState("");
  const [workOrders, setWorkOrders] = useState<WorkOrderSummary[]>([]);

  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("ALL");
  const [selectedOrder, setSelectedOrder] = useState<WorkOrderSummary | null>(null);
  const [orderInventories, setOrderInventories] = useState<InventoryEntry[]>([]);
  const [orderInvSearch, setOrderInvSearch] = useState("");
  const [nextWoStatus, setNextWoStatus] = useState("");
  const [statusReason, setStatusReason] = useState("");
  const [woItemType, setWoItemType] = useState<"Service" | "Part">("Service");
  const [woItemDescription, setWoItemDescription] = useState("");
  const [woItemQuantity, setWoItemQuantity] = useState("1");
  const [woItemUnitPrice, setWoItemUnitPrice] = useState("0");
  const [woItemDiscount, setWoItemDiscount] = useState("0");
  const [invHostName, setInvHostName] = useState("");
  const [invWorkOrderId, setInvWorkOrderId] = useState("");
  const [invPayloadText, setInvPayloadText] = useState(DEFAULT_INVENTORY_JSON);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState("Pronto para conectar na API.");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const normalizedBase = () => apiUrl.trim().replace(/\/+$/, "");

  const resetEquipmentForm = () => {
    setEditingEquipmentId(null);
    setEqCategory("Notebook");
    setEqManufacturer("");
    setEqModel("");
    setEqSerialNumber("");
    setEqIsActive(true);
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
    setStatusMsg("Editando equipamento " + item.category + ".");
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
        ? base + "/api/v1/equipment/" + encodeURIComponent(editingEquipmentId as string)
        : base + "/api/v1/equipment";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": token
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const bodyText = await res.text();
        throw new Error("Falha ao salvar equipamento (" + res.status + "): " + bodyText);
      }

      const saved = (await res.json()) as EquipmentSummary;
      setEquipmentId(saved.id);
      resetEquipmentForm();
      setStatusMsg(isEdit ? "Equipamento atualizado com sucesso." : "Equipamento cadastrado com sucesso.");

      const listRes = await fetch(base + "/api/v1/equipment?includeInactive=true", {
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

  const loadOrdersList = async (base: string): Promise<WorkOrderSummary[]> => {
    const res = await fetch(`${base}/api/v1/work-orders`, {
      method: "GET",
      credentials: "include",
      headers: buildAuthHeaders()
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(txt || `Falha ao carregar ordens de servico (${res.status}).`);
    }
    const list = (await res.json()) as WorkOrderSummary[];
    const safeList = Array.isArray(list) ? list : [];
    setWorkOrders(safeList);
    return safeList;
  };

  const loadEquipmentInventoriesList = async (base: string, eqId: string): Promise<InventoryEntry[]> => {
    const res = await fetch(`${base}/api/v1/equipment/${encodeURIComponent(eqId)}/inventories?limit=10`, {
      method: "GET",
      credentials: "include",
      headers: buildAuthHeaders()
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(txt || `Falha ao buscar inventarios (${res.status}).`);
    }
    const list = (await res.json()) as InventoryEntry[];
    const safeList = Array.isArray(list) ? list : [];
    setInventories(safeList);
    return safeList;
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

  const handleLoadEquipmentList = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");
      const res = await fetch(`${base}/api/v1/equipment`, {
        method: "GET",
        credentials: "include"
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `Falha ao listar equipamentos (${res.status}).`);
      }
      const list = (await res.json()) as MobileEquipmentItem[];
      const items = Array.isArray(list) ? list : [];
      setEquipmentOptions(items);
      setStatusMsg(`Equipamentos carregados: ${items.length}.`);
    } catch (err) {
      setEquipmentOptions([]);
      setErrorMsg(err instanceof Error ? err.message : "Erro ao carregar equipamentos.");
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
      const headers: Record<string, string> = {};
      if (csrfToken) {
        headers["X-CSRF-TOKEN"] = csrfToken;
      }
      const res = await fetch(`${base}/api/v1/work-orders/${encodeURIComponent(woId)}/inventories?limit=10`, {
        method: "GET",
        credentials: "include",
        headers
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `Falha ao buscar inventarios da OS (${res.status}).`);
      }
      const list = (await res.json()) as InventoryEntry[];
      const items = Array.isArray(list) ? list : [];
      setOrderInventories(items);
      setStatusMsg(`Inventarios da OS carregados: ${items.length}.`);
    } catch (err) {
      setOrderInventories([]);
      setErrorMsg(err instanceof Error ? err.message : "Erro ao consultar inventarios da OS.");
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

      const list = await loadEquipmentInventoriesList(base, eq);
      setStatusMsg(`Inventarios carregados: ${list.length}.`);
    } catch (err) {
      setInventories([]);
      setErrorMsg(err instanceof Error ? err.message : "Erro ao consultar inventarios.");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitInventory = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      const eq = equipmentId.trim();
      if (!base) throw new Error("Informe a URL base da API.");
      if (!eq) throw new Error("Informe o UUID do equipamento para registrar inventario.");

      let parsedInventory: unknown;
      try {
        parsedInventory = JSON.parse(invPayloadText);
      } catch {
        throw new Error("Payload de inventario invalido: informe um JSON valido.");
      }

      const woTrimmed = invWorkOrderId.trim();
      const activeToken = csrfToken ?? (await fetchCsrf(base));
      const res = await fetch(`${base}/api/v1/inventories`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": activeToken
        },
        body: JSON.stringify({
          equipmentId: eq,
          workOrderId: woTrimmed.length > 0 ? woTrimmed : null,
          hostName: invHostName.trim() || null,
          collectedAtUtc: new Date().toISOString(),
          inventory: parsedInventory
        })
      });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `Falha ao registrar inventario (${res.status}).`);
      }

      const created = (await res.json()) as { id?: string; hostName?: string };
      await loadEquipmentInventoriesList(base, eq);
      if (selectedOrder && woTrimmed === selectedOrder.id) {
        const woInvRes = await fetch(
          `${base}/api/v1/work-orders/${encodeURIComponent(selectedOrder.id)}/inventories?limit=10`,
          { method: "GET", credentials: "include", headers: buildAuthHeaders() }
        );
        if (woInvRes.ok) {
          const woInv = (await woInvRes.json()) as InventoryEntry[];
          setOrderInventories(Array.isArray(woInv) ? woInv : []);
        }
      }
      setStatusMsg(`Inventario enviado (${created.hostName ?? "host"}) com sucesso.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao enviar inventario.");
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

      const [clientsRes, eqRes] = await Promise.all([
        fetch(`${base}/api/v1/clients`, {
          method: "GET",
          credentials: "include",
          headers: buildAuthHeaders()
        }),
        fetch(`${base}/api/v1/equipment`, {
          method: "GET",
          credentials: "include",
          headers: buildAuthHeaders()
        })
      ]);

      if (!clientsRes.ok) {
        const txt = await clientsRes.text();
        throw new Error(txt || `Falha ao carregar clientes (${clientsRes.status}).`);
      }
      if (!eqRes.ok) {
        const txt = await eqRes.text();
        throw new Error(txt || `Falha ao carregar equipamentos (${eqRes.status}).`);
      }

      const cList = (await clientsRes.json()) as ClientSummary[];
      const eList = (await eqRes.json()) as EquipmentSummary[];
      const activeC = (Array.isArray(cList) ? cList : []).filter((c) => c.isActive);
      const activeE = (Array.isArray(eList) ? eList : []).filter((e) => e.isActive);

      setClients(activeC);
      setEquipmentList(activeE);
      if (!selectedClientId && activeC.length > 0) {
        setSelectedClientId(activeC[0].id);
      }
      setStatusMsg(`Catalogo carregado: ${activeC.length} cliente(s) e ${activeE.length} equipamento(s).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao carregar clientes e equipamentos.");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateWorkOrder = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      const cid = selectedClientId.trim();
      const eid = selectedEquipmentId.trim();
      const prob = problemDescription.trim();
      if (!base) throw new Error("Informe a URL base da API.");
      if (!cid) throw new Error("Informe ou selecione o UUID do cliente.");
      if (!prob) throw new Error("Descreva o problema da ordem de servico.");

      const activeToken = csrfToken ?? (await fetchCsrf(base));
      const res = await fetch(`${base}/api/v1/work-orders`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": activeToken
        },
        body: JSON.stringify({
          clientId: cid,
          equipmentId: eid.length > 0 ? eid : null,
          intakeContactName: intakeContactName.trim() || null,
          problemDescription: prob,
          initialAssessment: initialAssessment.trim() || null
        })
      });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `Falha ao abrir ordem de servico (${res.status}).`);
      }

      const created = (await res.json()) as WorkOrderSummary;
      setProblemDescription("");
      setInitialAssessment("");
      setIntakeContactName("");
      await loadOrdersList(base);
      setSelectedOrder(created);
      setInvWorkOrderId(created.id);
      setOrderInventories([]);
      setStatusMsg(`Ordem de servico ${created.number} aberta com sucesso.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao abrir ordem de servico.");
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
      const safeList = await loadOrdersList(base);
      setStatusMsg(`Ordens de servico carregadas: ${safeList.length}.`);
    } catch (err) {
      setWorkOrders([]);
      setErrorMsg(err instanceof Error ? err.message : "Erro ao consultar ordens de servico.");
    } finally {
      setBusy(false);
    }
  };

  const handleSelectWorkOrder = async (orderId: string) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");

      const [detailRes, invRes] = await Promise.all([
        fetch(`${base}/api/v1/work-orders/${encodeURIComponent(orderId)}`, {
          method: "GET",
          credentials: "include",
          headers: buildAuthHeaders()
        }),
        fetch(`${base}/api/v1/work-orders/${encodeURIComponent(orderId)}/inventories?limit=10`, {
          method: "GET",
          credentials: "include",
          headers: buildAuthHeaders()
        })
      ]);

      if (!detailRes.ok) {
        const txt = await detailRes.text();
        throw new Error(txt || `Falha ao carregar detalhe da OS (${detailRes.status}).`);
      }
      const detail = (await detailRes.json()) as WorkOrderSummary;
      setSelectedOrder(detail);
      setInvWorkOrderId(detail.id);
      const allowedNext = MOBILE_ALLOWED_TRANSITIONS[detail.status] ?? [];
      setNextWoStatus(allowedNext[0] ?? "");
      setStatusReason("");

      if (invRes.ok) {
        const invList = (await invRes.json()) as InventoryEntry[];
        const safeInv = Array.isArray(invList) ? invList : [];
        setOrderInventories(safeInv);
        setStatusMsg(`OS ${detail.number} carregada (${safeInv.length} inventario(s)).`);
      } else {
        setOrderInventories([]);
        setStatusMsg(`OS ${detail.number} carregada.`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao abrir ordem de servico.");
    } finally {
      setBusy(false);
    }
  };

  const handleTransitionWorkOrderStatus = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const base = normalizedBase();
      if (!base) throw new Error("Informe a URL base da API.");
      if (!selectedOrder) throw new Error("Selecione uma ordem de servico primeiro.");
      if (!nextWoStatus.trim()) throw new Error("Selecione o proximo status da OS.");

      const activeToken = csrfToken ?? (await fetchCsrf(base));
      const res = await fetch(`${base}/api/v1/work-orders/${encodeURIComponent(selectedOrder.id)}/status`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": activeToken
        },
        body: JSON.stringify({
          newStatus: nextWoStatus.trim(),
          reason: statusReason.trim() || null
        })
      });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `Falha ao alterar status da OS (${res.status}).`);
      }

      await loadOrdersList(base);
      await handleSelectWorkOrder(selectedOrder.id);
      setStatusMsg(`Status da OS ${selectedOrder.number} atualizado para ${nextWoStatus.trim()}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao alterar status da OS.");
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
      if (!selectedOrder) throw new Error("Selecione uma ordem de servico primeiro.");

      const desc = woItemDescription.trim();
      if (!desc) throw new Error("Informe a descricao do item da OS.");

      const qty = Number(woItemQuantity.replace(",", "."));
      const unitPrice = Number(woItemUnitPrice.replace(",", "."));
      const discount = Number(woItemDiscount.replace(",", "."));
      if (!Number.isFinite(qty) || qty <= 0) throw new Error("Quantidade invalida.");
      if (!Number.isFinite(unitPrice) || unitPrice < 0) throw new Error("Valor unitario invalido.");
      if (!Number.isFinite(discount) || discount < 0) throw new Error("Desconto invalido.");

      const activeToken = csrfToken ?? (await fetchCsrf(base));
      const res = await fetch(`${base}/api/v1/work-orders/${encodeURIComponent(selectedOrder.id)}/items`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": activeToken
        },
        body: JSON.stringify({
          itemType: woItemType,
          description: desc,
          quantity: qty,
          unitPrice,
          discount
        })
      });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `Falha ao adicionar item na OS (${res.status}).`);
      }

      setWoItemDescription("");
      setWoItemQuantity("1");
      setWoItemUnitPrice("0");
      setWoItemDiscount("0");
      await loadOrdersList(base);
      await handleSelectWorkOrder(selectedOrder.id);
      setStatusMsg(`Item adicionado na OS ${selectedOrder.number}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao adicionar item na OS.");
    } finally {
      setBusy(false);
    }
  };

  const filteredWorkOrders = workOrders.filter((wo) => {
    const matchesStatus = orderStatusFilter === "ALL" || wo.status === orderStatusFilter;
    const q = orderSearch.trim().toLowerCase();
    if (!q) return matchesStatus;
    const hay = `${wo.number} ${wo.clientNameSnapshot} ${wo.equipmentDescriptionSnapshot ?? ""} ${wo.problemDescription}`.toLowerCase();
    return matchesStatus && hay.includes(q);
  });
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
            <Pressable
              style={s.toggleRow}
              onPress={() => setEqIsActive((prev) => !prev)}
            >
              <Text style={s.toggleText}>
                Status: {eqIsActive ? "Ativo (isActive = true)" : "Inativo (isActive = false)"}
              </Text>
            </Pressable>
            <View style={s.rowActions}>
              <Pressable style={s.primaryBtn} onPress={handleSaveEquipment} disabled={busy}>
                <Text style={s.primaryBtnText}>
                  {editingEquipmentId ? "Salvar alteracoes" : "Cadastrar equipamento"}
                </Text>
              </Pressable>
              {editingEquipmentId ? (
                <Pressable style={s.secondaryBtn} onPress={resetEquipmentForm} disabled={busy}>
                  <Text style={s.secondaryBtnText}>Cancelar edicao</Text>
                </Pressable>
              ) : null}
            </View>
            {equipmentList.length > 0 ? (
              <View style={s.listBox}>
                {equipmentList.map((eq) => (
                  <View key={eq.id} style={s.listItem}>
                    <Text style={s.listTitle}>
                      {eq.category} {eq.manufacturer ? "- " + eq.manufacturer : ""} {eq.model ? eq.model : ""}
                    </Text>
                    <Text style={s.listMeta}>
                      SN: {eq.serialNumber ?? "-"} | {eq.isActive ? "Ativo" : "Inativo"}
                    </Text>
                    <Pressable style={s.miniBtn} onPress={() => handleStartEditEquipment(eq)}>
                      <Text style={s.miniBtnText}>Editar</Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : null}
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

        <Text style={[s.section, { marginTop: 24 }]}>API, ORDENS DE SERVICO & INVENTARIOS</Text>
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

          <Pressable style={[s.btn, s.btnAlt]} onPress={() => void handleLoadCatalogs()} disabled={busy}>
            <Text style={s.btnText}>Carregar Clientes e Equipamentos</Text>
          </Pressable>

          {clients.length > 0 && (
            <View style={s.chipRow}>
              {clients.map((c) => (
                <Pressable
                  key={c.id}
                  style={[s.chip, selectedClientId === c.id && s.chipActive]}
                  onPress={() => setSelectedClientId(c.id)}
                  disabled={busy}
                >
                  <Text style={s.chipText}>{c.name}</Text>
                </Pressable>
              ))}
            </View>
          )}

          <Text style={s.fieldLabel}>Cliente ID (UUID)</Text>
          <TextInput
            style={s.input}
            value={selectedClientId}
            onChangeText={setSelectedClientId}
            autoCapitalize="none"
            placeholder="00000000-0000-0000-0000-000000000000"
            placeholderTextColor="#71869c"
          />

          {equipmentList.length > 0 && (
            <View style={s.chipRow}>
              {equipmentList.map((eq) => (
                <Pressable
                  key={eq.id}
                  style={[s.chip, selectedEquipmentId === eq.id && s.chipActive]}
                  onPress={() => {
                    setSelectedEquipmentId(eq.id);
                    setEquipmentId(eq.id);
                  }}
                  disabled={busy}
                >
                  <Text style={s.chipText}>
                    {[eq.category, eq.manufacturer, eq.model].filter(Boolean).join(" ") || eq.id.slice(0, 8)}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}

          <Text style={s.fieldLabel}>Equipamento da OS (UUID opcional)</Text>
          <TextInput
            style={s.input}
            value={selectedEquipmentId}
            onChangeText={setSelectedEquipmentId}
            autoCapitalize="none"
            placeholder="00000000-0000-0000-0000-000000000000"
            placeholderTextColor="#71869c"
          />

          <Text style={s.fieldLabel}>Contato na Recepção (opcional)</Text>
          <TextInput
            style={s.input}
            value={intakeContactName}
            onChangeText={setIntakeContactName}
            placeholder="Nome de quem entregou"
            placeholderTextColor="#71869c"
          />

          <Text style={s.fieldLabel}>Descricao do Problema</Text>
          <TextInput
            style={s.input}
            value={problemDescription}
            onChangeText={setProblemDescription}
            placeholder="Ex.: Nao liga apos queda de energia"
            placeholderTextColor="#71869c"
          />

          <Text style={s.fieldLabel}>Avaliacao Inicial (opcional)</Text>
          <TextInput
            style={s.input}
            value={initialAssessment}
            onChangeText={setInitialAssessment}
            placeholder="Ex.: Fonte sem tensao de standby"
            placeholderTextColor="#71869c"
          />

          <Pressable style={s.btn} onPress={() => void handleCreateWorkOrder()} disabled={busy}>
            <Text style={s.btnText}>Abrir Ordem de Servico</Text>
          </Pressable>

          <Text style={s.fieldLabel}>Equipment ID para Inventario (UUID)</Text>
          <TextInput
            style={s.input}
            value={equipmentId}
            onChangeText={setEquipmentId}
            autoCapitalize="none"
            placeholder="00000000-0000-0000-0000-000000000000"
            placeholderTextColor="#71869c"
          />

          <Text style={s.fieldLabel}>Host Name do Inventario (opcional)</Text>
          <TextInput
            style={s.input}
            value={invHostName}
            onChangeText={setInvHostName}
            placeholder="Ex.: NOTEBOOK-CAMPO-01"
            placeholderTextColor="#71869c"
          />

          <Text style={s.fieldLabel}>Work Order ID para Inventario (UUID opcional)</Text>
          <TextInput
            style={s.input}
            value={invWorkOrderId}
            onChangeText={setInvWorkOrderId}
            autoCapitalize="none"
            placeholder="00000000-0000-0000-0000-000000000000"
            placeholderTextColor="#71869c"
          />

          <Text style={s.fieldLabel}>Payload JSON do Inventario</Text>
          <TextInput
            style={[s.input, s.jsonInput]}
            value={invPayloadText}
            onChangeText={setInvPayloadText}
            autoCapitalize="none"
            multiline
            placeholderTextColor="#71869c"
          />

          <Pressable style={s.btn} onPress={() => void handleSubmitInventory()} disabled={busy}>
            <Text style={s.btnText}>Registrar Inventario de Hardware</Text>
          </Pressable>

                    <Pressable style={[s.btn, s.btnAlt]} onPress={() => void handleLoadEquipmentList()} disabled={busy}>
            <Text style={s.btnText}>Listar Equipamentos</Text>
          </Pressable>

          {equipmentOptions.map((eq) => (
            <Pressable
              key={eq.id}
              style={s.invItem}
              onPress={() => {
                setEquipmentId(eq.id);
                setStatusMsg(`Equipamento selecionado: ${eq.category} (${eq.model ?? eq.id}).`);
              }}
              disabled={busy}
            >
              <Text style={s.invTitle}>
                {eq.category} {[eq.manufacturer, eq.model].filter(Boolean).join(" ")}
              </Text>
              <Text style={s.invJson}>
                ID: {eq.id}{eq.serialNumber ? ` · SN: ${eq.serialNumber}` : ""}
              </Text>
            </Pressable>
          ))}

          <Pressable style={[s.btn, s.btnAlt]} onPress={() => void handleLoadInventories()} disabled={busy}>
            <Text style={s.btnText}>Buscar Inventarios</Text>
          </Pressable>

          <Pressable style={[s.btn, s.btnAlt]} onPress={() => void handleLoadWorkOrders()} disabled={busy}>
            <Text style={s.btnText}>Carregar Ordens de Servico</Text>
          </Pressable>

          {busy && <ActivityIndicator color="#4cc4cb" style={{ marginTop: 10 }} />}
          <Text style={s.meta}>
            Sessao: {sessionUser ?? "Nao autenticada"}  CSRF: {csrfToken ? "Ativo" : "Pendente"}
          </Text>
          <Text style={s.status}>{statusMsg}</Text>
          {errorMsg && <Text style={s.error}>{errorMsg}</Text>}

          {workOrders.length > 0 && (
            <View style={{ marginTop: 6, gap: 6 }}>
              <Text style={s.fieldLabel}>Filtrar Ordens de Servico</Text>
              <TextInput
                style={s.input}
                value={orderSearch}
                onChangeText={setOrderSearch}
                placeholder="Buscar por OS, cliente ou problema..."
                placeholderTextColor="#71869c"
              />
              <View style={s.chipRow}>
                {["ALL", "Open", "InProgress", "AwaitingApproval", "AwaitingParts", "AwaitingPickup", "Completed", "Cancelled"].map((st) => (
                  <Pressable
                    key={st}
                    style={[s.chip, orderStatusFilter === st && s.chipActive]}
                    onPress={() => setOrderStatusFilter(st)}
                    disabled={busy}
                  >
                    <Text style={s.chipText}>{st}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {(orderSearch.trim().length > 0 || orderStatusFilter !== "ALL") && (
            <Pressable
              style={[s.btn, s.btnAlt]}
              onPress={() => {
                setOrderSearch("");
                setOrderStatusFilter("ALL");
              }}
              disabled={busy}
            >
              <Text style={s.btnText}>Limpar Filtros de OS</Text>
            </Pressable>
          )}

          {filteredWorkOrders.map((wo) => (
            <Pressable
              key={wo.id}
              style={s.woItem}
              onPress={() => void handleSelectWorkOrder(wo.id)}
              disabled={busy}
            >
              <Text style={s.invTitle}>
                OS {wo.number} - {wo.status}
              </Text>
              <Text style={s.meta}>
                {wo.clientNameSnapshot}
                {wo.equipmentDescriptionSnapshot ? ` | ${wo.equipmentDescriptionSnapshot}` : ""}
              </Text>
              <Text style={s.invJson} numberOfLines={2}>
                {wo.problemDescription}
              </Text>
            </Pressable>
          ))}

          {selectedOrder && (
            <View style={s.detailBox}>
              <Text style={s.invTitle}>
                Detalhe OS {selectedOrder.number} ({selectedOrder.status})
              </Text>
              <Text style={s.meta}>Cliente: {selectedOrder.clientNameSnapshot}</Text>
              <Text style={s.invJson}>{selectedOrder.problemDescription}</Text>

              {Array.isArray(selectedOrder.items) && selectedOrder.items.length > 0 && (
                <Text style={s.meta}>
                  Itens: {selectedOrder.items.map((it) => `${it.descriptionSnapshot} (${it.quantity}x)`).join(", ")}
                </Text>
              )}

              {Array.isArray(selectedOrder.statusHistory) && selectedOrder.statusHistory.length > 0 && (
                <Text style={s.meta}>
                  Historico: {selectedOrder.statusHistory.map((h) => h.newStatus).join(" -> ")}
                </Text>
              )}

              {(MOBILE_ALLOWED_TRANSITIONS[selectedOrder.status] ?? []).length > 0 && (
                <View style={{ marginTop: 8, gap: 6 }}>
                  <Text style={s.fieldLabel}>Alterar Status da OS</Text>
                  <View style={s.chipRow}>
                    {(MOBILE_ALLOWED_TRANSITIONS[selectedOrder.status] ?? []).map((st) => (
                      <Pressable
                        key={st}
                        style={[s.chip, nextWoStatus === st && s.chipActive]}
                        onPress={() => setNextWoStatus(st)}
                        disabled={busy}
                      >
                        <Text style={s.chipText}>{st}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <TextInput
                    style={s.input}
                    value={statusReason}
                    onChangeText={setStatusReason}
                    placeholder="Motivo da transicao (opcional)"
                    placeholderTextColor="#71869c"
                  />
                  <Pressable
                    style={[s.btn, s.btnAlt]}
                    onPress={() => void handleTransitionWorkOrderStatus()}
                    disabled={busy}
                  >
                    <Text style={s.btnText}>Atualizar Status da OS</Text>
                  </Pressable>
                </View>
              )}

              <Text style={[s.fieldLabel, { marginTop: 8 }]}>
                Inventarios da OS ({orderInventories.length})
              </Text>
                            <Pressable
                style={[s.btn, s.btnAlt]}
                onPress={() => void handleLoadWorkOrderInventories(selectedOrder.id)}
                disabled={busy}
              >
                <Text style={s.btnText}>Carregar Inventarios da OS</Text>
              </Pressable>

              {orderInventories.length > 0 && (
                <TextInput
                  style={[s.input, { marginTop: 6 }]}
                  value={orderInvSearch}
                  onChangeText={setOrderInvSearch}
                  placeholder="Filtrar inventarios da OS por host ou hardware..."
                  placeholderTextColor="#71869c"
                />
              )}

              {orderInventories
                .filter((inv) => {
                  const q = orderInvSearch.trim().toLowerCase();
                  if (!q) return true;
                  return `${inv.hostName} ${inv.inventoryJson}`.toLowerCase().includes(q);
                })
                .map((inv) => (
                <View key={inv.id} style={s.invItem}>
                  <Text style={s.invTitle}>
                    {inv.hostName}  {inv.collectedAtUtc}
                  </Text>
                  <Text style={s.status}>
                    {summarizeMobileInventory(inv.inventoryJson)}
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
                {inv.hostName}  {inv.collectedAtUtc}
              </Text>
              <Text style={s.invJson} numberOfLines={6}>
                {inv.inventoryJson}
              </Text>
            </View>
          ))}
        </View>

        <Text style={s.foot}>VERSAO 0.1.0  FUNDACAO EM DESENVOLVIMENTO</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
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
    marginTop: 12,
    gap: 8
  },
  listItem: {
    borderWidth: 1,
    borderColor: "#29384d",
    backgroundColor: "#0b1220",
    padding: 10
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
  safe: { flex: 1, backgroundColor: "#060b11" },
  container: { padding: 24, gap: 14 },
  brand: { color: "#eef4f8", fontSize: 28, fontWeight: "800", letterSpacing: 1 },
  dot: { color: "#4cc4cb" },
  kicker: { color: "#68d8de", fontSize: 11, fontWeight: "700", letterSpacing: 2.2, marginTop: -8 },
  hero: {
    backgroundColor: "#0c1622",
    borderColor: "#1d3145",
    borderWidth: 1,
    borderRadius: 16,
    padding: 20,
    gap: 8
  },
  label: { color: "#68d8de", fontSize: 10, fontWeight: "700", letterSpacing: 1.8 },
  title: { color: "#eef4f8", fontSize: 24, fontWeight: "800" },
  subtitle: { color: "#9eb1c4", fontSize: 14, lineHeight: 20 },
  section: { color: "#68d8de", fontSize: 11, fontWeight: "700", letterSpacing: 2, marginTop: 8 },
  card: {
    flexDirection: "row",
    gap: 14,
    backgroundColor: "#0b141f",
    borderColor: "#172738",
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    alignItems: "center"
  },
  number: { color: "#4cc4cb", fontSize: 16, fontWeight: "800", width: 28 },
  body: { flex: 1, gap: 3 },
  cardTitle: { color: "#eef4f8", fontSize: 16, fontWeight: "700" },
  description: { color: "#9eb1c4", fontSize: 13, lineHeight: 18 },
  box: {
    backgroundColor: "#0b141f",
    borderColor: "#172738",
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    gap: 8
  },
  fieldLabel: { color: "#9eb1c4", fontSize: 12, fontWeight: "600", marginTop: 4 },
  input: {
    backgroundColor: "#060b11",
    borderColor: "#1d3145",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: "#eef4f8",
    fontSize: 13
  },
  jsonInput: {
    minHeight: 96,
    textAlignVertical: "top",
    fontFamily: "monospace",
    fontSize: 12
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 4
  },
  chip: {
    backgroundColor: "#09121c",
    borderColor: "#1d3145",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  chipActive: {
    borderColor: "#4cc4cb",
    backgroundColor: "#12323d"
  },
  chipText: { color: "#eef4f8", fontSize: 11, fontWeight: "600" },
  btn: {
    backgroundColor: "#177e89",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 8
  },
  btnAlt: { backgroundColor: "#134e5e" },
  btnText: { color: "#eef4f8", fontWeight: "700", fontSize: 14 },
  meta: { color: "#9eb1c4", fontSize: 12, marginTop: 6 },
  status: { color: "#68d8de", fontSize: 12 },
  error: { color: "#ff7b7b", fontSize: 12, fontWeight: "600" },
  woItem: {
    backgroundColor: "#09121c",
    borderColor: "#244059",
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginTop: 8,
    gap: 3
  },
  detailBox: {
    backgroundColor: "#081019",
    borderColor: "#2e5370",
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
    gap: 4
  },
  invItem: {
    backgroundColor: "#060b11",
    borderColor: "#172738",
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginTop: 6,
    gap: 4
  },
  invTitle: { color: "#eef4f8", fontSize: 12, fontWeight: "700" },
  invJson: { color: "#9eb1c4", fontSize: 11, fontFamily: "monospace" },
  foot: { color: "#5f748a", fontSize: 11, letterSpacing: 1.5, textAlign: "center", marginTop: 12 }
});
