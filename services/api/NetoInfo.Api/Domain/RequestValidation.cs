using NetoInfo.Api.Contracts;

namespace NetoInfo.Api.Domain;

public static class RequestValidation
{
    public static Dictionary<string,string[]> Client(ClientRequest r) => Check(
        ("name",r.Name,160,true),("documentType",r.DocumentType,20,false),
        ("documentNumber",r.DocumentNumber,40,false),("email",r.Email,254,false),
        ("phone",r.Phone,40,false),("notes",r.Notes,2000,false));

    public static Dictionary<string,string[]> Equipment(EquipmentRequest r) => Check(
        ("category",r.Category,60,true),("manufacturer",r.Manufacturer,100,false),
        ("model",r.Model,120,false),("serialNumber",r.SerialNumber,120,false),
        ("assetTag",r.AssetTag,60,false),("description",r.Description,1000,false),
        ("notes",r.Notes,2000,false));

    public static Dictionary<string,string[]> WorkOrder(WorkOrderRequest r)
    {
        var e=Check(("intakeContactName",r.IntakeContactName,160,false),
            ("intakeContactPhone",r.IntakeContactPhone,40,false),
            ("intakeContactRelationship",r.IntakeContactRelationship,80,false),
            ("problemDescription",r.ProblemDescription,4000,true),
            ("initialAssessment",r.InitialAssessment,4000,false),
            ("internalNotes",r.InternalNotes,4000,false));
        if(r.ClientId==Guid.Empty) e["clientId"]=["Cliente obrigatÃ³rio."];
        if(r.EquipmentId==Guid.Empty) e["equipmentId"]=["Identificador de equipamento invÃ¡lido."];
        return e;
    }

    public static Dictionary<string,string[]> Status(StatusRequest r)
    {
        var e=Check(("reason",r.Reason,1000,r.NewStatus==WorkOrderStatus.Cancelled));
        if(!Enum.IsDefined(r.NewStatus)) e["newStatus"]=["Status desconhecido."];
        if(r.ExpectedVersion==Guid.Empty) e["expectedVersion"]=["VersÃ£o esperada obrigatÃ³ria."];
        return e;
    }

    public static Dictionary<string,string[]> Login(LoginRequest r) =>
        Check(("email",r.Email,254,true),("password",r.Password,256,true));

    private static Dictionary<string,string[]> Check(params (string Field,string? Value,int Max,bool Required)[] fields)
    {
        var errors=new Dictionary<string,string[]>();
        foreach(var f in fields)
        {
            if(string.IsNullOrWhiteSpace(f.Value))
            {
                if(f.Required) errors[f.Field]=["Campo obrigatÃ³rio."];
            }
            else if(f.Value.Trim().Length>f.Max)
                errors[f.Field]=[$"MÃ¡ximo de {f.Max} caracteres."];
        }
        return errors;
    }

    public static Dictionary<string, string[]> HardwareInventory(HardwareInventoryRequest r)
    {
        var errors = new Dictionary<string, string[]>();
        if (r.EquipmentId == Guid.Empty)
            errors["equipmentId"] = ["EquipmentId Ã© obrigatÃ³rio."];
        if (r.Inventory.ValueKind is not (System.Text.Json.JsonValueKind.Object or System.Text.Json.JsonValueKind.Array))
            errors["inventory"] = ["Inventory deve ser um objeto JSON vÃ¡lido."];
        return errors;
    }
}

