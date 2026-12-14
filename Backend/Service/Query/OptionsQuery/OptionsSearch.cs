using System.Globalization;
using System.Text;

namespace Service.Query.OptionsQuery
{
    /// <summary>Texto en el que se busca una opcion (sintoma).</summary>
    public class OptionsSearchText
    {
        public int Id { get; set; }
        public string? Title { get; set; }
        public string? Description { get; set; }
        /// <summary>Textos de sus diagnosticos y tratamientos.</summary>
        public string? Detail { get; set; }
    }

    /// <summary>
    /// Busqueda por palabras, sin tildes ni mayusculas: "algo de frio o caliente" encuentra
    /// la opcion que menciona ambas. Solo quedan las que coinciden con mas palabras.
    /// </summary>
    public static class OptionsSearch
    {
        private static readonly HashSet<string> StopWords = new()
        {
            "a", "al", "algo", "como", "con", "cuando", "de", "del", "el", "en", "es", "esta", "estan", "estoy",
            "hay", "la", "las", "le", "lo", "los", "me", "mi", "mis", "mucho", "muy", "o", "para", "pero", "poco",
            "por", "que", "se", "si", "siento", "son", "tengo", "un", "una", "unas", "unos", "y"
        };

        // Casi todo habla de dientes: solo cuentan si no se escribio nada mas.
        private static readonly HashSet<string> Generic = new() { "diente", "dientes", "muela", "muelas" };

        // Formas que no comparten raiz: cualquiera del grupo vale por las demas.
        private static readonly string[][] Families =
        {
            new[] { "duel", "dole", "dolor" },
            new[] { "muev", "movi", "move" },
            new[] { "roto", "rota", "rompi", "fractur", "quebr" },
        };

        public static List<int> Rank(IEnumerable<OptionsSearchText> options, string search)
        {
            var typed = Words(search).Where(w => !StopWords.Contains(w)).ToList();
            var specific = typed.Where(w => !Generic.Contains(w)).ToList();
            var terms = (specific.Count > 0 ? specific : typed).Select(Root).Distinct().ToList();
            if (terms.Count == 0) terms = Words(search).Distinct().ToList();
            if (terms.Count == 0) return new List<int>();

            var matches = options.Select(option =>
            {
                var title = Words(option.Title);
                var description = Words(option.Description);
                var detail = Words(option.Detail);
                var words = 0;
                var score = 0;

                foreach (var term in terms)
                {
                    var points = Has(title, term) ? 5 : Has(description, term) ? 3 : Has(detail, term) ? 1 : 0;
                    if (points > 0) words++;
                    score += points;
                }

                return new { option.Id, Words = words, Score = score };
            }).Where(x => x.Words > 0).ToList();

            if (matches.Count == 0) return new List<int>();

            var best = matches.Max(x => x.Words);
            return matches.Where(x => x.Words == best)
                .OrderByDescending(x => x.Score)
                .ThenBy(x => x.Id)
                .Select(x => x.Id)
                .ToList();
        }

        private static bool Has(List<string> words, string term)
        {
            var forms = Families.FirstOrDefault(f => f.Any(term.StartsWith)) ?? new[] { term };
            return words.Any(w => forms.Any(w.StartsWith));
        }

        // "amarillos" y "amarilla" deben encontrar "amarillo".
        private static string Root(string word)
        {
            if (word.Length > 4 && word.EndsWith("s")) word = word[..^1];
            if (word.Length > 4 && "aeo".Contains(word[^1])) word = word[..^1];
            return word;
        }

        private static List<string> Words(string? text)
        {
            var clean = new StringBuilder();
            foreach (var c in (text ?? string.Empty).ToLowerInvariant().Normalize(NormalizationForm.FormD))
            {
                if (CharUnicodeInfo.GetUnicodeCategory(c) == UnicodeCategory.NonSpacingMark) continue;
                clean.Append(char.IsLetterOrDigit(c) ? c : ' ');
            }
            return clean.ToString().Split(' ', StringSplitOptions.RemoveEmptyEntries).ToList();
        }
    }
}
