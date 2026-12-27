using MigraDoc.DocumentObjectModel;
using MigraDoc.DocumentObjectModel.Tables;
using MigraDoc.Rendering;
using Service.Models.Patient;
using Service.Notifications;
using System.Globalization;

namespace Service.Processes.Reports
{
    /// <summary>Dibuja el expediente clínico. No consulta datos: recibe todo en el modelo.</summary>
    public class ClinicalRecordPdfRenderer
    {
        private const double ContentWidthCm = 18;
        private const double PhotoWidthCm = 8.6;
        private const double PhotoMaxHeightCm = 8;

        private static readonly CultureInfo Culture = CultureInfo.InvariantCulture;
        private static readonly Color Primary = new(37, 99, 235);
        private static readonly Color Muted = new(100, 116, 139);
        private static readonly Color HeaderFill = new(229, 232, 232);
        private static readonly Color Border = new(203, 213, 225);

        public byte[] Render(ClinicalRecordPdfModel model)
        {
            ReportPdfFonts.Configure();

            var document = new Document();
            document.Info.Title = "Expediente clínico";
            var normal = document.Styles[StyleNames.Normal]!;
            normal.Font.Name = "Roboto";
            normal.Font.Size = 9;

            var section = document.AddSection();
            section.PageSetup.PageFormat = PageFormat.A4;
            section.PageSetup.LeftMargin = section.PageSetup.RightMargin = Unit.FromCentimeter(1.5);
            section.PageSetup.TopMargin = Unit.FromCentimeter(1.5);
            section.PageSetup.BottomMargin = Unit.FromCentimeter(2);

            AddFooter(section);
            AddHeader(section, model);
            AddPeople(section, model);
            AddHistories(section, model);

            // Lo que no pertenece a una atención listada también forma parte del expediente.
            var listed = model.Histories.Select(h => h.Id).ToHashSet();
            var others = model.Photos.Where(p => p.File.ClinicalHistoryId is not int id || !listed.Contains(id)).ToList();
            if (others.Count > 0)
            {
                AddTitle(section, "Otras fotos del paciente");
                AddPhotos(section, others);
            }
            if (model.OmittedPhotos > 0)
                AddNote(section, $"Se incluyen las {model.Photos.Count} fotos más recientes. Hay {model.OmittedPhotos} más en el sistema.");
            AddDocuments(section, model);

            var renderer = new PdfDocumentRenderer { Document = document };
            renderer.RenderDocument();
            using var output = new MemoryStream();
            renderer.PdfDocument.Save(output, false);
            return output.ToArray();
        }

        private static void AddHeader(Section section, ClinicalRecordPdfModel model)
        {
            var table = section.AddTable();
            table.AddColumn(Unit.FromCentimeter(2));
            table.AddColumn(Unit.FromCentimeter(10.5));
            table.AddColumn(Unit.FromCentimeter(ContentWidthCm - 12.5));
            var row = table.AddRow();
            row.VerticalAlignment = VerticalAlignment.Center;

            var logo = row.Cells[0].AddParagraph().AddImage("base64:" + Convert.ToBase64String(ReportPdfFonts.ReadAsset("logo-cristorey.png")));
            logo.Width = Unit.FromCentimeter(1.5);

            var title = row.Cells[1].AddParagraph("EXPEDIENTE CLÍNICO");
            title.Format.Font.Size = 16;
            title.Format.Font.Bold = true;
            title.Format.Font.Color = Primary;
            Mute(row.Cells[1].AddParagraph("Clínica Dental Cristo Rey"));

            var printed = Mute(row.Cells[2].AddParagraph("Impreso: " + FormatDate(model.PrintedAtUtc)));
            printed.Format.Alignment = ParagraphAlignment.Right;
        }

        private static void AddPeople(Section section, ClinicalRecordPdfModel model)
        {
            AddGap(section);
            var table = section.AddTable();
            table.Borders.Color = Border;
            table.Borders.Width = 0.5;
            table.TopPadding = table.BottomPadding = Unit.FromMillimeter(1.5);
            table.AddColumn(Unit.FromCentimeter(ContentWidthCm / 2));
            table.AddColumn(Unit.FromCentimeter(ContentWidthCm / 2));

            var head = AddHeadRow(table, "Paciente", "Doctor");
            head.HeadingFormat = false;
            var row = table.AddRow();
            var patient = model.Patient;
            AddField(row.Cells[0], "Nombre", FullName(patient.FirstName, patient.LastName));
            AddField(row.Cells[0], "CI", patient.Ci);
            AddField(row.Cells[0], "Teléfono", patient.Phone);
            AddField(row.Cells[0], "Dirección", patient.Ubication);
            var doctor = model.Doctor;
            AddField(row.Cells[1], "Nombre", FullName(doctor.FirstName, doctor.LastName));
            AddField(row.Cells[1], "Especialidad", doctor.Specialty);
            AddField(row.Cells[1], "Teléfono", doctor.Phone);
        }

