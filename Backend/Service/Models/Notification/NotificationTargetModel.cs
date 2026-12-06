namespace Service.Models.Notification
{
    /// <summary>Destinatario potencial de una notificación (una fila por dispositivo).</summary>
    public class NotificationTargetModel
    {
        public int UserId { get; set; }
        public string FullName { get; set; } = string.Empty;
        public int? RoleId { get; set; }
        public string? Token { get; set; }
    }

    /// <summary>Usuario destinatario agrupado, para mostrar en la web.</summary>
    public class NotificationUserModel
    {
        public int UserId { get; set; }
        public string FullName { get; set; } = string.Empty;
        public int? RoleId { get; set; }
        public int Devices { get; set; }
    }

    public class SendNotificationResultModel
    {
        public int Users { get; set; }
        public int Devices { get; set; }
        public int Sent { get; set; }
        public int Failed { get; set; }
    }
}
