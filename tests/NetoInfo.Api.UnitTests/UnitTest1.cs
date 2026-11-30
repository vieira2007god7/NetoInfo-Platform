using NetoInfo.Api.Domain;

namespace NetoInfo.Api.UnitTests;

public class WorkOrderRulesTests
{
    [Fact]
    public void Clean_TrimsTextAndReturnsNullForBlank()
    {
        Assert.Equal("Cliente", WorkOrderRules.Clean(" Cliente "));
        Assert.Null(WorkOrderRules.Clean("  "));
    }

    [Fact]
    public void NormalizeDocument_RemovesSeparatorsAndUppercases()
    {
        Assert.Equal("ABC123", WorkOrderRules.NormalizeDocument("abc-123"));
        Assert.Null(WorkOrderRules.NormalizeDocument(" - . "));
    }

    [Theory]
    [InlineData(WorkOrderStatus.Open, WorkOrderStatus.InProgress)]
    [InlineData(WorkOrderStatus.Open, WorkOrderStatus.Cancelled)]
    [InlineData(WorkOrderStatus.InProgress, WorkOrderStatus.Completed)]
    [InlineData(WorkOrderStatus.AwaitingParts, WorkOrderStatus.InProgress)]
    public void CanTransition_AllowsValidTransitions(WorkOrderStatus current, WorkOrderStatus next) =>
        Assert.True(WorkOrderRules.CanTransition(current, next));

    [Theory]
    [InlineData(WorkOrderStatus.Completed, WorkOrderStatus.InProgress)]
    [InlineData(WorkOrderStatus.Cancelled, WorkOrderStatus.Open)]
    [InlineData(WorkOrderStatus.Open, WorkOrderStatus.Completed)]
    public void CanTransition_RejectsInvalidTransitions(WorkOrderStatus current, WorkOrderStatus next) =>
        Assert.False(WorkOrderRules.CanTransition(current, next));

    [Fact]
    public void TryCalculateItemTotal_RoundsAwayFromZeroAndAppliesDiscount()
    {
        var ok = WorkOrderRules.TryCalculateItemTotal(WorkOrderItemType.Service, "Servico", 1.5m, 10.01m, 0.03m, out var total, out var error);
        Assert.True(ok);
        Assert.Equal(14.99m, total);
        Assert.Null(error);
    }

    [Fact]
    public void TryCalculateItemTotal_AcceptsTrailingZerosBeyondColumnScale()
    {
        var ok = WorkOrderRules.TryCalculateItemTotal(WorkOrderItemType.Part, "Peca", 1.2300m, 10.000m, 0.1000m, out var total, out var error);
        Assert.True(ok);
        Assert.Equal(12.20m, total);
        Assert.Null(error);
    }

    [Fact]
    public void TryCalculateItemTotal_RejectsExcessQuantityPrecision() =>
        Assert.False(WorkOrderRules.TryCalculateItemTotal(WorkOrderItemType.Part, "Peca", 1.2345m, 10m, 0m, out _, out _));

    [Fact]
    public void TryCalculateItemTotal_RejectsExcessUnitPricePrecision() =>
        Assert.False(WorkOrderRules.TryCalculateItemTotal(WorkOrderItemType.Part, "Peca", 1m, 10.001m, 0m, out _, out _));

    [Fact]
    public void TryCalculateItemTotal_RejectsExcessDiscountPrecision() =>
        Assert.False(WorkOrderRules.TryCalculateItemTotal(WorkOrderItemType.Part, "Peca", 1m, 10m, 0.001m, out _, out _));

    [Fact]
    public void TryCalculateItemTotal_RejectsInvalidEnum() =>
        Assert.False(WorkOrderRules.TryCalculateItemTotal((WorkOrderItemType)99, "Peca", 1m, 10m, 0m, out _, out _));

    [Fact]
    public void TryCalculateItemTotal_RejectsDiscountAboveGross() =>
        Assert.False(WorkOrderRules.TryCalculateItemTotal(WorkOrderItemType.Part, "Peca", 1m, 10m, 10.01m, out _, out _));

    [Fact]
    public void TryCalculateItemTotal_RejectsGrossAboveDatabaseLimit() =>
        Assert.False(WorkOrderRules.TryCalculateItemTotal(WorkOrderItemType.Part, "Peca", 999999999.999m, 9999999999.99m, 0m, out _, out _));

    [Fact]
    public void TryCalculateItemTotal_RejectsBlankDescription() =>
        Assert.False(WorkOrderRules.TryCalculateItemTotal(WorkOrderItemType.Service, " ", 1m, 10m, 0m, out _, out _));

    [Fact]
    public void TryCalculateItemTotal_RejectsZeroQuantity() =>
        Assert.False(WorkOrderRules.TryCalculateItemTotal(WorkOrderItemType.Part, "Peca", 0m, 10m, 0m, out _, out _));

    [Fact]
    public void TryCalculateItemTotal_RejectsNegativeQuantity() =>
        Assert.False(WorkOrderRules.TryCalculateItemTotal(WorkOrderItemType.Part, "Peca", -1m, 10m, 0m, out _, out _));

    [Fact]
    public void TryCalculateItemTotal_RejectsNegativeUnitPrice() =>
        Assert.False(WorkOrderRules.TryCalculateItemTotal(WorkOrderItemType.Part, "Peca", 1m, -10m, 0m, out _, out _));

    [Fact]
    public void TryCalculateItemTotal_RejectsNegativeDiscount() =>
        Assert.False(WorkOrderRules.TryCalculateItemTotal(WorkOrderItemType.Part, "Peca", 1m, 10m, -1m, out _, out _));

    [Fact]
    public void TryCalculateItemTotal_RejectsDescriptionOver500Characters() =>
        Assert.False(WorkOrderRules.TryCalculateItemTotal(WorkOrderItemType.Service, new string('A', 501), 1m, 10m, 0m, out _, out _));

    [Fact]
    public void TryCalculateItemTotal_AcceptsGrossAtDatabaseLimit()
    {
        var ok = WorkOrderRules.TryCalculateItemTotal(WorkOrderItemType.Part, "Peca", 1m, 9999999999.99m, 0m, out var total, out var error);
        Assert.True(ok);
        Assert.Equal(9999999999.99m, total);
        Assert.Null(error);
    }
}