        private static void AddHistories(Section section, ClinicalRecordPdfModel model)
        {
            AddTitle(section, $"Atenciones ({model.Histories.Count})");
            if (model.Histories.Count == 0) AddNote(section, "No hay atenciones registradas.");

            var photos = model.Photos.ToLookup(p => p.File.ClinicalHistoryId);
            foreach (var history in model.Histories)
            {
                AddHistoryHead(section, history);
                AddField(section, "Motivo", history.Motive);
                AddField(section, "Diagnóstico", history.Diagnostic);
                AddField(section, "Observaciones", history.Observations);
                var cost = (history.TotalCost ?? 0).ToString("N2", Culture);
                AddField(section, "Costo", $"{cost} Bs. ({(history.WasPaid == true ? "pagado" : "por cobrar")})");

                var teeth = model.Teeth[history.Id].OrderBy(t => t.ToothCode).ToList();
                if (teeth.Count > 0)
                {
                    AddSubtitle(section, "Odontograma");
                    var table = AddGrid(section, ("Pieza", 1.8), ("Estado", 2.7), ("Procedimiento", 6), ("Notas", 7.5));
                    foreach (var tooth in teeth)
                        AddCells(table, tooth.ToothCode.ToString(Culture), ToothCondition(tooth.ConditionId),
                            Join(tooth.Procedure, tooth.Surface), tooth.Notes);
                }

                var own = photos[history.Id].ToList();
                if (own.Count > 0)
                {
                    AddSubtitle(section, "Fotos");
                    AddPhotos(section, own);
                }
            }
        }

        private static void AddHistoryHead(Section section, ClinicalHistoryModel history)
        {
            var paragraph = section.AddParagraph();
            paragraph.Format.SpaceBefore = Unit.FromMillimeter(5);
            paragraph.Format.SpaceAfter = Unit.FromMillimeter(2);
            paragraph.Format.KeepWithNext = true;
            paragraph.Format.Shading.Color = HeaderFill;
            paragraph.Format.Font.Bold = true;
            paragraph.Format.TabStops.AddTabStop(Unit.FromCentimeter(ContentWidthCm), TabAlignment.Right);
            paragraph.AddText($"Atención N° {history.Id}");
            paragraph.AddTab();
            paragraph.AddText($"{FormatDate(history.DateQuery)} · {Status(history.StatusId)}");
        }

        private static void AddPhotos(Section section, IReadOnlyList<ClinicalRecordPdfPhoto> photos)
        {
            var table = section.AddTable();
            table.TopPadding = table.BottomPadding = Unit.FromMillimeter(1.5);
            table.AddColumn(Unit.FromCentimeter(ContentWidthCm / 2));
            table.AddColumn(Unit.FromCentimeter(ContentWidthCm / 2));
            for (var i = 0; i < photos.Count; i += 2)
            {
                var row = table.AddRow();
                for (var column = 0; column < 2 && i + column < photos.Count; column++)
                {
                    var photo = photos[i + column];
                    var cell = row.Cells[column];
                    cell.Format.Alignment = ParagraphAlignment.Center;
                    if (photo.Image is { } data)
                    {
                        var image = cell.AddParagraph().AddImage("base64:" + Convert.ToBase64String(data.Jpeg));
                        image.LockAspectRatio = true;
                        if (data.Height * PhotoWidthCm > data.Width * PhotoMaxHeightCm) image.Height = Unit.FromCentimeter(PhotoMaxHeightCm);
                        else image.Width = Unit.FromCentimeter(PhotoWidthCm);
                    }
                    else cell.AddParagraph("Foto no disponible");
                    Mute(cell.AddParagraph(FormatDate(photo.File.CreatedAt)));
                }
            }
        }

        private static void AddDocuments(Section section, ClinicalRecordPdfModel model)
        {
            if (model.Documents.Count == 0) return;
            AddTitle(section, "Documentos adjuntos");
            var table = AddGrid(section, ("Archivo", 11), ("Atención", 3), ("Fecha", 4));
            foreach (var file in model.Documents)
                AddCells(table, file.FileName, file.ClinicalHistoryId?.ToString(Culture), FormatDate(file.CreatedAt));
        }

