using PdfSharp.Fonts;

namespace Service.Processes.Reports
{
    /// <summary>
    /// Fuente Roboto incluida en el ensamblado para todos los PDF: la imagen Alpine del servidor no trae fuentes.
    /// </summary>
    public sealed class ReportPdfFonts : IFontResolver
    {
        private const string Regular = "Roboto-Regular.ttf";
        private const string Bold = "Roboto-Bold.ttf";
        private static readonly object Sync = new();

        /// <summary>Debe ejecutarse antes de crear el primer PDF.</summary>
        public static void Configure()
        {
            lock (Sync)
            {
                if (GlobalFontSettings.FontResolver is not ReportPdfFonts)
                    GlobalFontSettings.FontResolver = new ReportPdfFonts();
            }
        }

        public FontResolverInfo ResolveTypeface(string familyName, bool isBold, bool isItalic) => new(isBold ? Bold : Regular);

        public byte[] GetFont(string faceName) => ReadAsset(faceName);

        internal static byte[] ReadAsset(string name)
        {
            var assembly = typeof(ReportPdfFonts).Assembly;
            var resource = assembly.GetManifestResourceNames().Single(n => n.EndsWith("." + name, StringComparison.Ordinal));
            using var stream = assembly.GetManifestResourceStream(resource)!;
            using var output = new MemoryStream();
            stream.CopyTo(output);
            return output.ToArray();
        }
    }
}
