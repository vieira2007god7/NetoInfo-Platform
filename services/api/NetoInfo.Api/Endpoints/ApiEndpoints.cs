using System.Security.Claims;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using NetoInfo.Api.Contracts;
using NetoInfo.Api.Data;
using NetoInfo.Api.Domain;

namespace NetoInfo.Api.Endpoints;

public static class ApiEndpoints
{
    public static void MapApiEndpoints(this WebApplication app)
    {
        var security = app.MapGroup("/api/v1/security");
        security.MapGet("/csrf", (HttpContext ctx, IAntiforgery antiforgery) =>
        {
            var tokens = antiforgery.GetAndStoreTokens(ctx);
            return Results.Ok(new { requestToken = tokens.RequestToken });
        }).AllowAnonymous();

        security.MapPost("/login", async (LoginRequest request, HttpContext ctx,
            IAntiforgery antiforgery, SignInManager<AppUser> signIn, UserManager<AppUser> users,
            AppDbContext db) =>
        {
            await antiforgery.ValidateRequestAsync(ctx);
            var errors = RequestValidation.Login(request);
            if (errors.Count > 0) return Results.ValidationProblem(errors);
            var user = await users.FindByEmailAsync(request.Email.Trim());
            if (user is null || !user.IsActive)
                return Results.Problem(statusCode: 401, title: "Credenciais invÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¡lidas.");
            var result = await signIn.PasswordSignInAsync(user, request.Password, true, true);
            if (!result.Succeeded)
                return Results.Problem(statusCode: 401, title: "Credenciais invÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¡lidas.");
            user.LastLoginAtUtc = DateTime.UtcNow;
            await db.SaveChangesAsync();
            return Results.Ok(new { authenticated = true, email = user.Email });
        }).AllowAnonymous();

        security.MapPost("/logout", async (HttpContext ctx, IAntiforgery antiforgery,
            SignInManager<AppUser> signIn) =>
        {
            await antiforgery.ValidateRequestAsync(ctx);
            await signIn.SignOutAsync();
            return Results.NoContent();
        }).RequireAuthorization();

        security.MapGet("/me", (ClaimsPrincipal user) =>
            Results.Ok(new { authenticated = user.Identity?.IsAuthenticated == true,
                email = user.FindFirstValue(ClaimTypes.Email) }))
            .RequireAuthorization();

        var clients = app.MapGroup("/api/v1/clients").RequireAuthorization("AdminOnly").RequireAntiforgery();
        clients.MapGet("/", async (AppDbContext db, bool? includeInactive) =>
            Results.Ok(await db.Clients.AsNoTracking()
                .Where(x => includeInactive == true || x.IsActive)
                .OrderBy(x => x.Name).ToListAsync()));
        clients.MapGet("/{id:guid}", async (Guid id, AppDbContext db) =>
        {
            var item = await db.Clients.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
            return item is null ? Results.NotFound() : Results.Ok(item);
        });
        clients.MapPost("/", async (ClientRequest r, AppDbContext db) =>
        {
            var errors = RequestValidation.Client(r);
            if (errors.Count > 0) return Results.ValidationProblem(errors);
            var normalizedDocument = WorkOrderRules.NormalizeDocument(r.DocumentNumber);
            if (normalizedDocument is not null && await db.Clients.AnyAsync(x => x.DocumentNumberNormalized == normalizedDocument))
                return Results.Conflict(new { error = "Documento jÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¡ cadastrado." });
            var item = new Client { Name = r.Name.Trim(), DocumentType = WorkOrderRules.Clean(r.DocumentType),
                DocumentNumber = WorkOrderRules.Clean(r.DocumentNumber), DocumentNumberNormalized = normalizedDocument, Email = WorkOrderRules.Clean(r.Email),
                Phone = WorkOrderRules.Clean(r.Phone), Notes = WorkOrderRules.Clean(r.Notes),
                IsActive = r.IsActive ?? true };
            db.Clients.Add(item);
            await db.SaveChangesAsync();
            return Results.Created($"/api/v1/clients/{item.Id}", item);
        });
        clients.MapPut("/{id:guid}", async (Guid id, ClientRequest r, AppDbContext db) =>
        {
            var item = await db.Clients.FirstOrDefaultAsync(x => x.Id == id);
            if (item is null) return Results.NotFound();
            var errors = RequestValidation.Client(r);
            if (errors.Count > 0) return Results.ValidationProblem(errors);
            var normalizedDocument = WorkOrderRules.NormalizeDocument(r.DocumentNumber);
            if (normalizedDocument is not null && await db.Clients.AnyAsync(x => x.Id != id && x.DocumentNumberNormalized == normalizedDocument))
                return Results.Conflict(new { error = "Documento jÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¡ cadastrado." });
            item.Name = r.Name.Trim(); item.DocumentType = WorkOrderRules.Clean(r.DocumentType);
            item.DocumentNumber = WorkOrderRules.Clean(r.DocumentNumber); item.DocumentNumberNormalized = normalizedDocument; item.Email = WorkOrderRules.Clean(r.Email);
            item.Phone = WorkOrderRules.Clean(r.Phone); item.Notes = WorkOrderRules.Clean(r.Notes);
            if (r.IsActive.HasValue) item.IsActive = r.IsActive.Value;
            item.UpdatedAtUtc = DateTime.UtcNow;
            await db.SaveChangesAsync();
            return Results.Ok(item);
        });
        clients.MapDelete("/{id:guid}", async (Guid id, AppDbContext db) =>
        {
            var item = await db.Clients.FirstOrDefaultAsync(x => x.Id == id);
            if (item is null) return Results.NotFound();
            item.IsActive = false; item.UpdatedAtUtc = DateTime.UtcNow;
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        var equipment = app.MapGroup("/api/v1/equipment").RequireAuthorization("AdminOnly").RequireAntiforgery();
        equipment.MapGet("/", async (AppDbContext db, bool? includeInactive) =>
            Results.Ok(await db.Equipment.AsNoTracking()
                .Where(x => includeInactive == true || x.IsActive)
                .OrderBy(x => x.Category).ThenBy(x => x.Model).ToListAsync()));
        equipment.MapGet("/{id:guid}", async (Guid id, AppDbContext db) =>
        {
            var item = await db.Equipment.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
            return item is null ? Results.NotFound() : Results.Ok(item);
        });
        equipment.MapPost("/", async (EquipmentRequest r, AppDbContext db) =>
        {
            var errors = RequestValidation.Equipment(r);
            if (errors.Count > 0) return Results.ValidationProblem(errors);
            var item = new Equipment { Category = r.Category.Trim(), Manufacturer = WorkOrderRules.Clean(r.Manufacturer),
                Model = WorkOrderRules.Clean(r.Model), SerialNumber = WorkOrderRules.Clean(r.SerialNumber), AssetTag = WorkOrderRules.Clean(r.AssetTag),
                Description = WorkOrderRules.Clean(r.Description), Notes = WorkOrderRules.Clean(r.Notes),
                IsActive = r.IsActive ?? true };
            db.Equipment.Add(item); await db.SaveChangesAsync();
            return Results.Created($"/api/v1/equipment/{item.Id}", item);
        });
        equipment.MapPut("/{id:guid}", async (Guid id, EquipmentRequest r, AppDbContext db) =>
        {
            var item = await db.Equipment.FirstOrDefaultAsync(x => x.Id == id);
            if (item is null) return Results.NotFound();
            var errors = RequestValidation.Equipment(r);
            if (errors.Count > 0) return Results.ValidationProblem(errors);
            item.Category = r.Category.Trim(); item.Manufacturer = WorkOrderRules.Clean(r.Manufacturer);
            item.Model = WorkOrderRules.Clean(r.Model); item.SerialNumber = WorkOrderRules.Clean(r.SerialNumber);
            item.AssetTag = WorkOrderRules.Clean(r.AssetTag); item.Description = WorkOrderRules.Clean(r.Description);
            item.Notes = WorkOrderRules.Clean(r.Notes);
            if (r.IsActive.HasValue) item.IsActive = r.IsActive.Value;
            item.UpdatedAtUtc = DateTime.UtcNow;
            await db.SaveChangesAsync(); return Results.Ok(item);
        });
        equipment.MapDelete("/{id:guid}", async (Guid id, AppDbContext db) =>
        {
            var item = await db.Equipment.FirstOrDefaultAsync(x => x.Id == id);
            if (item is null) return Results.NotFound();
            item.IsActive = false; item.UpdatedAtUtc = DateTime.UtcNow;
            await db.SaveChangesAsync(); return Results.NoContent();
        });

        var orders = app.MapGroup("/api/v1/work-orders").RequireAuthorization("AdminOnly").RequireAntiforgery();
        orders.MapGet("/", async (AppDbContext db) =>
            Results.Ok(await db.WorkOrders.AsNoTracking().Include(x => x.Items)
                .OrderByDescending(x => x.OpenedAtUtc).ToListAsync()));
        orders.MapGet("/{id:guid}", async (Guid id, AppDbContext db) =>
        {
            var item = await db.WorkOrders.AsNoTracking().Include(x => x.Items).AsSplitQuery()
                .Include(x => x.StatusHistory).AsSplitQuery().FirstOrDefaultAsync(x => x.Id == id);
            return item is null ? Results.NotFound() : Results.Ok(item);
        });
        orders.MapPost("/", async (WorkOrderRequest r, AppDbContext db, ClaimsPrincipal principal) =>
        {
            var errors = RequestValidation.WorkOrder(r);
            if (errors.Count > 0) return Results.ValidationProblem(errors);
            var client = await db.Clients.FirstOrDefaultAsync(x => x.Id == r.ClientId && x.IsActive);
            if (client is null) return Results.BadRequest(new { error = "Cliente inexistente ou inativo." });
            Equipment? equipmentRecord = null;
            if (r.EquipmentId is not null)
            {
                equipmentRecord = await db.Equipment.FirstOrDefaultAsync(x => x.Id == r.EquipmentId && x.IsActive);
                if (equipmentRecord is null) return Results.BadRequest(new { error = "Equipamento inexistente ou inativo." });
            }
            var now = DateTime.UtcNow;
            var order = new WorkOrder { Number = $"OS-{now:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..8].ToUpperInvariant()}",
                ClientId = r.ClientId, EquipmentId = r.EquipmentId,
                ClientNameSnapshot = client.Name, ClientPhoneSnapshot = client.Phone, ClientEmailSnapshot = client.Email,
                EquipmentDescriptionSnapshot = equipmentRecord is null ? null : string.Join(" ", new[] { equipmentRecord.Category, equipmentRecord.Manufacturer, equipmentRecord.Model, equipmentRecord.SerialNumber }.Where(x => !string.IsNullOrWhiteSpace(x))),
                IntakeContactName = WorkOrderRules.Clean(r.IntakeContactName), IntakeContactPhone = WorkOrderRules.Clean(r.IntakeContactPhone),
                IntakeContactRelationship = WorkOrderRules.Clean(r.IntakeContactRelationship),
                ProblemDescription = r.ProblemDescription.Trim(), InitialAssessment = WorkOrderRules.Clean(r.InitialAssessment),
                InternalNotes = WorkOrderRules.Clean(r.InternalNotes), OpenedAtUtc = now, UpdatedAtUtc = now };
            order.StatusHistory.Add(new WorkOrderStatusHistory { PreviousStatus = null,
                NewStatus = WorkOrderStatus.Open, ChangedAtUtc = now,
                ChangedByUserId = principal.FindFirstValue(ClaimTypes.NameIdentifier) ?? "unknown",
                Reason = "Abertura da ordem de serviÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â§o." });
            db.WorkOrders.Add(order); await db.SaveChangesAsync();
            return Results.Created($"/api/v1/work-orders/{order.Id}", order);
        });
        orders.MapPost("/{id:guid}/items", async (Guid id, WorkOrderItemRequest r, AppDbContext db) =>
        {
            var order = await db.WorkOrders.Include(x => x.Items).AsSplitQuery().FirstOrDefaultAsync(x => x.Id == id);
            if (order is null) return Results.NotFound();
            if (order.Status is WorkOrderStatus.Completed or WorkOrderStatus.Cancelled)
                return Results.Conflict(new { error = "NÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â£o ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â© permitido alterar itens de uma OS terminal." });
            if (!WorkOrderRules.TryCalculateItemTotal(
                r.ItemType, r.Description, r.Quantity, r.UnitPrice, r.Discount,
                out var total, out var error))
                return Results.BadRequest(new { error });
            var item = new WorkOrderItem { WorkOrderId = id, ItemType = r.ItemType,
                DescriptionSnapshot = r.Description.Trim(), Quantity = r.Quantity,
                UnitPrice = r.UnitPrice, Discount = r.Discount, Total = total };
            db.WorkOrderItems.Add(item); order.UpdatedAtUtc = DateTime.UtcNow;
            order.Version = Guid.NewGuid();
            await db.SaveChangesAsync(); return Results.Created($"/api/v1/work-orders/{id}", item);
        });
        orders.MapPost("/{id:guid}/status", async (Guid id, StatusRequest r, AppDbContext db, ClaimsPrincipal principal) =>
        {
            var order = await db.WorkOrders.FirstOrDefaultAsync(x => x.Id == id);
            if (order is null) return Results.NotFound();
            var errors = RequestValidation.Status(r);
            if (errors.Count > 0) return Results.ValidationProblem(errors);
            if (order.Version != r.ExpectedVersion) return Results.Conflict(new { error = "A OS foi alterada por outra operaÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â§ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â£o. Atualize os dados.", currentVersion = order.Version });
            if (!WorkOrderRules.CanTransition(order.Status, r.NewStatus))
                return Results.Conflict(new { error = $"TransiÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â§ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â£o invÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¡lida: {order.Status} ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢ {r.NewStatus}." });
            var previous = order.Status; var now = DateTime.UtcNow;
            order.Status = r.NewStatus; order.UpdatedAtUtc = now; order.Version = Guid.NewGuid();
            if (r.NewStatus is WorkOrderStatus.Completed or WorkOrderStatus.Cancelled) order.ClosedAtUtc = now;
            if (r.NewStatus == WorkOrderStatus.Cancelled) order.CancellationReason = r.Reason!.Trim();
            db.WorkOrderStatusHistory.Add(new WorkOrderStatusHistory { WorkOrderId = id,
                PreviousStatus = previous, NewStatus = r.NewStatus, ChangedAtUtc = now,
                ChangedByUserId = principal.FindFirstValue(ClaimTypes.NameIdentifier) ?? "unknown",
                Reason = WorkOrderRules.Clean(r.Reason) });
            try { await db.SaveChangesAsync(); }
            catch (DbUpdateConcurrencyException) { return Results.Conflict(new { error = "Conflito de concorrÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Âªncia. Recarregue a OS." }); }
            return Results.Ok(new { order.Id, order.Number, order.Status, order.Version, order.UpdatedAtUtc });
        });

        orders.MapGet("/{id:guid}/inventories", async (Guid id, AppDbContext db, int? limit) =>
        {
            var orderExists = await db.WorkOrders.AsNoTracking().AnyAsync(x => x.Id == id);
            if (!orderExists) return Results.NotFound();

            var take = Math.Clamp(limit ?? 20, 1, 100);
            var items = await db.HardwareInventories.AsNoTracking()
                .Where(x => x.WorkOrderId == id)
                .OrderByDescending(x => x.CollectedAtUtc)
                .Take(take)
                .Select(x => new
                {
                    x.Id,
                    x.EquipmentId,
                    x.WorkOrderId,
                    x.HostName,
                    x.CollectedAtUtc,
                    x.CreatedAtUtc,
                    x.InventoryJson
                })
                .ToListAsync();

            return Results.Ok(items);
        });
    
        var inventories = app.MapGroup("/api/v1/inventories").RequireAuthorization("AdminOnly").RequireAntiforgery();
        inventories.MapPost("/", async (HardwareInventoryRequest r, AppDbContext db) =>
        {
            var errors = RequestValidation.HardwareInventory(r);
            if (errors.Count > 0) return Results.ValidationProblem(errors);

            var equipmentItem = await db.Equipment.FirstOrDefaultAsync(x => x.Id == r.EquipmentId && x.IsActive);
            if (equipmentItem is null)
                return Results.BadRequest(new { error = "Equipamento inexistente ou inativo." });

            if (r.WorkOrderId is not null)
            {
                var orderExists = await db.WorkOrders.AnyAsync(x => x.Id == r.WorkOrderId.Value);
                if (!orderExists)
                    return Results.BadRequest(new { error = "Ordem de serviÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â§o inexistente." });
            }

            var now = DateTime.UtcNow;
            var collectedUtc = r.CollectedAtUtc?.ToUniversalTime() ?? now;
            var hostName = string.IsNullOrWhiteSpace(r.HostName) ? Environment.MachineName : r.HostName.Trim();

            var record = new HardwareInventory
            {
                EquipmentId = r.EquipmentId,
                WorkOrderId = r.WorkOrderId,
                HostName = hostName,
                CollectedAtUtc = collectedUtc,
                InventoryJson = r.Inventory.GetRawText(),
                CreatedAtUtc = now
            };

            db.HardwareInventories.Add(record);
            await db.SaveChangesAsync();
            return Results.Created($"/api/v1/inventories/{record.Id}", new
            {
                record.Id,
                record.EquipmentId,
                record.WorkOrderId,
                record.HostName,
                record.CollectedAtUtc,
                record.CreatedAtUtc
            });
        });

        inventories.MapGet("/{id:guid}", async (
            Guid id,
            AppDbContext db,
            CancellationToken ct) =>
        {
            var item = await db.HardwareInventories
                .AsNoTracking()
                .Where(x => x.Id == id)
                .Select(x => new
                {
                    x.Id,
                    x.EquipmentId,
                    x.WorkOrderId,
                    x.HostName,
                    x.CollectedAtUtc,
                    x.CreatedAtUtc,
                    x.InventoryJson
                })
                .FirstOrDefaultAsync(ct);

            return item is null ? Results.NotFound() : Results.Ok(item);
        });

        equipment.MapGet("/{id:guid}/inventories", async (Guid id, AppDbContext db, int? limit) =>
        {
            var exists = await db.Equipment.AsNoTracking().AnyAsync(x => x.Id == id);
            if (!exists) return Results.NotFound();

            var take = Math.Clamp(limit ?? 20, 1, 100);
            var items = await db.HardwareInventories.AsNoTracking()
                .Where(x => x.EquipmentId == id)
                .OrderByDescending(x => x.CollectedAtUtc)
                .Take(take)
                .Select(x => new
                {
                    x.Id,
                    x.EquipmentId,
                    x.WorkOrderId,
                    x.HostName,
                    x.CollectedAtUtc,
                    x.CreatedAtUtc,
                    x.InventoryJson
                })
                .ToListAsync();

            return Results.Ok(items);
        });
}

}

