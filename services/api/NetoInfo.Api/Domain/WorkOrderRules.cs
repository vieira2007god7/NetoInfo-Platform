namespace NetoInfo.Api.Domain;

public static class WorkOrderRules
{
    public const decimal MaxQuantity = 999999999.999m;
    public const decimal MaxMoney = 9999999999.99m;

    public static string? Clean(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    public static string? NormalizeDocument(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var normalized = string.Concat(value.Where(char.IsLetterOrDigit)).ToUpperInvariant();
        return normalized.Length == 0 ? null : normalized;
    }

    public static bool CanTransition(WorkOrderStatus current, WorkOrderStatus next) => (current, next) switch
    {
        (WorkOrderStatus.Open, WorkOrderStatus.AwaitingApproval or WorkOrderStatus.InProgress or WorkOrderStatus.Cancelled) => true,
        (WorkOrderStatus.AwaitingApproval, WorkOrderStatus.InProgress or WorkOrderStatus.Cancelled) => true,
        (WorkOrderStatus.InProgress, WorkOrderStatus.AwaitingParts or WorkOrderStatus.AwaitingPickup or WorkOrderStatus.Completed or WorkOrderStatus.Cancelled) => true,
        (WorkOrderStatus.AwaitingParts, WorkOrderStatus.InProgress or WorkOrderStatus.Cancelled) => true,
        (WorkOrderStatus.AwaitingPickup, WorkOrderStatus.Completed or WorkOrderStatus.Cancelled) => true,
        _ => false
    };

    private static bool FitsScale(decimal value, int scale) => decimal.Round(value, scale) == value;

    public static bool TryCalculateItemTotal(WorkOrderItemType itemType, string? description, decimal quantity, decimal unitPrice, decimal discount, out decimal total, out string? error)
    {
        total = 0m;
        error = null;

        if (!Enum.IsDefined(itemType)) error = "Tipo de item invalido.";
        else if (string.IsNullOrWhiteSpace(description) || description.Trim().Length > 500) error = "Descricao obrigatoria, com ate 500 caracteres.";
        else if (quantity <= 0m || quantity > MaxQuantity || !FitsScale(quantity, 3)) error = "Quantidade fora do limite numeric(12,3).";
        else if (unitPrice < 0m || unitPrice > MaxMoney || !FitsScale(unitPrice, 2)) error = "Preco unitario fora do limite numeric(12,2).";
        else if (discount < 0m || discount > MaxMoney || !FitsScale(discount, 2)) error = "Desconto fora do limite numeric(12,2).";
        else
        {
            var gross = decimal.Round(quantity * unitPrice, 2, MidpointRounding.AwayFromZero);
            if (gross > MaxMoney) error = "Valor bruto calculado excede numeric(12,2).";
            else if (discount > gross) error = "Desconto nao pode superar o valor bruto.";
            else total = gross - discount;
        }

        return error is null;
    }
}
