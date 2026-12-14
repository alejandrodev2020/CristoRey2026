namespace Service.Notifications
{
    /// <summary>Las citas se guardan en UTC; los mensajes al usuario van en hora de Bolivia.</summary>
    public static class BoliviaTime
    {
        public static DateTime FromUtc(DateTime utc) => TimeZoneInfo.ConvertTimeFromUtc(
            DateTime.SpecifyKind(utc, DateTimeKind.Utc),
            TimeZoneInfo.FindSystemTimeZoneById("America/La_Paz"));
    }
}
