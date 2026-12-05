using Microsoft.AspNetCore.Identity;

namespace NetoInfo.Api.Domain;

public sealed class AppUser : IdentityUser
{
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? LastLoginAtUtc { get; set; }
}

public sealed class Client
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = "";
    public string? DocumentType { get; set; }
    public string? DocumentNumber { get; set; }
    public string? DocumentNumberNormalized { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Notes { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
}

public sealed class Equipment
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Category { get; set; } = "";
    public string? Manufacturer { get; set; }
    public string? Model { get; set; }
    public string? SerialNumber { get; set; }
    public string? AssetTag { get; set; }
    public string? Description { get; set; }
    public string? Notes { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
}

public enum WorkOrderStatus
{
    Open, AwaitingApproval, InProgress, AwaitingParts, AwaitingPickup, Completed, Cancelled
}

public enum WorkOrderItemType { Service, Part }

public sealed class WorkOrder
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Number { get; set; } = "";
    public Guid ClientId { get; set; }
    public Client? Client { get; set; }
    public Guid? EquipmentId { get; set; }
    public Equipment? Equipment { get; set; }
    public string ClientNameSnapshot { get; set; } = "";
    public string? ClientPhoneSnapshot { get; set; }
    public string? ClientEmailSnapshot { get; set; }
    public string? EquipmentDescriptionSnapshot { get; set; }
    public string? IntakeContactName { get; set; }
    public string? IntakeContactPhone { get; set; }
    public string? IntakeContactRelationship { get; set; }
    public WorkOrderStatus Status { get; set; } = WorkOrderStatus.Open;
    public string ProblemDescription { get; set; } = "";
    public string? InitialAssessment { get; set; }
    public string? InternalNotes { get; set; }
    public DateTime OpenedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? ClosedAtUtc { get; set; }
    public string? CancellationReason { get; set; }
    public Guid Version { get; set; } = Guid.NewGuid();
    public List<WorkOrderItem> Items { get; set; } = [];
    public List<WorkOrderStatusHistory> StatusHistory { get; set; } = [];
}

public sealed class WorkOrderItem
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WorkOrderId { get; set; }
    [System.Text.Json.Serialization.JsonIgnore]
    public WorkOrder? WorkOrder { get; set; }
    public WorkOrderItemType ItemType { get; set; }
    public string DescriptionSnapshot { get; set; } = "";
    public decimal Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal Discount { get; set; }
    public decimal Total { get; set; }
}

public sealed class WorkOrderStatusHistory
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WorkOrderId { get; set; }
    [System.Text.Json.Serialization.JsonIgnore]
    public WorkOrder? WorkOrder { get; set; }
    public WorkOrderStatus? PreviousStatus { get; set; }
    public WorkOrderStatus NewStatus { get; set; }
    public DateTime ChangedAtUtc { get; set; } = DateTime.UtcNow;
    public string ChangedByUserId { get; set; } = "";
    public string? Reason { get; set; }
}

public sealed class HardwareInventory
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid EquipmentId { get; set; }
    [System.Text.Json.Serialization.JsonIgnore]
    public Equipment? Equipment { get; set; }
    public Guid? WorkOrderId { get; set; }
    [System.Text.Json.Serialization.JsonIgnore]
    public WorkOrder? WorkOrder { get; set; }
    public string HostName { get; set; } = "";
    public DateTime CollectedAtUtc { get; set; } = DateTime.UtcNow;
    public string InventoryJson { get; set; } = "{}";
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}
