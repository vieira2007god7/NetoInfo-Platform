export type WorkOrderStatus =
  | "Open"
  | "AwaitingApproval"
  | "InProgress"
  | "AwaitingParts"
  | "AwaitingPickup"
  | "Completed"
  | "Cancelled";

export type WorkOrderItemType = "Service" | "Part";

export interface SessionInfo {
  authenticated: boolean;
  email: string | null;
}

export interface ClientDto {
  id: string;
  name: string;
  documentType: string | null;
  documentNumber: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
  isActive: boolean;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface ClientPayload {
  name: string;
  documentType: string | null;
  documentNumber: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
  isActive?: boolean;
}

export interface EquipmentDto {
  id: string;
  category: string;
  manufacturer: string | null;
  model: string | null;
  serialNumber: string | null;
  assetTag: string | null;
  description: string | null;
  notes: string | null;
  isActive: boolean;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface EquipmentPayload {
  category: string;
  manufacturer: string | null;
  model: string | null;
  serialNumber: string | null;
  assetTag: string | null;
  description: string | null;
  notes: string | null;
  isActive?: boolean;
}

export interface WorkOrderItemDto {
  id: string;
  workOrderId: string;
  itemType: WorkOrderItemType;
  descriptionSnapshot: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  total: number;
}

export interface WorkOrderStatusHistoryDto {
  id: string;
  workOrderId: string;
  previousStatus: WorkOrderStatus | null;
  newStatus: WorkOrderStatus;
  changedAtUtc: string;
  changedByUserId: string;
  reason: string | null;
}

export interface WorkOrderDto {
  id: string;
  number: string;
  clientId: string;
  equipmentId: string | null;
  clientNameSnapshot: string;
  clientPhoneSnapshot: string | null;
  clientEmailSnapshot: string | null;
  equipmentDescriptionSnapshot: string | null;
  intakeContactName: string | null;
  intakeContactPhone: string | null;
  intakeContactRelationship: string | null;
  status: WorkOrderStatus;
  problemDescription: string;
  initialAssessment: string | null;
  internalNotes: string | null;
  openedAtUtc: string;
  updatedAtUtc: string;
  closedAtUtc: string | null;
  cancellationReason: string | null;
  version: string;
  items: WorkOrderItemDto[];
  statusHistory: WorkOrderStatusHistoryDto[];
}

export interface WorkOrderPayload {
  clientId: string;
  equipmentId: string | null;
  intakeContactName: string | null;
  intakeContactPhone: string | null;
  intakeContactRelationship: string | null;
  problemDescription: string;
  initialAssessment: string | null;
  internalNotes: string | null;
}

export interface WorkOrderItemPayload {
  itemType: WorkOrderItemType;
  description: string;
  quantity: number;
  unitPrice: number;
  discount: number;
}

export interface StatusPayload {
  newStatus: WorkOrderStatus;
  reason: string | null;
  expectedVersion: string;
}
export interface EquipmentInventoryDto {
  id: string;
  equipmentId: string;
  workOrderId: string | null;
  hostName: string;
  collectedAtUtc: string;
  createdAtUtc: string;
  inventoryJson: string;
}
