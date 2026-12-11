import type {
  ClientDto,
  ClientPayload,
  EquipmentDto,
  EquipmentInventoryDto,
  EquipmentPayload,
  SessionInfo,
  StatusPayload,
  WorkOrderDto,
  WorkOrderItemDto,
  WorkOrderItemPayload,
  WorkOrderPayload
} from "./types";

const RAW_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "";
const API_BASE = RAW_BASE.replace(/\/+$/, "");

let cachedCsrfToken: string | null = null;

function buildUrl(path: string): string {
  return `${API_BASE}${path}`;
}

async function parseErrorMessage(res: Response): Promise<string> {
  const contentType = res.headers.get("content-type") ?? "";
  try {
    if (contentType.includes("json") || contentType.includes("problem+json")) {
      const data = await res.json();
      if (data && typeof data === "object") {
        const record = data as Record<string, unknown>;
        if (typeof record.error === "string" && record.error.trim()) return record.error;
        if (typeof record.title === "string" && record.title.trim()) return record.title;
        if (record.errors && typeof record.errors === "object") {
          const msgs = Object.values(record.errors as Record<string, unknown>)
            .flatMap((v) => (Array.isArray(v) ? v : [v]))
            .map((v) => String(v))
            .filter(Boolean);
          if (msgs.length > 0) return msgs.join(" ");
        }
      }
    }
    const text = await res.text();
    if (text.trim()) return text.trim();
  } catch {
    // fallback abaixo
  }
  return `Falha na requisicao (${res.status}).`;
}

export async function ensureCsrfToken(forceRefresh = false): Promise<string> {
  if (cachedCsrfToken && !forceRefresh) return cachedCsrfToken;
  const res = await fetch(buildUrl("/api/v1/security/csrf"), {
    method: "GET",
    credentials: "include"
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  const body = (await res.json()) as { requestToken?: string };
  if (!body.requestToken) {
    throw new Error("Token CSRF nao retornado pelo servidor.");
  }
  cachedCsrfToken = body.requestToken;
  return cachedCsrfToken;
}

async function apiRequest<T>(path: string, init: RequestInit = {}, retryCsrf = true): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers ?? {});

  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
    const csrf = await ensureCsrfToken(false);
    headers.set("X-CSRF-TOKEN", csrf);
  }

  const res = await fetch(buildUrl(path), {
    ...init,
    method,
    headers,
    credentials: "include"
  });

  if (res.status === 400 && retryCsrf && method !== "GET") {
    cachedCsrfToken = null;
    await ensureCsrfToken(true);
    return apiRequest<T>(path, init, false);
  }

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}

export const netoinfoApi = {
  async getSession(): Promise<SessionInfo> {
    const res = await fetch(buildUrl("/api/v1/security/me"), {
      method: "GET",
      credentials: "include"
    });
    if (res.status === 401 || res.status === 403) {
      return { authenticated: false, email: null };
    }
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res));
    }
    return (await res.json()) as SessionInfo;
  },

  async login(email: string, password: string): Promise<SessionInfo> {
    await ensureCsrfToken(true);
    const data = await apiRequest<{ authenticated: boolean; email?: string }>("/api/v1/security/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
    await ensureCsrfToken(true);
    return { authenticated: Boolean(data.authenticated), email: data.email ?? email };
  },

  async logout(): Promise<void> {
    await apiRequest<void>("/api/v1/security/logout", { method: "POST" });
    cachedCsrfToken = null;
  },

  listClients(includeInactive = false): Promise<ClientDto[]> {
    return apiRequest<ClientDto[]>(`/api/v1/clients?includeInactive=${includeInactive ? "true" : "false"}`);
  },

  createClient(payload: ClientPayload): Promise<ClientDto> {
    return apiRequest<ClientDto>("/api/v1/clients", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },

  updateClient(id: string, payload: ClientPayload): Promise<ClientDto> {
    return apiRequest<ClientDto>(`/api/v1/clients/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload)
    });
  },

  deactivateClient(id: string): Promise<void> {
    return apiRequest<void>(`/api/v1/clients/${id}`, { method: "DELETE" });
  },

  listEquipment(includeInactive = false): Promise<EquipmentDto[]> {
    return apiRequest<EquipmentDto[]>(`/api/v1/equipment?includeInactive=${includeInactive ? "true" : "false"}`);
  },

  createEquipment(payload: EquipmentPayload): Promise<EquipmentDto> {
    return apiRequest<EquipmentDto>("/api/v1/equipment", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },

  updateEquipment(id: string, payload: EquipmentPayload): Promise<EquipmentDto> {
    return apiRequest<EquipmentDto>(`/api/v1/equipment/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload)
    });
  },

  async deactivateEquipment(id: string): Promise<void> {
    const encodedId = encodeURIComponent(id);
    const current = await apiRequest<EquipmentDto>(`/api/v1/equipment/${encodedId}`);
    await apiRequest<EquipmentDto>(`/api/v1/equipment/${encodedId}`, {
      method: "PUT",
      body: JSON.stringify({
        category: current.category,
        manufacturer: current.manufacturer,
        model: current.model,
        serialNumber: current.serialNumber,
        assetTag: current.assetTag,
        description: current.description,
        notes: current.notes,
        isActive: false
      })
    });
  },

  listWorkOrders(): Promise<WorkOrderDto[]> {
    return apiRequest<WorkOrderDto[]>("/api/v1/work-orders");
  },

  getWorkOrder(id: string): Promise<WorkOrderDto> {
    return apiRequest<WorkOrderDto>(`/api/v1/work-orders/${id}`);
  },

  createWorkOrder(payload: WorkOrderPayload): Promise<WorkOrderDto> {
    return apiRequest<WorkOrderDto>("/api/v1/work-orders", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },

  addWorkOrderItem(id: string, payload: WorkOrderItemPayload): Promise<WorkOrderItemDto> {
    return apiRequest<WorkOrderItemDto>(`/api/v1/work-orders/${id}/items`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },

  transitionWorkOrderStatus(
    id: string,
    payload: StatusPayload
  ): Promise<{ id: string; number: string; status: string; version: string; updatedAtUtc: string }> {
    return apiRequest(`/api/v1/work-orders/${id}/status`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },
  getInventory(inventoryId: string): Promise<EquipmentInventoryDto> {
    return apiRequest<EquipmentInventoryDto>("/api/v1/inventories/" + encodeURIComponent(inventoryId));
  },
  listWorkOrderInventories(workOrderId: string, limit = 20): Promise<EquipmentInventoryDto[]> {
    const safeLimit = Math.max(1, Math.min(100, limit));
    return apiRequest<EquipmentInventoryDto[]>("/api/v1/work-orders/" + encodeURIComponent(workOrderId) + "/inventories?limit=" + safeLimit);
  },
  listEquipmentInventories(equipmentId: string, limit = 20): Promise<EquipmentInventoryDto[]> {
    const safeLimit = Math.max(1, Math.min(100, limit));
    return apiRequest<EquipmentInventoryDto[]>("/api/v1/equipment/" + encodeURIComponent(equipmentId) + "/inventories?limit=" + safeLimit);
  }
};