        private static void AddFooter(Section section)
        {
            var paragraph = section.Footers.Primary.AddParagraph();
            Mute(paragraph);
            paragraph.Format.Borders.Top.Color = Border;
            paragraph.Format.Borders.Top.Width = 0.5;
            paragraph.Format.Borders.DistanceFromTop = Unit.FromMillimeter(2);
            paragraph.Format.TabStops.ClearAll();
            paragraph.Format.TabStops.AddTabStop(Unit.FromCentimeter(ContentWidthCm), TabAlignment.Right);
            paragraph.AddText("Documento clínico confidencial");
            paragraph.AddTab();
            paragraph.AddText("Página ");
            paragraph.AddPageField();
            paragraph.AddText(" de ");
            paragraph.AddNumPagesField();
        }

        private static Table AddGrid(Section section, params (string Title, double WidthCm)[] columns)
        {
            var table = section.AddTable();
            table.Borders.Color = Border;
            table.Borders.Width = 0.5;
            table.TopPadding = table.BottomPadding = Unit.FromMillimeter(0.8);
            foreach (var column in columns) table.AddColumn(Unit.FromCentimeter(column.WidthCm));
            AddHeadRow(table, columns.Select(c => c.Title).ToArray());
            return table;
        }

        private static Row AddHeadRow(Table table, params string[] titles)
        {
            var row = table.AddRow();
            row.HeadingFormat = true; // se repite si la tabla sigue en otra hoja
            row.KeepWith = 1;
            row.Shading.Color = HeaderFill;
            row.Format.Font.Bold = true;
            for (var i = 0; i < titles.Length; i++) row.Cells[i].AddParagraph(titles[i]);
            return row;
        }

        private static void AddCells(Table table, params string?[] values)
        {
            var row = table.AddRow();
            for (var i = 0; i < values.Length; i++) AddLines(row.Cells[i].AddParagraph(), values[i]);
        }

        private static void AddField(Section section, string label, string? value) => FillField(section.AddParagraph(), label, value);
        private static void AddField(Cell cell, string label, string? value) => FillField(cell.AddParagraph(), label, value);

        private static void FillField(Paragraph paragraph, string label, string? value)
        {
            paragraph.Format.SpaceAfter = Unit.FromMillimeter(1);
            paragraph.AddFormattedText(label + ": ", TextFormat.Bold);
            AddLines(paragraph, value);
        }

        private static void AddLines(Paragraph paragraph, string? value)
        {
            var lines = string.IsNullOrWhiteSpace(value) ? new[] { "—" } : value.Trim().Replace("\r", "").Split('\n');
            for (var i = 0; i < lines.Length; i++)
            {
                if (i > 0) paragraph.AddLineBreak();
                paragraph.AddText(lines[i]);
            }
        }

        private static void AddTitle(Section section, string text)
        {
            var paragraph = section.AddParagraph(text);
            paragraph.Format.SpaceBefore = Unit.FromMillimeter(6);
            paragraph.Format.SpaceAfter = Unit.FromMillimeter(2);
            paragraph.Format.KeepWithNext = true;
            paragraph.Format.Font.Size = 12;
            paragraph.Format.Font.Bold = true;
            paragraph.Format.Font.Color = Primary;
        }

        private static void AddSubtitle(Section section, string text)
        {
            var paragraph = section.AddParagraph(text);
            paragraph.Format.SpaceBefore = Unit.FromMillimeter(2);
            paragraph.Format.SpaceAfter = Unit.FromMillimeter(1);
            paragraph.Format.KeepWithNext = true;
            paragraph.Format.Font.Bold = true;
        }

        private static void AddNote(Section section, string text) => Mute(section.AddParagraph(text));
        private static void AddGap(Section section) => section.AddParagraph().Format.Font.Size = 4;

        private static Paragraph Mute(Paragraph paragraph)
        {
            paragraph.Format.Font.Size = 8;
            paragraph.Format.Font.Color = Muted;
            return paragraph;
        }

        private static string FormatDate(DateTime utc) => BoliviaTime.FromUtc(utc).ToString("dd/MM/yyyy HH:mm", Culture);
        private static string FullName(string? first, string? last) => $"{first} {last}".Trim();
        private static string Join(params string?[] parts) => string.Join(" · ", parts.Where(p => !string.IsNullOrWhiteSpace(p)));

        private static string Status(int id) => id switch { 1 => "Pendiente", 2 => "Aceptada", 3 => "Cancelada", _ => "—" };
        private static string ToothCondition(int id) => id switch { 1 => "Sano", 2 => "Caries", 3 => "Tratado", 4 => "Ausente", _ => "—" };
    }
}
