using MediatR;
using Microsoft.AspNetCore.Http;
using System.Security.Claims;
using PdfSharp.Drawing;
using PdfSharp.Pdf;
using Service.Models.Patient;
using Service.Query.ToothQuery;

namespace Service.Query.PatientQuery
{
    public class GetReportByPatientIdAndDoctorIdQueryHandler
        : IRequestHandler<GetReportByPatientIdAndDoctorIdQuery, byte[]>
    {
        private readonly IPatientQueryRepository _repository;

        private readonly IHttpContextAccessor _httpContextAccessor;
        private readonly IClinicalHistoryToothQueryRepository _teethRepository;

        public GetReportByPatientIdAndDoctorIdQueryHandler(IPatientQueryRepository repository, IHttpContextAccessor httpContextAccessor,
                                                           IClinicalHistoryToothQueryRepository teethRepository)
        {
            _teethRepository = teethRepository;
            _repository = repository;
            _httpContextAccessor = httpContextAccessor;
        }

        public Task<byte[]> Handle(GetReportByPatientIdAndDoctorIdQuery request, CancellationToken cancellationToken)
        {
            // Si quien imprime es un doctor, el reporte siempre es de SUS atenciones.
            int? doctorId = request.DoctorId > 0 ? request.DoctorId : null;
            var userIdStr = _httpContextAccessor.HttpContext?.User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (int.TryParse(userIdStr, out var userId))
            {
                var me = _repository.GetDoctorByAuthUserId(userId);
                if (me != null && me.Id > 0) doctorId = me.Id;
            }

            var records = _repository.GetListClinicalHistoryByPatientId(request.PatientId, doctorId, 500, 0)
                                    ?.ClinicalHistorys.Where(r => r != null).Select(r => r!).ToList();

            if (records == null || records.Count == 0)
                throw new Exception("No existen registros clínicos.");

            var patient = records[0].Patient;
            var doctor = records[0].Doctor;

            var pdf = new PdfDocument();
            pdf.Info.Title = "Historia Clínica";

            var fontTitle = new XFont("Verdana", 11, XFontStyleEx.Bold);
            var fontBold = new XFont("Verdana", 8, XFontStyleEx.Bold);
            var fontNormal = new XFont("Verdana", 8, XFontStyleEx.Regular);
            var fontSmall = new XFont("Verdana", 7, XFontStyleEx.Regular);

            double marginLeft = XUnit.FromMillimeter(15);
            double marginRight = XUnit.FromMillimeter(15);
            double pageW = XUnit.FromMillimeter(216);
            double pageH = XUnit.FromMillimeter(279);
            double usableWidth = pageW - marginLeft - marginRight;
            double bottomLimit = pageH - XUnit.FromCentimeter(2.4);
            double lineH = XUnit.FromCentimeter(0.42);
            double pad = XUnit.FromCentimeter(0.4);
            string printDate = DateTime.Now.ToString("dd/MM/yyyy HH:mm");

            PdfPage page = null!;
            XGraphics gfx = null!;
            double currentY = 0;

            string environment = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") ?? "Production";
            string logoComerce = Environment.GetEnvironmentVariable("LOGO_COMERCE") ?? "";

            void NewPage()
            {
                gfx?.Dispose();
                page = pdf.AddPage();
                page.Width = pageW;
                page.Height = pageH;
                gfx = XGraphics.FromPdfPage(page);

                double hx = marginLeft;
                double hy = XUnit.FromCentimeter(0.4);
                double hh = XUnit.FromCentimeter(3.8);
                gfx.DrawRoundedRectangle(new XSolidBrush(XColor.FromArgb(245, 245, 245)), hx, hy, usableWidth, hh, 10, 10);

                try
                {
                    var imagePath = string.IsNullOrWhiteSpace(logoComerce) ? null : GetImagePath(environment, logoComerce);
                    if (!string.IsNullOrWhiteSpace(imagePath) && File.Exists(imagePath))
                    {
                        using var logo = XImage.FromFile(imagePath);
                        double lw = XUnit.FromCentimeter(1.5);
                        gfx.DrawImage(logo, hx + pad, hy + pad, lw, logo.PixelHeight * lw / logo.PixelWidth);
                    }
                }
                catch (Exception ex) { Console.WriteLine($"[PDF] Error cargando logo: {ex.Message}"); }

                gfx.DrawString($"Fecha impresión: {printDate}", fontSmall, XBrushes.Black,
                    hx + usableWidth - pad, hy + pad, XStringFormats.TopRight);
                gfx.DrawString("HISTORIA CLÍNICA", fontTitle, XBrushes.Black, pageW / 2, hy + XUnit.FromCentimeter(1.4), XStringFormats.Center);

                double dy = hy + XUnit.FromCentimeter(2.4);
                gfx.DrawString("Paciente:", fontBold, XBrushes.Black, hx + pad, dy);
                gfx.DrawString($"{patient?.FirstName} {patient?.LastName}", fontNormal, XBrushes.Black, hx + XUnit.FromCentimeter(2.8), dy);
                dy += XUnit.FromCentimeter(0.5);
                gfx.DrawString("Doctor:", fontBold, XBrushes.Black, hx + pad, dy);
                gfx.DrawString($"{doctor?.FirstName} {doctor?.LastName}", fontNormal, XBrushes.Black, hx + XUnit.FromCentimeter(2.8), dy);

                currentY = hy + hh + XUnit.FromCentimeter(0.6);
            }

            List<string> Wrap(string? text, XFont font, double width)
            {
                var lines = new List<string>();
                var t = string.IsNullOrWhiteSpace(text) ? "-" : text.Replace("\r", "");
                foreach (var para in t.Split('\n'))
                {
                    var cur = "";
                    foreach (var word in para.Split(' ', StringSplitOptions.RemoveEmptyEntries))
                    {
                        var test = cur.Length == 0 ? word : cur + " " + word;
                        if (gfx.MeasureString(test, font).Width > width && cur.Length > 0)
                        {
                            lines.Add(cur);
                            cur = word;
                        }
                        else cur = test;
                    }
                    lines.Add(cur);
                }
                return lines;
            }

            string StatusText(int id) => id switch
            {
                0 => "Pendiente",
                1 => "Confirmada",
                2 => "Atendida",
                3 => "Cancelada",
                _ => "Desconocido"
            };

            NewPage();
            double textW = usableWidth - pad * 2;

            foreach (var item in records)
            {
                var motive = Wrap(item.Motive, fontNormal, textW - XUnit.FromCentimeter(2));
                var diag = Wrap(item.Diagnostic, fontNormal, textW - XUnit.FromCentimeter(2.8));
                var obs = Wrap(item.Observations, fontNormal, textW);
                var teethLines = new List<string>();
                try
                {
                    foreach (var t in _teethRepository.GetByClinicalHistoryId(item.Id))
                    {
                        var cond = t.ConditionId switch { 1 => "Sano", 2 => "Caries", 3 => "Tratado", 4 => "Ausente", _ => "" };
                        var parts = new[] { cond, t.Procedure, t.Surface, t.Notes }.Where(x => !string.IsNullOrWhiteSpace(x));
                        teethLines.AddRange(Wrap($"Pieza {t.ToothCode}: {string.Join(" · ", parts)}", fontNormal, textW));
                    }
                }
                catch (Exception ex) { Console.WriteLine($"[PDF] Dientes no disponibles: {ex.Message}"); }

                double height = pad + lineH * 1.3                      // título + fecha
                              + lineH * (motive.Count + 0.4)
                              + lineH * (diag.Count + 0.4)
                              + lineH * 1.2 + lineH * obs.Count        // observaciones
                              + (teethLines.Count > 0 ? lineH * (1.6 + teethLines.Count) : 0) // dientes
                              + lineH * 1.4                            // costo / pago
                              + pad;

                if (currentY + height > bottomLimit) NewPage();

                gfx.DrawRoundedRectangle(new XPen(XColor.FromArgb(210, 210, 210), 0.8), new XSolidBrush(XColors.White),
                    marginLeft, currentY, usableWidth, height, 10, 10);

                double x = marginLeft + pad;
                double y = currentY + pad;

                gfx.DrawString($"Cita Clínica #{item.Id}", fontBold, XBrushes.Black, x, y);
                gfx.DrawString($"{item.DateQuery:dd/MM/yyyy HH:mm}  ·  {StatusText(item.StatusId)}", fontNormal, XBrushes.Black,
                    marginLeft + usableWidth - pad, y, XStringFormats.TopRight);
                y += lineH * 1.3;

                gfx.DrawString("Motivo:", fontBold, XBrushes.Black, x, y);
                foreach (var l in motive) { gfx.DrawString(l, fontNormal, XBrushes.Black, x + XUnit.FromCentimeter(2), y); y += lineH; }
                y += lineH * 0.4;

                gfx.DrawString("Diagnóstico:", fontBold, XBrushes.Black, x, y);
                foreach (var l in diag) { gfx.DrawString(l, fontNormal, XBrushes.Black, x + XUnit.FromCentimeter(2.8), y); y += lineH; }
                y += lineH * 0.4;

                gfx.DrawString("Observaciones / comentarios:", fontBold, XBrushes.Black, x, y);
                y += lineH * 1.2;
                foreach (var l in obs) { gfx.DrawString(l, fontNormal, XBrushes.Black, x, y); y += lineH; }

                if (teethLines.Count > 0)
                {
                    y += lineH * 0.4;
                    gfx.DrawString("Dientes registrados:", fontBold, XBrushes.Black, x, y);
                    y += lineH * 1.2;
                    foreach (var l in teethLines) { gfx.DrawString(l, fontNormal, XBrushes.Black, x, y); y += lineH; }
                }

                y += lineH * 0.4;
                var cost = item.TotalCost ?? 0;
                gfx.DrawString($"Total: {cost:0.00} Bs.   ·   {(item.WasPaid == true ? "Pagado" : "Por cobrar")}", fontBold, XBrushes.Black, x, y);

                currentY += height + XUnit.FromCentimeter(0.4);
            }

            // Pie de página con numeración en todas las hojas.
            for (int i = 0; i < pdf.PageCount; i++)
            {
                using var g = XGraphics.FromPdfPage(pdf.Pages[i], XGraphicsPdfPageOptions.Append);
                g.DrawLine(XPens.LightGray, marginLeft, pageH - XUnit.FromCentimeter(2), pageW - marginRight, pageH - XUnit.FromCentimeter(2));
                g.DrawString("Documento generado automáticamente por el sistema", fontSmall, XBrushes.Black, marginLeft, pageH - XUnit.FromCentimeter(1.5));
                g.DrawString($"Página {i + 1} de {pdf.PageCount}", fontSmall, XBrushes.Black, pageW - marginRight, pageH - XUnit.FromCentimeter(1.5), XStringFormats.TopRight);
            }
            gfx?.Dispose();

            using var ms = new MemoryStream();
            pdf.Save(ms);
            return Task.FromResult(ms.ToArray());
        }

        private string GetImagePath(string environment, string imageName)
        {
            string baseDirectory = AppDomain.CurrentDomain.BaseDirectory;
            if (environment == "Development")
            {
                string[] pathParts = baseDirectory.Split('\\');
                int backEndIndex = Array.IndexOf(pathParts, "back-end");

                if (backEndIndex != -1)
                {
                    return Path.Combine(string.Join("\\", pathParts.Take(backEndIndex + 1)), "Resources", "assets", "images", imageName);
                }
                throw new Exception("La carpeta 'back-end' no se encontró en la ruta base en el entorno local.");
            }
            return Path.Combine(baseDirectory, "Resources", "assets", "images", imageName);
        }

    }
}
