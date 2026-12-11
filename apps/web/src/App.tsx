import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { netoinfoApi } from "./apiClient";
import type {
  ClientDto,
  EquipmentDto,
  EquipmentInventoryDto,
  SessionInfo,
  WorkOrderDto,
  WorkOrderItemType,
  WorkOrderStatus
} from "./types";

type ActiveTab = "overview" | "work-orders" | "clients" | "equipment";

const ALL_STATUSES: WorkOrderStatus[] = [
  "Open",
  "AwaitingApproval",
  "InProgress",
  "AwaitingParts",
  "AwaitingPickup",
  "Completed",
  "Cancelled"
];

const ALLOWED_TRANSITIONS: Record<WorkOrderStatus, WorkOrderStatus[]> = {
  Open: ["AwaitingApproval", "InProgress", "Cancelled"],
  AwaitingApproval: ["InProgress", "Cancelled"],
  InProgress: ["AwaitingParts", "AwaitingPickup", "Completed", "Cancelled"],
  AwaitingParts: ["InProgress", "Cancelled"],
  AwaitingPickup: ["Completed", "Cancelled"],
  Completed: [],
  Cancelled: []
};

const STATUS_LABELS: Record<WorkOrderStatus, string> = {
  Open: "Aberta",
  AwaitingApproval: "Aguard. Aprovacao",
  InProgress: "Em Andamento",
  AwaitingParts: "Aguard. Pecas",
  AwaitingPickup: "Aguard. Retirada",
  Completed: "Concluida",
  Cancelled: "Cancelada"
};

const modulesSummary = [
  ["01", "Diagnostico", "Inventario, analise de hardware e relatorios tecnicos.", "Fundacao"],
  ["02", "Manutencao", "Rotinas assistidas com confirmacao e historico.", "Em Integracao"],
  ["03", "Drivers", "Comparacao de versoes e backup seletivo aprovado.", "Em Integracao"],
  ["04", "Ordens de servico", "Clientes, equipamentos, orcamento e andamento.", "Ativo na API"]
] as const;

function cleanOrNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function formatMoney(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function summarizeInventoryJson(rawJson: string): string {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    const parts: string[] = [];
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

function formatInventoryJsonPretty(rawJson: string): string {
  try {
    return JSON.stringify(JSON.parse(rawJson), null, 2);
  } catch {
    return rawJson;
  }
}

function formatDate(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("pt-BR");
}


export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("work-orders");
  const [session, setSession] = useState<SessionInfo>({ authenticated: false, email: null });
  const [checkingSession, setCheckingSession] = useState(true);

  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  // Clientes
  const [clients, setClients] = useState<ClientDto[]>([]);
  const [includeInactiveClients, setIncludeInactiveClients] = useState(false);
  const [editingClientId, setEditingClientId] = useState<string | null>(null);
  const [clientIsActive, setClientIsActive] = useState(true);
  const [clientName, setClientName] = useState("");
  const [clientDocType, setClientDocType] = useState("");
  const [clientDocNumber, setClientDocNumber] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientNotes, setClientNotes] = useState("");

  // Equipamentos
  const [equipmentList, setEquipmentList] = useState<EquipmentDto[]>([]);
  const [includeInactiveEquipment, setIncludeInactiveEquipment] = useState(false);
  const [equipmentSearch, setEquipmentSearch] = useState("");
  const [editingEquipmentId, setEditingEquipmentId] = useState<string | null>(null);
  const [eqIsActive, setEqIsActive] = useState(true);
  const [eqCategory, setEqCategory] = useState("");
  const [eqManufacturer, setEqManufacturer] = useState("");
  const [eqModel, setEqModel] = useState("");
  const [eqSerial, setEqSerial] = useState("");
  const [eqAssetTag, setEqAssetTag] = useState("");
  const [eqDescription, setEqDescription] = useState("");
  const [eqNotes, setEqNotes] = useState("");
  const [selectedInventoryEqId, setSelectedInventoryEqId] = useState<string | null>(null);
  const [equipmentInventories, setEquipmentInventories] = useState<EquipmentInventoryDto[]>([]);
  const [selectedInventoryDetail, setSelectedInventoryDetail] = useState<EquipmentInventoryDto | null>(null);
  const [loadingInventories, setLoadingInventories] = useState(false);

  // Ordens de Servico
  const [orders, setOrders] = useState<WorkOrderDto[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("ALL");
  const [selectedOrderDetail, setSelectedOrderDetail] = useState<WorkOrderDto | null>(null);
  const [selectedOrderInventories, setSelectedOrderInventories] = useState<EquipmentInventoryDto[]>([]);
  const [loadingOrderInventories, setLoadingOrderInventories] = useState(false);
  const [quickStatusTarget, setQuickStatusTarget] = useState<string>("InProgress");
  const [quickStatusReason, setQuickStatusReason] = useState<string>("");
  const [updatingOrderStatus, setUpdatingOrderStatus] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const [woSearchQuery, setWoSearchQuery] = useState<string>("");

  const [woClientId, setWoClientId] = useState("");
  const [woEquipmentId, setWoEquipmentId] = useState("");
  const [woIntakeName, setWoIntakeName] = useState("");
  const [woIntakePhone, setWoIntakePhone] = useState("");
  const [woIntakeRel, setWoIntakeRel] = useState("");
  const [woProblem, setWoProblem] = useState("");
  const [woAssessment, setWoAssessment] = useState("");
  const [woNotes, setWoNotes] = useState("");

  // Item e Transicao de Status na OS selecionada
  const [itemType, setItemType] = useState<WorkOrderItemType>("Service");
  const [itemDesc, setItemDesc] = useState("");
  const [itemQty, setItemQty] = useState("1");
  const [itemUnitPrice, setItemUnitPrice] = useState("0");
  const [itemDiscount, setItemDiscount] = useState("0");

  const [nextStatus, setNextStatus] = useState<WorkOrderStatus>("InProgress");
  const [statusReason, setStatusReason] = useState("");

  const clearFeedback = () => {
    setNotice(null);
    setErrorMsg(null);
  };
  const handleLoadInventories = async (equipmentId: string) => {
    clearFeedback();
    setSelectedInventoryEqId(equipmentId);
    setLoadingInventories(true);
    try {
      const list = await netoinfoApi.listEquipmentInventories(equipmentId, 20);
      setEquipmentInventories(list);
    } catch (err) {
      setEquipmentInventories([]);
      setErrorMsg(err instanceof Error ? err.message : "Falha ao carregar inventarios do equipamento.");
    } finally {
      setLoadingInventories(false);
    }
  };


  const loadOrderDetail = useCallback(async (orderId: string) => {
    const detail = await netoinfoApi.getWorkOrder(orderId);
    setSelectedOrderDetail(detail);
    setLoadingOrderInventories(true);
    try {
      const invs = await netoinfoApi.listWorkOrderInventories(orderId, 20);
      setSelectedOrderInventories(invs);
    } catch {
      setSelectedOrderInventories([]);
    } finally {
      setLoadingOrderInventories(false);
    }
    setSelectedInventoryDetail(null);
    const allowed = ALLOWED_TRANSITIONS[detail.status] ?? [];
    if (allowed.length > 0) {
      setNextStatus(allowed[0]);
    }
    try {
      const invList = await netoinfoApi.listWorkOrderInventories(orderId, 20);
    } catch {
    }
  }, []);

  const refreshWorkspace = useCallback(
    async (preferredOrderId?: string | null) => {
      setLoadingData(true);
      try {
        const [cList, eList, wList] = await Promise.all([
          netoinfoApi.listClients(includeInactiveClients),
          netoinfoApi.listEquipment(includeInactiveEquipment),
          netoinfoApi.listWorkOrders()
        ]);
        setClients(cList);
        setEquipmentList(eList);
        setOrders(wList);

        const activeClients = cList.filter((c) => c.isActive);
        if (!woClientId && activeClients.length > 0) {
          setWoClientId(activeClients[0].id);
        }

        const targetId = preferredOrderId ?? selectedOrderId ?? wList[0]?.id ?? null;
        setSelectedOrderId(targetId);
        if (targetId) {
          await loadOrderDetail(targetId);
        } else {
          setSelectedOrderDetail(null);
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Erro ao carregar dados operacionais.");
      } finally {
        setLoadingData(false);
      }
    },
    [includeInactiveClients, includeInactiveEquipment, loadOrderDetail, selectedOrderId, woClientId]
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const info = await netoinfoApi.getSession();
        if (!mounted) return;
        setSession(info);
        if (info.authenticated) {
          await refreshWorkspace(null);
        }
      } catch {
        if (!mounted) return;
        setSession({ authenticated: false, email: null });
      } finally {
        if (mounted) setCheckingSession(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [refreshWorkspace]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    clearFeedback();
    setAuthBusy(true);
    try {
      const info = await netoinfoApi.login(emailInput, passwordInput);
      setSession(info);
      setPasswordInput("");
      setNotice(`Sessao autenticada como ${info.email ?? "Administrador"}.`);
      await refreshWorkspace(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Falha no login.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    clearFeedback();
    setAuthBusy(true);
    try {
      await netoinfoApi.logout();
      setSession({ authenticated: false, email: null });
      setOrders([]);
      setSelectedOrderId(null);
      setSelectedOrderDetail(null);
      setNotice("Sessao encerrada.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Falha ao encerrar sessao.");
    } finally {
      setAuthBusy(false);
    }
  };

  const resetClientForm = () => {
    setEditingClientId(null);
    setClientIsActive(true);
    setClientName("");
    setClientDocType("");
    setClientDocNumber("");
    setClientEmail("");
    setClientPhone("");
    setClientNotes("");
  };

  const handleSaveClient = async (e: FormEvent) => {
    e.preventDefault();
    clearFeedback();
    try {
      const payload = {
        name: clientName.trim(),
        documentType: cleanOrNull(clientDocType),
        documentNumber: cleanOrNull(clientDocNumber),
        email: cleanOrNull(clientEmail),
        phone: cleanOrNull(clientPhone),
        notes: cleanOrNull(clientNotes),
        isActive: editingClientId ? clientIsActive : true
      };
      if (editingClientId) {
        await netoinfoApi.updateClient(editingClientId, payload);
        setNotice("Cliente atualizado.");
      } else {
        await netoinfoApi.createClient(payload);
        setNotice("Cliente cadastrado.");
      }
      resetClientForm();
      await refreshWorkspace();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao salvar cliente.");
    }
  };

  const startEditClient = (c: ClientDto) => {
    clearFeedback();
    setEditingClientId(c.id);
    setClientIsActive(Boolean(c.isActive));
    setClientName(c.name);
    setClientDocType(c.documentType ?? "");
    setClientDocNumber(c.documentNumber ?? "");
    setClientEmail(c.email ?? "");
    setClientPhone(c.phone ?? "");
    setClientNotes(c.notes ?? "");
  };

  const handleDeactivateClient = async (id: string) => {
    clearFeedback();
    try {
      await netoinfoApi.deactivateClient(id);
      if (editingClientId === id) resetClientForm();
      setNotice("Cliente inativado.");
      await refreshWorkspace();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao inativar cliente.");
    }
  };

  const resetEquipmentForm = () => {
    setEditingEquipmentId(null);
    setEqIsActive(true);
    setEqCategory("");
    setEqManufacturer("");
    setEqModel("");
    setEqSerial("");
    setEqAssetTag("");
    setEqDescription("");
    setEqNotes("");
  };

  const handleSaveEquipment = async (e: FormEvent) => {
    e.preventDefault();
    clearFeedback();
    try {
      const payload = {
        category: eqCategory.trim(),
        manufacturer: cleanOrNull(eqManufacturer),
        model: cleanOrNull(eqModel),
        serialNumber: cleanOrNull(eqSerial),
        assetTag: cleanOrNull(eqAssetTag),
        description: cleanOrNull(eqDescription),
        notes: cleanOrNull(eqNotes),
        isActive: editingEquipmentId ? eqIsActive : true
      };
      if (editingEquipmentId) {
        await netoinfoApi.updateEquipment(editingEquipmentId, payload);
        setNotice("Equipamento atualizado.");
      } else {
        await netoinfoApi.createEquipment(payload);
        setNotice("Equipamento cadastrado.");
      }
      resetEquipmentForm();
      await refreshWorkspace();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao salvar equipamento.");
    }
  };

  const startEditEquipment = (eq: EquipmentDto) => {
    clearFeedback();
    setEditingEquipmentId(eq.id);
    setEqIsActive(Boolean(eq.isActive));
    setEqCategory(eq.category);
    setEqManufacturer(eq.manufacturer ?? "");
    setEqModel(eq.model ?? "");
    setEqSerial(eq.serialNumber ?? "");
    setEqAssetTag(eq.assetTag ?? "");
    setEqDescription(eq.description ?? "");
    setEqNotes(eq.notes ?? "");
  };

  const handleDeactivateEquipment = async (id: string) => {
    clearFeedback();
    try {
      await netoinfoApi.deactivateEquipment(id);
      if (editingEquipmentId === id) resetEquipmentForm();
      setNotice("Equipamento inativado.");
      await refreshWorkspace();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao inativar equipamento.");
    }
  };

  const handleCreateWorkOrder = async (e: FormEvent) => {
    e.preventDefault();
    clearFeedback();
    const clientIdClean = woClientId.trim();
    if (!clientIdClean) {
      setErrorMsg("Selecione um cliente para abrir a ordem de servico.");
      return;
    }
    const problemClean = woProblem.trim();
    if (!problemClean) {
      setErrorMsg("Informe a descricao do problema para abrir a ordem de servico.");
      return;
    }
    try {
      const created = await netoinfoApi.createWorkOrder({
        clientId: clientIdClean,
        equipmentId: woEquipmentId ? woEquipmentId : null,
        intakeContactName: cleanOrNull(woIntakeName),
        intakeContactPhone: cleanOrNull(woIntakePhone),
        intakeContactRelationship: cleanOrNull(woIntakeRel),
        problemDescription: problemClean,
        initialAssessment: cleanOrNull(woAssessment),
        internalNotes: cleanOrNull(woNotes)
      });
      setWoProblem("");
      setWoAssessment("");
      setWoNotes("");
      setWoIntakeName("");
      setWoIntakePhone("");
      setWoIntakeRel("");
      setNotice(`Ordem de servico ${created.number} aberta.`);
      await refreshWorkspace(created.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao abrir ordem de servico.");
    }
  };

  const handleSelectOrder = async (orderId: string) => {
    clearFeedback();
    setSelectedOrderId(orderId);
    try {
      await loadOrderDetail(orderId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao carregar detalhe da OS.");
    }
  };

  const handleAddItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOrderDetail) return;
    clearFeedback();
    const descClean = itemDesc.trim();
    if (!descClean) {
      setErrorMsg("Informe a descricao do item.");
      return;
    }
    const qty = Number(itemQty);
    const unitPrice = Number(itemUnitPrice);
    const discount = Number(itemDiscount);
    if (!Number.isFinite(qty) || qty <= 0) {
      setErrorMsg("Quantidade invalida para o item.");
      return;
    }
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      setErrorMsg("Valor unitario invalido para o item.");
      return;
    }
    if (!Number.isFinite(discount) || discount < 0) {
      setErrorMsg("Desconto invalido para o item.");
      return;
    }
    try {
      await netoinfoApi.addWorkOrderItem(selectedOrderDetail.id, {
        itemType,
        description: descClean,
        quantity: qty,
        unitPrice,
        discount
      });
      setItemDesc("");
      setItemQty("1");
      setItemUnitPrice("0");
      setItemDiscount("0");
      setNotice("Item adicionado a ordem de servico.");
      await refreshWorkspace(selectedOrderDetail.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao adicionar item.");
    }
  };

  const handleStatusChange = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOrderDetail) return;
    clearFeedback();
    try {
      const reasonClean = statusReason.trim();
      if (nextStatus === "Cancelled" && !reasonClean) {
        throw new Error("Informe o motivo para cancelar a ordem de servico.");
      }
      await netoinfoApi.transitionWorkOrderStatus(selectedOrderDetail.id, {
        newStatus: nextStatus,
        reason: reasonClean || null,
        expectedVersion: selectedOrderDetail.version
      });
      setStatusReason("");
      setNotice(`Status atualizado para ${STATUS_LABELS[nextStatus]}.`);
      await refreshWorkspace(selectedOrderDetail.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao alterar status da OS.");
    }
  };

  const filteredOrders = useMemo(() => { const base = statusFilter === "ALL" ? orders : orders.filter((o) => o.status === statusFilter); if (orderStatusFilter === "ALL") return base; return base.filter((o) => o.status === orderStatusFilter); }, [orders, statusFilter, orderStatusFilter]);

  const activeClients = useMemo(() => clients.filter((c) => c.isActive), [clients]);
  const activeEquipment = useMemo(() => equipmentList.filter((eq) => eq.isActive), [equipmentList]);
  const allowedNextStatuses = selectedOrderDetail
    ? ALLOWED_TRANSITIONS[selectedOrderDetail.status] ?? []
    : [];

  const handleQuickOrderStatusTransition = async () => {
    if (!selectedOrderDetail) return;
    setUpdatingOrderStatus(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      const nextTarget = quickStatusTarget as WorkOrderStatus;
      const quickReasonClean = quickStatusReason.trim();
      if (nextTarget === "Cancelled" && !quickReasonClean) {
        throw new Error("Informe o motivo para cancelar a ordem de servico.");
      }
      await netoinfoApi.transitionWorkOrderStatus(selectedOrderDetail.id, {
        newStatus: nextTarget,
        reason: quickReasonClean || null,
        expectedVersion: selectedOrderDetail.version
      });
      setQuickStatusReason("");
      setNotice(`Status atualizado para ${STATUS_LABELS[nextTarget]}.`);
      await refreshWorkspace(selectedOrderDetail.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Falha ao alterar status da OS.");
    } finally {
      setUpdatingOrderStatus(false);
    }
  };
  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#workspace">
          <span className="mark">N</span>
          <span>
            NETOINFO
            <small>TECNOLOGIA E MANUTENCAO</small>
          </span>
        </a>
        <nav>
          <button
            type="button"
            className={activeTab === "work-orders" ? "nav-btn active" : "nav-btn"}
            onClick={() => setActiveTab("work-orders")}
          >
            Ordens de Servico
          </button>
          <button
            type="button"
            className={activeTab === "clients" ? "nav-btn active" : "nav-btn"}
            onClick={() => setActiveTab("clients")}
          >
            Clientes
          </button>
          <button
            type="button"
            className={activeTab === "equipment" ? "nav-btn active" : "nav-btn"}
            onClick={() => setActiveTab("equipment")}
          >
            Equipamentos
          </button>
          <button
            type="button"
            className={activeTab === "overview" ? "nav-btn active" : "nav-btn"}
            onClick={() => setActiveTab("overview")}
          >
            Visao Geral
          </button>
        </nav>
        <div className="session-box">
          <span className="env">
            {session.authenticated ? `ADMIN: ${session.email ?? "ATIVO"}` : "SESSAO DESLOGADA"}
          </span>
          {session.authenticated && (
            <button type="button" className="ghost-btn" onClick={handleLogout} disabled={authBusy}>
              Sair
            </button>
          )}
        </div>
      </header>

      <section className="hero compact-hero">
        <p className="eyebrow">PAINEL OPERACIONAL · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · V0.2.0</p>
        <h1>
          Controle tecnico.
          <br />
          <em>Gestao inteligente.</em>
        </h1>
        <p className="lead">
          Operacao administrativa integrada a API NetoInfo (.NET 10 + PostgreSQL) para clientes,
          equipamentos e ordens de servico com controle de versao e trilha de status.
        </p>
        <div className="hero-foot">
          <span>01 / FUNDACAO E OPERACAO</span>
          <span>WINDOWS · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · WEB · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · ANDROID · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · iOS</span>
        </div>
      </section>

      {(notice || errorMsg) && (
        <div className="feedback-bar" role="status">
          {errorMsg && <div className="alert error">{errorMsg}</div>}
          {notice && <div className="alert ok">{notice}</div>}
        </div>
      )}

      {checkingSession ? (
        <section className="section">
          <p className="muted">Verificando sessao ativa na API...</p>
        </section>
      ) : !session.authenticated ? (
        <section id="workspace" className="section">
          <div className="panel auth-panel">
            <p className="eyebrow">AUTENTICACAO ADMINISTRATIVA</p>
            <h2>Entrar na central NetoInfo</h2>
            <p className="muted">
              Autentique-se com a conta administrativa provisionada para operar clientes, equipamentos
              e ordens de servico.
            </p>
            <form onSubmit={handleLogin} className="form-grid">
              <label>
                E-mail
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="admin@netoinfo.local"
                />
              </label>
              <label>
                Senha
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="********"
                />
              </label>
              <div className="form-actions">
                <button type="submit" className="primary-btn" disabled={authBusy}>
                  {authBusy ? "Autenticando..." : "Entrar"}
                </button>
              </div>
            </form>
          </div>
        </section>
      ) : (
        <section id="workspace" className="section">
          <div className="toolbar">
            <div>
              <p className="eyebrow">CENTRAL ADMINISTRATIVA</p>
              <h2>
                {activeTab === "work-orders" && "Ordens de Servico"}
                {activeTab === "clients" && "Gestao de Clientes"}
                {activeTab === "equipment" && "Gestao de Equipamentos"}
                {activeTab === "overview" && "Modulos da Plataforma"}
              </h2>
            </div>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => refreshWorkspace(selectedOrderId)}
              disabled={loadingData}
            >
              {loadingData ? "Sincronizando..." : "Atualizar Dados"}
            </button>
          </div>

          {activeTab === "overview" && (
            <div className="cards">
              {modulesSummary.map(([n, t, d, s]) => (
                <article className="module" key={n}>
                  <span className="module-no">{n}</span>
                  <h3>{t}</h3>
                  <p>{d}</p>
                  <small>{s}</small>
                </article>
              ))}
            </div>
          )}

          {activeTab === "work-orders" && (
            <div className="workspace-grid">
              <div className="stack">
                <article className="panel">
                  <h3>Nova Ordem de Servico</h3>
                  <form onSubmit={handleCreateWorkOrder} className="form-grid">
                    <label>
                      Cliente ativo *
                      <select
                        required
                        value={woClientId}
                        onChange={(e) => setWoClientId(e.target.value)}
                      >
                        <option value="">Selecione um cliente</option>
                        {activeClients.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} {c.phone ? `(${c.phone})` : ""}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Equipamento (opcional)
                      <select
                        value={woEquipmentId}
                        onChange={(e) => setWoEquipmentId(e.target.value)}
                      >
                        <option value="">Sem equipamento vinculado</option>
                        {activeEquipment.map((eq) => (
                          <option key={eq.id} value={eq.id}>
                            {eq.category} {[eq.manufacturer, eq.model].filter(Boolean).join(" ")}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Responsavel na entrada
                      <input
                        type="text"
                        value={woIntakeName}
                        onChange={(e) => setWoIntakeName(e.target.value)}
                      />
                    </label>
                    <label>
                      Telefone do contato
                      <input
                        type="text"
                        value={woIntakePhone}
                        onChange={(e) => setWoIntakePhone(e.target.value)}
                      />
                    </label>
                    <label>
                      Relacao com o cliente
                      <input
                        type="text"
                        value={woIntakeRel}
                        onChange={(e) => setWoIntakeRel(e.target.value)}
                      />
                    </label>
                    <label className="span-2">
                      Descricao do problema *
                      <textarea
                        rows={3}
                        required
                        value={woProblem}
                        onChange={(e) => setWoProblem(e.target.value)}
                        placeholder="Relato do defeito ou solicitacao tecnica..."
                      />
                    </label>
                    <label>
                      Diagnostico inicial
                      <input
                        type="text"
                        value={woAssessment}
                        onChange={(e) => setWoAssessment(e.target.value)}
                      />
                    </label>
                    <label>
                      Notas internas
                      <input
                        type="text"
                        value={woNotes}
                        onChange={(e) => setWoNotes(e.target.value)}
                      />
                    </label>
                    <div className="form-actions span-2">
                      <button type="submit" className="primary-btn" disabled={!woClientId}>
                        Abrir Ordem de Servico
                      </button>
                    </div>
                  </form>
                </article>

                <article className="panel">
                  <div className="panel-head-row">
                    <h3>Ordens Registradas ({filteredOrders.length})</h3>
                    <select
                      aria-label="Filtrar por status"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="ALL">Todos os status</option>
                      {ALL_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {STATUS_LABELS[st as WorkOrderStatus]}
                        </option>
                      ))}
                    </select>
                      {statusFilter !== "ALL" && (
                        <button
                          type="button"
                          className="ghost-btn"
                          onClick={() => setStatusFilter("ALL")}
                        >
                          Limpar filtro de status
                        </button>
                      )}
                  </div>
                  <div className="table-wrap">
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
  {["ALL", "Open", "InProgress", "AwaitingApproval", "AwaitingParts", "AwaitingPickup", "Completed", "Cancelled"].map((st) => {
    const active = (statusFilter ?? "ALL").toLowerCase() === st.toLowerCase();
    return (
      <button
        key={st}
        type="button"
        onClick={() => setStatusFilter(st === "ALL" ? "" : st)}
        className={active ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm"}
      >
        {st === "ALL" ? "Todos" : (STATUS_LABELS[st as WorkOrderStatus] ?? st)}
      </button>
    );
  })}
  {Boolean(statusFilter) && (
    <button
      type="button"
      onClick={() => setStatusFilter("")}
      className="btn btn-secondary btn-sm"
    >
      Limpar
    </button>
  )}
</div>
<div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
  <input
    type="search"
    value={woSearchQuery}
    onChange={(e) => setWoSearchQuery(e.target.value)}
    placeholder="Buscar OS por numero, cliente ou equipamento..."
    className="input"
    style={{ flex: "1 1 260px" }}
  />
  {Boolean(woSearchQuery.trim()) && (
    <button
      type="button"
      onClick={() => setWoSearchQuery("")}
      className="btn btn-secondary btn-sm"
    >
      Limpar busca
    </button>
  )}
</div>
<table>
                      <thead>
                        <tr>
                          <th>Numero</th>
                          <th>Cliente</th>
                          <th>Status</th>
                          <th>Abertura</th>
                        </tr>
                      </thead>
                      <tbody>
                      {filteredOrders.map((o) => (
                        <tr
                          key={o.id}
                          className={o.id === selectedOrderId ? "selected-row" : undefined}
                          onClick={() => void handleSelectOrder(o.id)}
                        >
                          <td><strong>{o.number}</strong></td>
                          <td>{o.clientNameSnapshot}</td>
                          <td>{o.equipmentDescriptionSnapshot ?? "Nao informado"}</td>
                          <td>
                            <span className={`status-pill status-${o.status.toLowerCase()}`}>
                              {STATUS_LABELS[o.status] ?? o.status}
                            </span>
                          </td>
                          <td>{formatDate(o.openedAtUtc)}</td>
                        </tr>
                      ))}
                      </tbody>
                    </table>
                  </div>
                </article>
              </div>

              <div className="stack">
                {selectedOrderDetail ? (
                  <>
                    <article className="panel">
                      <div className="panel-head-row">
                        <div>
                          <p className="eyebrow">{selectedOrderDetail.number}</p>
                          <h3>{selectedOrderDetail.clientNameSnapshot}</h3>
                        </div>
                        <span className={`badge st-${selectedOrderDetail.status.toLowerCase()}`}>
                          {STATUS_LABELS[selectedOrderDetail.status]}
                        </span>
                      </div>
                      <p className="muted">{selectedOrderDetail.problemDescription}</p>
                      <dl className="meta-grid">
                        <div>
                          <dt>Equipamento</dt>
                          <dd>{selectedOrderDetail.equipmentDescriptionSnapshot ?? "Nao informado"}</dd>
                        </div>
                        <div>
                          <dt>Contato / Telefone</dt>
                          <dd>
                            {selectedOrderDetail.intakeContactName ?? "-"} /{" "}
                            {selectedOrderDetail.intakeContactPhone ??
                              selectedOrderDetail.clientPhoneSnapshot ??
                              "-"}
                          </dd>
                        </div>
                        <div>
                          <dt>Atualizada em</dt>
                          <dd>{formatDate(selectedOrderDetail.updatedAtUtc)}</dd>
                        </div>
                        <div>
                          <dt>Versao (Concurrency)</dt>
                          <dd className="mono">{selectedOrderDetail.version.slice(0, 8)}...</dd>
                        </div>
                      </dl>

                      {allowedNextStatuses.length > 0 ? (
                        <form onSubmit={handleStatusChange} className="form-grid top-gap">
                          <label>
                            Proximo status
                            <select
                              value={nextStatus}
                              onChange={(e) => setNextStatus(e.target.value as WorkOrderStatus)}
                            >
                              {allowedNextStatuses.map((st) => (
                                <option key={st} value={st}>
                                  {STATUS_LABELS[st as WorkOrderStatus]}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label>
                            Motivo / Observacao {nextStatus === "Cancelled" ? "*" : ""}
                            <input
                              type="text"
                              required={nextStatus === "Cancelled"}
                              value={statusReason}
                              onChange={(e) => setStatusReason(e.target.value)}
                              placeholder={
                                nextStatus === "Cancelled"
                                  ? "Obrigatorio para cancelamento"
                                  : "Motivo da transicao"
                              }
                            />
                          </label>
                          <div className="form-actions span-2">
                            <button type="submit" className="primary-btn">
                              Aplicar Transicao de Status
                            </button>
                          </div>
                        </form>
                      ) : (
                        <p className="muted top-gap">
                          OS em estado terminal ({STATUS_LABELS[selectedOrderDetail.status]}).
                        </p>
                      )}
                    </article>

                    <article className="panel">
                      <h3>Inventarios Vinculados a OS ({selectedOrderInventories.length})</h3>
                      {selectedOrderInventories.length === 0 ? (
                        <p className="muted">Nenhum inventario de hardware vinculado a esta ordem de servico.</p>
                      ) : (
                        <div className="table-wrap">
                          <table>
                            <thead>
                              <tr>
                                <th>Host</th>
                                <th>Coletado em</th>
                                <th>Equipamento</th>
                                <th>Acao</th>
                              </tr>
                            </thead>
                            <tbody>
                              {selectedOrderInventories.map((inv) => {
                                const isInspecting = selectedInventoryDetail?.id === inv.id;
                                return (
                                  <tr key={inv.id}>
                                    <td className="mono">{inv.hostName}</td>
                                    <td>{formatDate(inv.collectedAtUtc)}</td>
                                    <td>
                                      <strong>{summarizeInventoryJson(inv.inventoryJson)}</strong>
                                      <div className="muted mono">{inv.equipmentId.slice(0, 8)}...</div>
                                    </td>
                                    <td>
                                      <button
                                        type="button"
                                        className="ghost-btn"
                                        onClick={async () => {
                                          if (isInspecting) {
                                            setSelectedInventoryDetail(null);
                                            return;
                                          }
                                          try {
                                            const fullInv = await netoinfoApi.getInventory(inv.id);
                                            setSelectedInventoryDetail(fullInv);
                                          } catch (err) {
                                            setErrorMsg(
                                              err instanceof Error
                                                ? err.message
                                                : "Falha ao carregar detalhe do inventario."
                                            );
                                          }
                                        }}
                                      >
                                        {isInspecting ? "Ocultar JSON" : "Inspecionar JSON"}
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                      {selectedInventoryDetail && (
                        <div className="detail-card top-gap">
                          <div className="panel-head-row">
                            <strong>Inventário · {selectedInventoryDetail.hostName}</strong>
                            <button
                              type="button"
                              className="ghost-btn"
                              onClick={() => setSelectedInventoryDetail(null)}
                            >
                              Fechar
                            </button>
                          </div>
                          <p className="muted">
                            Coletado em: {formatDate(selectedInventoryDetail.collectedAtUtc)} · ID: {" "}
                            <span className="mono">{selectedInventoryDetail.id}</span>
                          </p>
                          <pre className="code-block">{formatInventoryJsonPretty(selectedInventoryDetail.inventoryJson)}</pre>
                        </div>
                      )}
                    </article>

                    <article className="panel">
                      <h3>Itens e Orcamento</h3>
                      <div className="table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>Tipo</th>
                              <th>Descricao</th>
                              <th>Qtd</th>
                              <th>Unit.</th>
                              <th>Desc.</th>
                              <th>Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedOrderDetail.items.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="muted">
                                  Nenhum item lancado nesta OS.
                                </td>
                              </tr>
                            ) : (
                              selectedOrderDetail.items.map((it) => (
                                <tr key={it.id}>
                                  <td className="mono">
                                    {it.itemType === "Service" ? "SERVICO" : "PECA"}
                                  </td>
                                  <td>{it.descriptionSnapshot}</td>
                                  <td>{it.quantity}</td>
                                  <td>{formatMoney(it.unitPrice)}</td>
                                  <td>{formatMoney(it.discount)}</td>
                                  <td>{formatMoney(it.total)}</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>

                      {selectedOrderDetail.status !== "Completed" &&
                        selectedOrderDetail.status !== "Cancelled" && (
                          <form onSubmit={handleAddItem} className="form-grid top-gap">
                            <label>
                              Tipo
                              <select
                                value={itemType}
                                onChange={(e) => setItemType(e.target.value as WorkOrderItemType)}
                              >
                                <option value="Service">Servico</option>
                                <option value="Part">Peca</option>
                              </select>
                            </label>
                            <label>
                              Descricao *
                              <input
                                type="text"
                                required
                                value={itemDesc}
                                onChange={(e) => setItemDesc(e.target.value)}
                                placeholder="Ex.: Formatacao + SSD / Fonte 600W"
                              />
                            </label>
                            <label>
                              Quantidade
                              <input
                                type="number"
                                step="0.001"
                                min="0.001"
                                required
                                value={itemQty}
                                onChange={(e) => setItemQty(e.target.value)}
                              />
                            </label>
                            <label>
                              Valor unitario (R$)
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                required
                                value={itemUnitPrice}
                                onChange={(e) => setItemUnitPrice(e.target.value)}
                              />
                            </label>
                            <label>
                              Desconto (R$)
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                required
                                value={itemDiscount}
                                onChange={(e) => setItemDiscount(e.target.value)}
                              />
                            </label>
                            <div className="form-actions">
                              <button type="submit" className="secondary-btn">
                                Adicionar Item
                              </button>
                            </div>
                          </form>
                        )}
                    </article>

                    <article className="panel">
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center", marginBottom: "0.75rem" }}>
                  <select
                    value={quickStatusTarget}
                    onChange={(e) => setQuickStatusTarget(e.target.value)}
                    disabled={updatingOrderStatus}
                  >
                    <option value="InProgress">InProgress</option>
                    <option value="AwaitingApproval">AwaitingApproval</option>
                    <option value="AwaitingParts">AwaitingParts</option>
                    <option value="AwaitingPickup">AwaitingPickup</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                  <input
                    type="text"
                    value={quickStatusReason}
                    onChange={(e) => setQuickStatusReason(e.target.value)}
                    placeholder="Motivo / observacao (opcional)"
                    disabled={updatingOrderStatus}
                  />
                  <button
                    type="button"
                    onClick={() => void handleQuickOrderStatusTransition()}
                    disabled={updatingOrderStatus}
                  >
                    {updatingOrderStatus ? "Atualizando..." : "Atualizar Status"}
                  </button>
                </div>

                <h3>Inventarios Vinculados a OS</h3>
                {loadingOrderInventories ? (
                  <p className="muted">Carregando inventarios da OS...</p>
                ) : selectedOrderInventories.length === 0 ? (
                  <p className="muted">Nenhum inventario vinculado a esta ordem de servico.</p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Coletado em</th>
                          <th>Host</th>
                          <th>Resumo</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedOrderInventories.map((inv) => {
                          const isInspecting = selectedInventoryDetail?.id === inv.id;
                          return (
                            <tr key={inv.id}>
                              <td>{formatDate(inv.collectedAtUtc)}</td>
                              <td>{inv.hostName}</td>
                              <td>
                                <strong>{summarizeInventoryJson(inv.inventoryJson)}</strong>
                                <div className="row-actions top-gap">
                                  <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={() => setSelectedInventoryDetail(isInspecting ? null : inv)}
                                  >
                                    {isInspecting ? "Ocultar JSON" : "Inspecionar JSON"}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <h3>Historico de Status</h3>
                      <ul className="history-list">
                        {selectedOrderDetail.statusHistory.map((h) => (
                          <li key={h.id}>
                            <div>
                              <strong>
                                {h.previousStatus ? `${STATUS_LABELS[h.previousStatus]} -> ` : ""}
                                {STATUS_LABELS[h.newStatus]}
                              </strong>
                              {h.reason && <span className="muted"> · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · {h.reason}</span>}
                            </div>
                            <small className="mono">{formatDate(h.changedAtUtc)}</small>
                          </li>
                        ))}
                      </ul>
                    </article>
                  </>
                ) : (
                  <article className="panel">
                    <p className="muted">
                      Selecione uma ordem de servico na lista ou abra uma nova para gerenciar itens
                      e transicoes de status.
                    </p>
                  </article>
                )}
              </div>
            </div>
          )}

          {activeTab === "clients" && (
            <div className="workspace-grid">
              <article className="panel">
                <h3>{editingClientId ? "Editar Cliente" : "Cadastrar Cliente"}</h3>
                <form onSubmit={handleSaveClient} className="form-grid">
                  <label className="span-2">
                    Nome completo / Razao social *
                    <input
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                    />
                  </label>
                  <label>
                    Tipo doc.
                    <input
                      type="text"
                      value={clientDocType}
                      onChange={(e) => setClientDocType(e.target.value)}
                      placeholder="CPF / CNPJ"
                    />
                  </label>
                  <label>
                    Numero documento
                    <input
                      type="text"
                      value={clientDocNumber}
                      onChange={(e) => setClientDocNumber(e.target.value)}
                    />
                  </label>
                  <label>
                    Telefone
                    <input
                      type="text"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                    />
                  </label>
                  <label>
                    E-mail
                    <input
                      type="email"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                    />
                  </label>
                  <label className="span-2">
                    Observacoes
                    <textarea
                      rows={2}
                      value={clientNotes}
                      onChange={(e) => setClientNotes(e.target.value)}
                    />
                  </label>
                  <label className="checkbox-inline span-2">
                    <input
                      type="checkbox"
                      checked={clientIsActive}
                      onChange={(e) => setClientIsActive(e.target.checked)}
                    />
                    Cliente ativo
                  </label>
                  <div className="form-actions span-2">
                    <button type="submit" className="primary-btn">
                      {editingClientId ? "Salvar Alteracoes" : "Salvar Cliente"}
                    </button>
                    {editingClientId && (
                      <button type="button" className="ghost-btn" onClick={resetClientForm}>
                        Cancelar Edicao
                      </button>
                    )}
                  </div>
                </form>
              </article>

              <article className="panel">
                <div className="panel-head-row">
                  <h3>Clientes ({clients.length})</h3>
                  <label className="checkbox-inline">
                    <input
                      type="checkbox"
                      checked={includeInactiveClients}
                      onChange={(e) => setIncludeInactiveClients(e.target.checked)}
                    />
                    Incluir inativos
                  </label>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Nome</th>
                        <th>Documento</th>
                        <th>Contato</th>
                        <th>Status</th>
                        <th>Acoes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {clients.map((c) => (
                        <tr key={c.id}>
                          <td>{c.name}</td>
                          <td className="mono">{c.documentNumber ?? "-"}</td>
                          <td>{c.phone ?? c.email ?? "-"}</td>
                          <td>{c.isActive ? "Ativo" : "Inativo"}</td>
                          <td className="actions-cell">
                            <button
                              type="button"
                              className="ghost-btn"
                              onClick={() => startEditClient(c)}
                            >
                              Editar
                            </button>
                            {c.isActive && (
                              <button
                                type="button"
                                className="ghost-btn danger"
                                onClick={() => handleDeactivateClient(c.id)}
                              >
                                Inativar
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            </div>
          )}

          {activeTab === "equipment" && (
            <div className="workspace-grid">
              <article className="panel">
                <h3>{editingEquipmentId ? "Editar Equipamento" : "Cadastrar Equipamento"}</h3>
                <form onSubmit={handleSaveEquipment} className="form-grid">
                  <label>
                    Categoria *
                    <input
                      type="text"
                      required
                      value={eqCategory}
                      onChange={(e) => setEqCategory(e.target.value)}
                      placeholder="Notebook, Desktop, Impressora..."
                    />
                  </label>
                  <label>
                    Fabricante
                    <input
                      type="text"
                      value={eqManufacturer}
                      onChange={(e) => setEqManufacturer(e.target.value)}
                    />
                  </label>
                  <label>
                    Modelo
                    <input
                      type="text"
                      value={eqModel}
                      onChange={(e) => setEqModel(e.target.value)}
                    />
                  </label>
                  <label>
                    Numero de serie
                    <input
                      type="text"
                      value={eqSerial}
                      onChange={(e) => setEqSerial(e.target.value)}
                    />
                  </label>
                  <label>
                    Patrimonio / Tag
                    <input
                      type="text"
                      value={eqAssetTag}
                      onChange={(e) => setEqAssetTag(e.target.value)}
                    />
                  </label>
                  <label>
                    Descricao
                    <input
                      type="text"
                      value={eqDescription}
                      onChange={(e) => setEqDescription(e.target.value)}
                    />
                  </label>
                  <label className="span-2">
                    Observacoes
                    <textarea
                      rows={2}
                      value={eqNotes}
                      onChange={(e) => setEqNotes(e.target.value)}
                    />
                  </label>
                  <label className="checkbox-inline span-2">
                    <input
                      type="checkbox"
                      checked={eqIsActive}
                      onChange={(e) => setEqIsActive(e.target.checked)}
                    />
                    Equipamento ativo
                  </label>
                  <div className="form-actions span-2">
                    <button type="submit" className="primary-btn">
                      {editingEquipmentId ? "Salvar Alteracoes" : "Salvar Equipamento"}
                    </button>
                    {editingEquipmentId && (
                      <button type="button" className="ghost-btn" onClick={resetEquipmentForm}>
                        Cancelar Edicao
                      </button>
                    )}
                  </div>
                </form>
              </article>

              <article className="panel">
                <div className="panel-head-row">
                  <h3>Equipamentos ({equipmentList.length})</h3>
                  <label className="checkbox-inline">
                    <input
                      type="checkbox"
                      checked={includeInactiveEquipment}
                      onChange={(e) => setIncludeInactiveEquipment(e.target.checked)}
                    />
                    Incluir inativos
                  </label>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Categoria</th>
                        <th>Fabricante / Modelo</th>
                        <th>Serie</th>
                        <th>Status</th>
                        <th>Acoes</th>
                      </tr>
                    </thead>
                    <tbody>
                      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", marginBottom: "0.75rem" }}>
                      <input
                        type="text"
                        value={equipmentSearch}
                        onChange={(e) => setEquipmentSearch(e.target.value)}
                        placeholder="Filtrar por categoria, fabricante, modelo, serie ou patrimonio..."
                      />
                      {equipmentSearch ? (
                        <button
                          type="button"
                          className="ghost-btn"
                          onClick={() => setEquipmentSearch("")}
                        >
                          Limpar filtro
                        </button>
                      ) : null}
                    </div>
                    {equipmentList
                      .filter((eq) => {
                        const q = equipmentSearch.trim().toLowerCase();
                        if (!q) return true;
                        const hay = `${eq.category} ${eq.manufacturer ?? ""} ${eq.model ?? ""} ${eq.serialNumber ?? ""} ${eq.assetTag ?? ""} ${eq.description ?? ""}`.toLowerCase();
                        return hay.includes(q);
                      })
                      .map((eq) => (
                        <tr key={eq.id}>
                          <td>{eq.category}</td>
                          <td>{[eq.manufacturer, eq.model].filter(Boolean).join(" ") || "-"}</td>
                          <td className="mono">{eq.serialNumber ?? "-"}</td>
                          <td>{eq.isActive ? "Ativo" : "Inativo"}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => void handleLoadInventories(eq.id)}
                          >
                            Inventarios
                          </button>
                        </td>
                          <td className="actions-cell">
                            <button
                              type="button"
                              className="ghost-btn"
                              onClick={() => startEditEquipment(eq)}
                            >
                              Editar
                            </button>
                            {eq.isActive && (
                              <button
                                type="button"
                                className="ghost-btn danger"
                                onClick={() => handleDeactivateEquipment(eq.id)}
                              >
                                Inativar
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            </div>
          )}
        </section>
      )}

      <footer id="status">
        <span>NETOINFO PLATFORM · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · V0.2.0</span>
        <span>AMBIENTE DE DESENVOLVIMENTO · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · · PAINEL ADMINISTRATIVO</span>
      </footer>
    </main>
  );
}




