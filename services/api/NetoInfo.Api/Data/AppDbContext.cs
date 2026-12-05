using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using NetoInfo.Api.Domain;

namespace NetoInfo.Api.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options)
    : IdentityDbContext<AppUser>(options)
{
    public DbSet<Client> Clients => Set<Client>();
    public DbSet<Equipment> Equipment => Set<Equipment>();
    public DbSet<WorkOrder> WorkOrders => Set<WorkOrder>();
    public DbSet<WorkOrderItem> WorkOrderItems => Set<WorkOrderItem>();
    public DbSet<WorkOrderStatusHistory> WorkOrderStatusHistory => Set<WorkOrderStatusHistory>();
    public DbSet<HardwareInventory> HardwareInventories => Set<HardwareInventory>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);

        b.Entity<Client>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Name).HasMaxLength(160).IsRequired();
            e.Property(x => x.DocumentType).HasMaxLength(20);
            e.Property(x => x.DocumentNumber).HasMaxLength(40);
            e.Property(x => x.Email).HasMaxLength(254);
            e.Property(x => x.Phone).HasMaxLength(40);
            e.Property(x => x.Notes).HasMaxLength(2000);
            e.HasIndex(x => x.Name);
            e.HasIndex(x => x.DocumentNumberNormalized).IsUnique()
                .HasDatabaseName("IX_Clients_DocumentNumberNormalized")
                .HasFilter("\"DocumentNumberNormalized\" IS NOT NULL");
        });

        b.Entity<Equipment>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Category).HasMaxLength(60).IsRequired();
            e.Property(x => x.Manufacturer).HasMaxLength(100);
            e.Property(x => x.Model).HasMaxLength(120);
            e.Property(x => x.SerialNumber).HasMaxLength(120);
            e.Property(x => x.AssetTag).HasMaxLength(60);
            e.Property(x => x.Description).HasMaxLength(1000);
            e.Property(x => x.Notes).HasMaxLength(2000);
            e.HasIndex(x => x.SerialNumber);
        });

        b.Entity<WorkOrder>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Number).HasMaxLength(30).IsRequired();
            e.HasIndex(x => x.Number).IsUnique();
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(30);
            e.Property(x => x.ClientNameSnapshot).HasMaxLength(160).IsRequired();
            e.Property(x => x.ClientPhoneSnapshot).HasMaxLength(40);
            e.Property(x => x.ClientEmailSnapshot).HasMaxLength(254);
            e.Property(x => x.EquipmentDescriptionSnapshot).HasMaxLength(500);
            e.Property(x => x.ProblemDescription).HasMaxLength(4000).IsRequired();
            e.Property(x => x.InitialAssessment).HasMaxLength(4000);
            e.Property(x => x.InternalNotes).HasMaxLength(4000);
            e.Property(x => x.CancellationReason).HasMaxLength(1000);
            e.Property(x => x.Version).IsConcurrencyToken();
            e.HasOne(x => x.Client).WithMany().HasForeignKey(x => x.ClientId)
                .OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Equipment).WithMany().HasForeignKey(x => x.EquipmentId)
                .OnDelete(DeleteBehavior.Restrict);
            e.HasMany(x => x.Items).WithOne(x => x.WorkOrder).HasForeignKey(x => x.WorkOrderId)
                .OnDelete(DeleteBehavior.Restrict);
            e.HasMany(x => x.StatusHistory).WithOne(x => x.WorkOrder).HasForeignKey(x => x.WorkOrderId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        b.Entity<WorkOrderItem>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.ItemType).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.DescriptionSnapshot).HasMaxLength(500).IsRequired();
            e.Property(x => x.Quantity).HasPrecision(12, 3);
            e.Property(x => x.UnitPrice).HasPrecision(12, 2);
            e.Property(x => x.Discount).HasPrecision(12, 2);
            e.Property(x => x.Total).HasPrecision(12, 2);
            e.ToTable(t => t.HasCheckConstraint("CK_WorkOrderItem_Quantity", "\"Quantity\" > 0"));
            e.ToTable(t => t.HasCheckConstraint("CK_WorkOrderItem_Amounts",
                "\"UnitPrice\" >= 0 AND \"Discount\" >= 0 AND \"Total\" >= 0"));
        });

        b.Entity<WorkOrderStatusHistory>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.PreviousStatus).HasConversion<string>().HasMaxLength(30);
            e.Property(x => x.NewStatus).HasConversion<string>().HasMaxLength(30);
            e.Property(x => x.ChangedByUserId).HasMaxLength(450).IsRequired();
            e.Property(x => x.Reason).HasMaxLength(1000);
            e.HasIndex(x => new { x.WorkOrderId, x.ChangedAtUtc });
        });

        b.Entity<HardwareInventory>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.HostName).HasMaxLength(120).IsRequired();
            e.Property(x => x.InventoryJson).HasColumnType("jsonb").IsRequired();
            e.HasIndex(x => new { x.EquipmentId, x.CollectedAtUtc });
            e.HasOne(x => x.Equipment).WithMany().HasForeignKey(x => x.EquipmentId)
                .OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.WorkOrder).WithMany().HasForeignKey(x => x.WorkOrderId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}

