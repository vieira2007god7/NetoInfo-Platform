using NetoInfo.Api.Domain;

namespace NetoInfo.Api.Contracts;

public sealed record LoginRequest(string Email, string Password);
public sealed record ClientRequest(string Name, string? DocumentType, string? DocumentNumber,
    string? Email, string? Phone, string? Notes, bool? IsActive = null);
public sealed record EquipmentRequest(string Category, string? Manufacturer, string? Model,
    string? SerialNumber, string? AssetTag, string? Description, string? Notes, bool? IsActive = null);
public sealed record WorkOrderRequest(Guid ClientId, Guid? EquipmentId, string? IntakeContactName,
    string? IntakeContactPhone, string? IntakeContactRelationship, string ProblemDescription,
    string? InitialAssessment, string? InternalNotes);
public sealed record StatusRequest(WorkOrderStatus NewStatus, string? Reason, Guid ExpectedVersion);
public sealed record WorkOrderItemRequest(WorkOrderItemType ItemType, string Description,
    decimal Quantity, decimal UnitPrice, decimal Discount);
public sealed record HardwareInventoryRequest(Guid EquipmentId, Guid? WorkOrderId, string? HostName, DateTime? CollectedAtUtc, System.Text.Json.JsonElement Inventory);

