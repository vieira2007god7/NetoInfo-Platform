using NetoInfo.Api.Contracts;
using NetoInfo.Api.Domain;
namespace NetoInfo.Api.UnitTests;
public class RequestValidationTests
{
    [Fact] public void Client_RequiresName() => Assert.Contains("name", RequestValidation.Client(new ClientRequest(" ",null,null,null,null,null)).Keys);
    [Fact] public void Client_RejectsNameOver160() => Assert.Contains("name", RequestValidation.Client(new ClientRequest(new string('A',161),null,null,null,null,null)).Keys);
    [Fact] public void Equipment_RequiresCategory() => Assert.Contains("category", RequestValidation.Equipment(new EquipmentRequest(" ",null,null,null,null,null,null)).Keys);
    [Fact] public void WorkOrder_RequiresClientAndProblem() { var e=RequestValidation.WorkOrder(new WorkOrderRequest(Guid.Empty,null,null,null,null," ",null,null)); Assert.Contains("clientId",e.Keys); Assert.Contains("problemDescription",e.Keys); }
    [Fact] public void WorkOrder_AllowsNullEquipment() => Assert.Empty(RequestValidation.WorkOrder(new WorkOrderRequest(Guid.NewGuid(),null,null,null,null,"Falha",null,null)));
    [Fact] public void WorkOrder_RejectsEmptyEquipmentId() => Assert.Contains("equipmentId",RequestValidation.WorkOrder(new WorkOrderRequest(Guid.NewGuid(),Guid.Empty,null,null,null,"Falha",null,null)).Keys);
    [Fact] public void Status_RequiresCancellationReason() => Assert.Contains("reason",RequestValidation.Status(new StatusRequest(WorkOrderStatus.Cancelled," ",Guid.NewGuid())).Keys);
    [Fact] public void Status_RejectsInvalidEnumAndEmptyVersion() { var e=RequestValidation.Status(new StatusRequest((WorkOrderStatus)99,null,Guid.Empty)); Assert.Contains("newStatus",e.Keys); Assert.Contains("expectedVersion",e.Keys); }
    [Fact] public void Login_RequiresEmailAndPassword() { var e=RequestValidation.Login(new LoginRequest(" ","")); Assert.Contains("email",e.Keys); Assert.Contains("password",e.Keys); }
    [Fact] public void Login_RejectsPasswordOver256() => Assert.Contains("password",RequestValidation.Login(new LoginRequest("admin@example.com",new string('P',257))).Keys);
    [Fact] public void HardwareInventory_RejectsEmptyEquipmentId() { var doc = System.Text.Json.JsonDocument.Parse("{}"); var e = RequestValidation.HardwareInventory(new HardwareInventoryRequest(Guid.Empty, null, "HOST-01", DateTime.UtcNow, doc.RootElement.Clone())); Assert.Contains("equipmentId", e.Keys); }
    [Fact] public void HardwareInventory_RejectsNonObjectOrArrayJson() { var doc = System.Text.Json.JsonDocument.Parse("\"raw\""); var e = RequestValidation.HardwareInventory(new HardwareInventoryRequest(Guid.NewGuid(), null, "HOST-01", DateTime.UtcNow, doc.RootElement.Clone())); Assert.Contains("inventory", e.Keys); }
}