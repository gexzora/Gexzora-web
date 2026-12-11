import { NextRequest, NextResponse } from "next/server";

const NT8_CODE = `// GEXZORA Dealer Walls Indicator for NinjaTrader 8
// Paste inside Documents\\NinjaTrader 8\\bin\\Custom\\Indicators\\GexzoraDealerWalls.cs
// Compile (F5) in NinjaScript Editor, then add to your ES / NQ chart.

#region Using declarations
using System;
using System.Net.Http;
using System.Text.RegularExpressions;
using System.Windows.Media;
using NinjaTrader.Gui;
using NinjaTrader.NinjaScript.DrawingTools;
#endregion

namespace NinjaTrader.NinjaScript.Indicators
{
    public class GexzoraDealerWalls : Indicator
    {
        private static readonly HttpClient http = new HttpClient();
        private DateTime lastFetch = DateTime.MinValue;
        private double callWall, zeroGamma, putWall;

        [NinjaScriptProperty]
        public string ApiEndpoint { get; set; }

        [NinjaScriptProperty]
        public string TickerSymbol { get; set; }

        [NinjaScriptProperty]
        public double FuturesBasis { get; set; }

        [NinjaScriptProperty]
        public int PollSeconds { get; set; }

        protected override void OnStateChange()
        {
            if (State == State.SetDefaults)
            {
                Description = "Plots GEXZORA Call Wall, Zero Gamma Flip, and Put Wall directly on NT8 charts.";
                Name = "GexzoraDealerWalls";
                IsOverlay = true;
                ApiEndpoint = "http://localhost:3050/api/gex";
                TickerSymbol = "SPX";
                FuturesBasis = 6.14;
                PollSeconds = 5;
            }
        }

        protected override void OnBarUpdate()
        {
            if (CurrentBar < 1 || State == State.Historical) return;

            if ((DateTime.Now - lastFetch).TotalSeconds >= PollSeconds)
            {
                lastFetch = DateTime.Now;
                FetchLevelsAsync();
            }

            if (callWall > 0) Draw.HorizontalLine(this, "GZ_CW", callWall + FuturesBasis, Brushes.LimeGreen, DashStyleHelper.Dash, 2);
            if (zeroGamma > 0) Draw.HorizontalLine(this, "GZ_ZG", zeroGamma + FuturesBasis, Brushes.DeepSkyBlue, DashStyleHelper.Dot, 2);
            if (putWall > 0) Draw.HorizontalLine(this, "GZ_PW", putWall + FuturesBasis, Brushes.Crimson, DashStyleHelper.Dash, 2);
        }

        private async void FetchLevelsAsync()
        {
            try
            {
                string json = await http.GetStringAsync($"{ApiEndpoint}?ticker={TickerSymbol}&pkg=classic&category=zero");
                callWall = ExtractDouble(json, "callWall", callWall);
                zeroGamma = ExtractDouble(json, "zeroGamma", zeroGamma);
                putWall = ExtractDouble(json, "putWall", putWall);
            }
            catch { }
        }

        private double ExtractDouble(string json, string key, double fallback)
        {
            var m = Regex.Match(json, $"\\"{key}\\"\\\\s*:\\\\s*(-?[0-9]+(\\\\.[0-9]+)?)");
            return m.Success && double.TryParse(m.Groups[1].Value, out double v) ? v : fallback;
        }
    }
}
`;

const ATAS_CODE = `// GEXZORA Gamma Levels Custom Indicator for ATAS
// Compile into a .NET Class Library referencing ATAS.Indicators.dll
// Place compiled .dll inside Documents\\ATAS\\Indicators\\

using System;
using System.ComponentModel;
using System.Drawing;
using System.Net.Http;
using System.Text.RegularExpressions;
using ATAS.Indicators;
using ATAS.Indicators.Drawing;

namespace Gexzora.ATAS
{
    [DisplayName("GEXZORA Gamma Levels")]
    public class GexzoraAtasLevels : Indicator
    {
        private static readonly HttpClient _http = new HttpClient();
        private DateTime _lastPoll = DateTime.MinValue;
        private decimal _callWall, _zeroGamma, _putWall;

        [DisplayName("GEXZORA API Endpoint")]
        public string ApiEndpoint { get; set; } = "http://localhost:3050/api/gex";

        [DisplayName("Source Symbol (SPX/NDX)")]
        public string SourceTicker { get; set; } = "SPX";

        [DisplayName("Futures Basis Offset")]
        public decimal BasisOffset { get; set; } = 6.14m;

        public GexzoraAtasLevels()
        {
            Panel = IndicatorDataProvider.NewPanel;
            DenyToChangePanel = true;
        }

        protected override void OnCalculate(int bar, decimal value)
        {
            if (bar != CurrentBar - 1) return;

            if ((DateTime.UtcNow - _lastPoll).TotalSeconds >= 5)
            {
                _lastPoll = DateTime.UtcNow;
                _ = PollLevelsAsync();
            }

            if (_callWall > 0)
                HorizontalLinesTillTouch.Add(new LineTillTouch(bar, _callWall + BasisOffset, new Pen(Color.LimeGreen, 2)));
            if (_zeroGamma > 0)
                HorizontalLinesTillTouch.Add(new LineTillTouch(bar, _zeroGamma + BasisOffset, new Pen(Color.DeepSkyBlue, 2)));
            if (_putWall > 0)
                HorizontalLinesTillTouch.Add(new LineTillTouch(bar, _putWall + BasisOffset, new Pen(Color.Crimson, 2)));
        }

        private async System.Threading.Tasks.Task PollLevelsAsync()
        {
            try
            {
                var json = await _http.GetStringAsync($"{ApiEndpoint}?ticker={SourceTicker}&pkg=classic&category=zero");
                _callWall = ParseDecimal(json, "callWall", _callWall);
                _zeroGamma = ParseDecimal(json, "zeroGamma", _zeroGamma);
                _putWall = ParseDecimal(json, "putWall", _putWall);
            }
            catch { }
        }

        private decimal ParseDecimal(string json, string key, decimal fallback)
        {
            var m = Regex.Match(json, $"\\"{key}\\"\\\\s*:\\\\s*(-?[0-9]+(\\\\.[0-9]+)?)");
            return m.Success && decimal.TryParse(m.Groups[1].Value, out var val) ? val : fallback;
        }
    }
}
`;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const platform = searchParams.get("platform") === "atas" ? "atas" : "nt8";

  const content = platform === "atas" ? ATAS_CODE : NT8_CODE;
  const filename =
    platform === "atas" ? "GexzoraAtasLevels.cs" : "GexzoraDealerWalls.cs";

  return new NextResponse(content, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
