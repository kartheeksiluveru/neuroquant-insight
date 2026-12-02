import { useEffect, useState, useSyncExternalStore } from "react";
import { createFileRoute } from "@tanstack/react-router";
import capturedCSS from "../styles/site.css?raw";
import { NewsWire } from "@/components/news-wire";
import { newsQueryOptions } from "@/lib/news-query";

export const Route = createFileRoute("/")({
  loader: async ({ context }) => ({
    news: await context.queryClient.ensureQueryData(newsQueryOptions),
  }),
  head: () => ({
    meta: [
      { title: "NeuroQuant — Adaptive Market Intelligence" },
      { name: "description", content: "Live price action, informed flow, and hidden catalysts—calibrated continuously by the ASI engine." },
      { property: "og:title", content: "NeuroQuant — Adaptive Market Intelligence" },
      { property: "og:description", content: "Live price action, informed flow, and hidden catalysts—calibrated continuously by the ASI engine." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  staticData: { importedDocument: { html: { "lang": "en" }, body: { "className": "\x61ntialiased", "data-site-import-popup-incomplete": "document-menu-ownership", "data-site-import-responsive-incomplete": "class-range-budget" } } },
  component: Index,
});

function Index() {
  const { news } = Route.useLoaderData();
  const importedViewportWidth = useSyncExternalStore(subscribeMobile, () => window.innerWidth, () => 1440);
  const isMobile = importedViewportWidth <= 767;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeInterval, setActiveInterval] = useState<"5s" | "1m" | "1h">("1m");

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);
  return (
    <>
      <style>{capturedCSS}</style>
      <div hidden />
      <main className="app-shell isolate [overflow:hidden]">
        <div className="ambient ambient-lime right-[5%] [z-index:-1]" />
        <div className="ambient ambient-green left-[-220px] [z-index:-1]" />
        <div className={"\x67rid-texture [mask-image:linear-gradient(rgb(0,0,0)_0px,rgba(0,0,0,0)_70%)] [z-index:-1]"} />
        <header className="topbar items-center gap-[20px] justify-between [z-index:5]">
          <a className="brand items-center gap-[10px]" aria-label="NeuroQuant home" href="#home">
            <svg className="brand-mark" viewBox="0 0 40 40" fill="none" aria-hidden="true">
              <path d="M19.5 3.4a16.6 16.6 0 0 1 11.7 4.8M35.2 19.5a15.8 15.8 0 0 1-4.7 11.7M19.5 36.6a16.6 16.6 0 0 1-11.7-4.8M3.4 20.5A16.1 16.1 0 0 1 8.2 8.3" stroke="currentColor" strokeOpacity=".58" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M9.5 27.6 16 21l4.2 3.2 10.5-11" stroke="var(--lime)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M25.8 13.2h5.1v5.1" stroke="var(--lime)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M10.1 28.6v-4.2m5.7-1v-5m5.6 3.5v-4.5" stroke="var(--lime)" strokeOpacity=".7" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <span className="brand-name">NEURO<span>QUANT</span></span>
          </a>
          <nav
            className="nav-links gap-[5px] [@media(max-width:740px)]:flex-col [@media(max-width:740px)]:left-[14px] [@media(max-width:740px)]:right-[14px]"
            style={mobileMenuOpen && isMobile ? { display: "flex" } : undefined}
            aria-label="Main navigation"
          >
            <a href="#home" onClick={() => setMobileMenuOpen(false)}>TRADING</a>
            <a href="#anomalies" onClick={() => setMobileMenuOpen(false)}>ANOMALY RADAR</a>
            <a href="#boardroom" onClick={() => setMobileMenuOpen(false)}>BOARDROOM</a>
            <a href="#news-wire" onClick={() => setMobileMenuOpen(false)}>NEWS WIRE</a>
            <a href="#methodology" onClick={() => setMobileMenuOpen(false)}>METHODOLOGY</a>
            <a href="#watchlist" onClick={() => setMobileMenuOpen(false)}>WATCHLIST</a>
          </nav>
          <div className={"\x74op-actions items-center"}>
            <span className="core-status whitespace-nowrap"><i /> ASI CORE: ONLINE</span>
            <button className="nav-cta search-cta gap-[9px] place-items-center" aria-label="Search assets">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m21 21-4.34-4.34" />
                <circle cx="11" cy="11" r="8" />
              </svg>
            </button>
            <button className="nav-cta profile-cta gap-[9px] place-items-center">NQ <span className="profile-online [right:0px]" /></button>
            <button
              className="menu-toggle [@media(max-width:740px)]:place-items-center"
              aria-label="Toggle navigation"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 5h16" />
                <path d="M4 12h16" />
                <path d="M4 19h16" />
              </svg>
            </button>
          </div>
        </header>
        <section className="hero terminal-hero items-center" id="home">
          <div className="terminal-intro items-end gap-[25px] justify-between">
            <div>
              <div className="eyebrow items-center gap-[9px]"><span className="live-dot" /> NEUROQUANT · ADAPTIVE MARKET INTELLIGENCE</div>
              <h1>Read the market<br /><em>beneath the move.</em></h1>
            </div>
            <p>Live price action, informed flow, and hidden catalysts—calibrated continuously by the ASI engine.</p>
          </div>
          <div className="terminal-layout items-stretch">
            <aside className="tool-rail items-center flex-col [@media(max-width:740px)]:[grid-area:1/1/3]" aria-label="Terminal tools">
              <a aria-label="Trades" href="#watchlist">
                <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 3v16a2 2 0 0 0 2 2h16" />
                  <path d="m19 9-5 5-4-4-3 3" />
                </svg>
              </a>
              <a aria-label="Market" href="#anomalies">
                <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />
                </svg>
              </a>
              <a className="rail-active" aria-label="ASI Radar" href="#featured">
                <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="22" x2="18" y1="12" y2="12" />
                  <line x1="6" x2="2" y1="12" y2="12" />
                  <line x1="12" x2="12" y1="6" y2="2" />
                  <line x1="12" x2="12" y1="22" y2="18" />
                </svg>
                <i>4</i>
              </a>
              <a aria-label="Help" href="#methodology">
                <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                  <path d="M12 17h.01" />
                </svg>
              </a>
              <span className="rail-bottom">NQ<br />01</span>
            </aside>
            <div className="[min-width:0px] [@media(max-width:740px)]:[grid-column:2]">
              <div className="trading-terminal glass flex-col [backdrop-filter:blur(16px)] [overflow:hidden]">
                <div className="terminal-topline items-center justify-between">
                  <div className="symbol-select items-center">
                    <button aria-label="Switch chart asset">AAPL{" "}<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></button>
                    <span>/ NEUROQUANT FEED</span>
                  </div>
                  <div className="intervals" aria-label="Chart interval">
                    {(["5s", "1m", "1h"] as const).map((iv) => (
                      <button
                        key={iv}
                        className={activeInterval === iv ? "interval-active" : ""}
                        onClick={() => setActiveInterval(iv)}
                      >
                        {iv}
                      </button>
                    ))}
                  </div>
                  <div className="terminal-live whitespace-nowrap"><i /> STREAMING</div>
                </div>
                <div className="terminal-instrument items-center justify-between">
                  <div>
                    <strong>Apple Inc.</strong>
                    <span> NASDAQ · USD</span>
                  </div>
                  <b className="terminal-price">277.7019<small> +1.28%</small></b>
                </div>
                <div className="candlestick-chart">
                  <svg viewBox="0 0 700 340" preserveAspectRatio="none" role="img" aria-label="AAPL live simulated candlestick chart with price 277.7019">
                    <defs>
                      <filter id="candleGlow">
                        <feGaussianBlur stdDeviation="2.5" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>
                    <g>
                      <line x1="0" x2="700" y1="42" y2="42" stroke="rgba(255,255,255,.075)" strokeDasharray="3 5" />
                      <text x="3" y="37" fill="rgba(255,255,255,.24)" fontSize="8">278.13</text>
                    </g>
                    <g>
                      <line x1="0" x2="700" y1="100" y2="100" stroke="rgba(255,255,255,.075)" strokeDasharray="3 5" />
                      <text x="3" y="95" fill="rgba(255,255,255,.24)" fontSize="8">278.03</text>
                    </g>
                    <g>
                      <line x1="0" x2="700" y1="158" y2="158" stroke="rgba(255,255,255,.075)" strokeDasharray="3 5" />
                      <text x="3" y="153" fill="rgba(255,255,255,.24)" fontSize="8">277.93</text>
                    </g>
                    <g>
                      <line x1="0" x2="700" y1="216" y2="216" stroke="rgba(255,255,255,.075)" strokeDasharray="3 5" />
                      <text x="3" y="211" fill="rgba(255,255,255,.24)" fontSize="8">277.83</text>
                    </g>
                    <g>
                      <line x1="0" x2="700" y1="274" y2="274" stroke="rgba(255,255,255,.075)" strokeDasharray="3 5" />
                      <text x="3" y="269" fill="rgba(255,255,255,.24)" fontSize="8">277.73</text>
                    </g>
                    <line x1="120" x2="120" y1="16" y2="300" stroke="rgba(255,255,255,.035)" />
                    <line x1="240" x2="240" y1="16" y2="300" stroke="rgba(255,255,255,.035)" />
                    <line x1="360" x2="360" y1="16" y2="300" stroke="rgba(255,255,255,.035)" />
                    <line x1="480" x2="480" y1="16" y2="300" stroke="rgba(255,255,255,.035)" />
                    <line x1="600" x2="600" y1="16" y2="300" stroke="rgba(255,255,255,.035)" />
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="19" x2="19" y1="147" y2="176.41179110101302" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "12.830298819611983" : "12.411791101013023"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "16" : "16"} y={isMobile ? "151" : "151"} rx="1" data-site-import-responsive="107" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="29.2" x2="29.2" y1="134.9777718353959" y2="163.66091954840806" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "7.963686234946181" : "6.115369859347936"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "26.2" : "26.2"} y={isMobile ? "152.33601343844526" : "146.22064357909733"} rx="1" data-site-import-responsive="110" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="39.4" x2="39.4" y1="126.85698095599884" y2="152.4189590573326" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "9.533383684899121" : "4.650914106679522"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "36.4" : "36.4"} y={isMobile ? "135.96240881248448" : "140.84487839070408"} rx="1" data-site-import-responsive="113" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="49.599999999999994" x2="49.599999999999994" y1="124.08558240891985" y2="152.9515519304421" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "2" : "11.768860472594412"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "46.599999999999994" : "46.599999999999994"} y={isMobile ? "133.85384964358195" : "127.77946529787349"} rx="1" data-site-import-responsive="116" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="59.8" x2="59.8" y1="127.21265312708027" y2="145.990659368367" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "11.549986396091214" : "2.694387578769863"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "56.8" : "56.8"} y={isMobile ? "132.19513906453136" : "132.19513906453136"} rx="1" data-site-import-responsive="119" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="70" x2="70" y1="113.40628358629401" y2="151.85901199109463" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "3.8520503492488842" : "13.575259508079156"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "67" : "67"} y={isMobile ? "135.01474528938624" : "125.29153613055597"} rx="1" data-site-import-responsive="122" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="80.19999999999999" x2="80.19999999999999" y1="125.55164624448" y2="152.87488840091913" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "13.83445835831455" : "2"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "77.19999999999999" : "77.19999999999999"} y={isMobile ? "127.50442043383967" : "139.4428988524237"} rx="1" data-site-import-responsive="125" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="90.39999999999999" x2="90.39999999999999" y1="122.46189329012483" y2="148.24639689420243" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "2.8172269928948594" : "8.755174415033707"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "87.39999999999999" : "87.39999999999999"} y={isMobile ? "132.216647092077" : "128.56649539273775"} rx="1" data-site-import-responsive="128" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="100.6" x2="100.6" y1="109.05130965544818" y2="128.44215248571254" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "6.591606992650782" : "7.229580795036668"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "97.6" : "97.6"} y={isMobile ? "122.23635560149029" : "115.00677480645362"} rx="1" data-site-import-responsive="131" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="110.8" x2="110.8" y1="100.98450784866117" y2="136.88577721582624" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "11.029112416201173" : "12.584858735817491"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "107.8" : "107.8"} y={isMobile ? "114.99158828484967" : "113.43584196523335"} rx="1" data-site-import-responsive="134" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="121" x2="121" y1="127.76155102038632" y2="160.8694858440852" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "7.874301098735657" : "6.440157842039071"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "118" : "118"} y={isMobile ? "133.58614803010153" : "141.46044912883718"} rx="1" data-site-import-responsive="137" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="131.2" x2="131.2" y1="143.5900419256247" y2="172.2233392135302" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "10.95865654276517" : "7.975803234341015"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "128.2" : "128.2"} y={isMobile ? "152.51345790332357" : "152.51345790332357"} rx="1" data-site-import-responsive="140" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="141.39999999999998" x2="141.39999999999998" y1="135.34805832322937" y2="158.73410682856513" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "4.512498118855774" : "8.856205416693683"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "138.39999999999998" : "138.39999999999998"} y={isMobile ? "151.11378664558796" : "142.25758122889428"} rx="1" data-site-import-responsive="143" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="151.6" x2="151.6" y1="130.9649712060255" y2="152.1373439819992" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "9.617244903957925" : "2.395656960514202"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "148.6" : "148.6"} y={isMobile ? "136.679022208467" : "143.9006101519107"} rx="1" data-site-import-responsive="146" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="161.79999999999998" x2="161.79999999999998" y1="134.7220469276808" y2="173.29447864868484" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "3.4635927735133123" : "14.542590740058472"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "158.79999999999998" : "158.79999999999998"} y={isMobile ? "148.1347421232368" : "145.14462708808335"} rx="1" data-site-import-responsive="149" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="172" x2="172" y1="143.42924854473563" y2="168.37287810839283" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "14.703502775074924" : "3.9691634060923775"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "169" : "169"} y={isMobile ? "151.47368677322703" : "151.47368677322703"} rx="1" data-site-import-responsive="152" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="182.2" x2="182.2" y1="126.88556526922746" y2="156.1247545761838" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "2" : "9.48499284048458"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "179.2" : "179.2"} y={isMobile ? "142.39651819838153" : "134.72099282335355"} rx="1" data-site-import-responsive="155" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="192.39999999999998" x2="192.39999999999998" y1="114.2598912775423" y2="139.8891177583485" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "8.83202939362532" : "4.335942762754215"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "189.39999999999998" : "189.39999999999998"} y={isMobile ? "118.76134268894816" : "127.59337208257348"} rx="1" data-site-import-responsive="158" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="202.6" x2="202.6" y1="104.48580762990943" y2="134.41949615822807" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "7.924667524792966" : "11.425102959065029"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "199.6" : "199.6"} y={isMobile ? "117.52122085389176" : "117.52122085389176"} rx="1" data-site-import-responsive="161" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="212.79999999999998" x2="212.79999999999998" y1="109.22312843495081" y2="133.93718407958494" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "7.047873672326276" : "7.229960549095281"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "209.79999999999998" : "209.79999999999998"} y={isMobile ? "123.57941469702952" : "116.34945414793424"} rx="1" data-site-import-responsive="164" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="223" x2="223" y1="116.19161497680633" y2="148.91487926985195" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "12.149865522255396" : "11.123313708551152"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "220" : "220"} y={isMobile ? "123.88928302708678" : "124.91583484079102"} rx="1" data-site-import-responsive="167" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="233.2" x2="233.2" y1="126.13048709806228" y2="158.2708300153368" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "7.542781436387486" : "6.409570159451135"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "230.2" : "230.2"} y={isMobile ? "132.22871576093212" : "139.7714971973196"} rx="1" data-site-import-responsive="170" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="243.39999999999998" x2="243.39999999999998" y1="122.38348038904185" y2="146.42536170898876" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "8.629082336845102" : "3.1787420987816972"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "240.39999999999998" : "240.39999999999998"} y={isMobile ? "134.95418323607697" : "134.95418323607697"} rx="1" data-site-import-responsive="173" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="253.6" x2="253.6" y1="114.84960909364125" y2="139.94873980793412" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "2" : "13.818448773330829"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "250.6" : "250.6"} y={isMobile ? "133.2518162706106" : "121.02757135903548"} rx="1" data-site-import-responsive="176" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="263.79999999999995" x2="263.79999999999995" y1="130.85046053479712" y2="155.02684282591878" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "13.847894875082773" : "4.5216866326261425"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "260.79999999999995" : "260.79999999999995"} y={isMobile ? "131.09155200134086" : "140.4177602437975"} rx="1" data-site-import-responsive="179" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="274" x2="274" y1="141.08134494901824" y2="178.9894601635579" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "2" : "11.246782933518517"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "271" : "271"} y={isMobile ? "154.93659606466943" : "150.29267132188147"} rx="1" data-site-import-responsive="182" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="284.2" x2="284.2" y1="142.59301152520302" y2="167.46423731994992" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "11.663114884893446" : "2"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "281.2" : "281.2"} y={isMobile ? "155.21747377321248" : "154.61607221737756"} rx="1" data-site-import-responsive="185" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="294.4" x2="294.4" y1="137.41948042551707" y2="161.1271908877647" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "4.502937465239199" : "9.881540818047512"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "291.4" : "291.4"} y={isMobile ? "148.0066082121364" : "142.6280048593281"} rx="1" data-site-import-responsive="188" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="304.59999999999997" x2="304.59999999999997" y1="150.13408617082735" y2="172.64784411221902" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "6.542988917546836" : "7.426889023566105"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "301.59999999999997" : "301.59999999999997"} y={isMobile ? "153.94760653886186" : "160.4905954564087"} rx="1" data-site-import-responsive="191" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="314.79999999999995" x2="314.79999999999995" y1="164.65632702237212" y2="201.5016755866023" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "12.115466641239294" : "13.06472459652781"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "311.79999999999995" : "311.79999999999995"} y={isMobile ? "178.6304578390863" : "178.6304578390863"} rx="1" data-site-import-responsive="194" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="325" x2="325" y1="174.16504283021146" y2="203.47800428413183" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "9.076877599981628" : "5.193975866689982"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "322" : "322"} y={isMobile ? "190.7568045476804" : "185.5628286809904"} rx="1" data-site-import-responsive="197" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="335.2" x2="335.2" y1="176.6857927232564" y2="198.6687714569284" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "8.94160198168214" : "5.366086035027394"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "332.2" : "332.2"} y={isMobile ? "177.33766946273684" : "180.9131854093916"} rx="1" data-site-import-responsive="200" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="345.4" x2="345.4" y1="162.65935421306042" y2="194.20032128762892" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "2" : "11.521888117047865"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "342.4" : "342.4"} y={isMobile ? "172.1282683054226" : "166.33545087470935"} rx="1" data-site-import-responsive="203" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="355.59999999999997" x2="355.59999999999997" y1="153.59650467711856" y2="176.02152976412222" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "11.812634630199597" : "4.071789901266641"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "352.59999999999997" : "352.59999999999997"} y={isMobile ? "167.59300357659166" : "167.59300357659166"} rx="1" data-site-import-responsive="206" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="365.79999999999995" x2="365.79999999999995" y1="144.27497608640957" y2="177.6425952914375" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "2.4683008666173123" : "13.151143737464423"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "362.79999999999995" : "362.79999999999995"} y={isMobile ? "165.65874756036865" : "154.97590468952154"} rx="1" data-site-import-responsive="209" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="376" x2="376" y1="156.27984325868" y2="176.53282415745386" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "14.003797923218855" : "2.8758082885198633"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "373" : "373"} y={isMobile ? "149.90779298111957" : "161.03578261581856"} rx="1" data-site-import-responsive="212" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="386.2" x2="386.2" y1="140.2060072384758" y2="173.4621806947562" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "2" : "8.99508168416611"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "383.2" : "383.2"} y={isMobile ? "151.949373845895" : "147.21174606925572"} rx="1" data-site-import-responsive="215" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="396.4" x2="396.4" y1="124.29944851873941" y2="153.68062971860812" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "7.180952901769842" : "6.215489504314547"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "393.4" : "393.4"} y={isMobile ? "144.4370769490882" : "138.22158744477366"} rx="1" data-site-import-responsive="218" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="406.59999999999997" x2="406.59999999999997" y1="128.03931963424031" y2="155.29513782158983" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "10.392053887761506" : "13.299082206432672"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "403.59999999999997" : "403.59999999999997"} y={isMobile ? "140.8855798275526" : "137.97855150888142"} rx="1" data-site-import-responsive="221" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="416.79999999999995" x2="416.79999999999995" y1="158.5477954398171" y2="178.7592532673157" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "9.053715733710362" : "5.264440702950537"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "413.79999999999995" : "413.79999999999995"} y={isMobile ? "155.2260364911368" : "164.27975222484716"} rx="1" data-site-import-responsive="224" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="427" x2="427" y1="154.8964054949735" y2="188.24044003698964" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "10.142828713814623" : "8.51008506160477"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "424" : "424"} y={isMobile ? "167.22400034805133" : "167.22400034805133"} rx="1" data-site-import-responsive="227" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="437.2" x2="437.2" y1="135.73701160192218" y2="170.58661433125928" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "5.3338571020731536" : "8.466615099139915"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "434.2" : "434.2"} y={isMobile ? "157.95539711894043" : "149.4887820198005"} rx="1" data-site-import-responsive="230" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="447.4" x2="447.4" y1="137.9001906525459" y2="160.18533445874556" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "9.630285543579703" : "3.621908955584047"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "444.4" : "444.4"} y={isMobile ? "141.01188005473705" : "147.0202566427327"} rx="1" data-site-import-responsive="233" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="457.59999999999997" x2="457.59999999999997" y1="148.4734583059939" y2="173.68151980823524" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "2.2296995371017374" : "14.125131816077328"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "454.59999999999997" : "454.59999999999997"} y={isMobile ? "155.16467377018557" : "151.11590601700553"} rx="1" data-site-import-responsive="236" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="467.79999999999995" x2="467.79999999999995" y1="150.96510762603222" y2="177.84065068880358" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "14.918735997850575" : "5.138746054427713"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "464.79999999999995" : "464.79999999999995"} y={isMobile ? "163.79635130681032" : "163.79635130681032"} rx="1" data-site-import-responsive="239" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="477.99999999999994" x2="477.99999999999994" y1="141.1559247814894" y2="176.38507131942328" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "2" : "9.365342079700497"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "474.99999999999994" : "474.99999999999994"} y={isMobile ? "163.4375162100746" : "154.64296667512082"} rx="1" data-site-import-responsive="242" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="488.2" x2="488.2" y1="149.19046374114222" y2="173.6218079964586" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "9.118217958670499" : "3.4502070498337503"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "485.2" : "485.2"} y={isMobile ? "148.32360313970645" : "157.44182109837695"} rx="1" data-site-import-responsive="245" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="498.4" x2="498.4" y1="148.80426283827896" y2="178.3601369714283" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "7.288689363926778" : "12.098243775790962"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "495.4" : "495.4"} y={isMobile ? "156.42869626044788" : "156.42869626044788"} rx="1" data-site-import-responsive="248" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="508.59999999999997" x2="508.59999999999997" y1="144.32032595595396" y2="168.28374772058976" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "8.144626286983282" : "5.948735287760883"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "505.59999999999997" : "505.59999999999997"} y={isMobile ? "163.51850093079642" : "157.56976564303554"} rx="1" data-site-import-responsive="251" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="518.8" x2="518.8" y1="140.5991926110649" y2="173.92493861082338" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "11.266613100003184" : "11.60766989937494"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "515.8" : "515.8"} y={isMobile ? "154.0707643281166" : "153.72970752874485"} rx="1" data-site-import-responsive="254" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="529" x2="529" y1="143.6978223569409" y2="169.02671045905322" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "8.446803294832222" : "5.754695113387356"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "526" : "526"} y={isMobile ? "142.59253083059286" : "151.03933412542509"} rx="1" data-site-import-responsive="257" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444">
                      <line x1="539.1999999999999" x2="539.1999999999999" y1="120.24337443376677" y2="145.71439681219965" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "8.29692623835669" : "4.135199128127454"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "536.1999999999999" : "536.1999999999999"} y={isMobile ? "128.7659550953274" : "128.7659550953274"} rx="1" data-site-import-responsive="260" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="549.4" x2="549.4" y1="88.7056573270702" y2="125.85576251679595" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "2" : "13.458833530754205"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "546.4" : "546.4"} y={isMobile ? "115.1657582120222" : "102.28379365364225"} rx="1" data-site-import-responsive="263" />
                    </g>
                    <g stroke="#10b981" fill="#10b981">
                      <line x1="559.5999999999999" x2="559.5999999999999" y1="97.4424895997106" y2="121.10767252807513" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "14.088222241290055" : "5.84208790372567"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "556.5999999999999" : "556.5999999999999"} y={isMobile ? "101.88199457612485" : "110.12812891368924"} rx="1" data-site-import-responsive="266" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444" filter="url(#candleGlow)">
                      <line x1="569.8" x2="569.8" y1="111.00297987033133" y2="136.50742473701698" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "2" : "10.84347786514175"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "566.8" : "566.8"} y={isMobile ? "117.40231293610398" : "111.4181346682795"} rx="1" data-site-import-responsive="269" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444" filter="url(#candleGlow)">
                      <line x1="580" x2="580" y1="102.26430242136311" y2="123.97191995508473" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "11.757852321821474" : "2"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "577" : "577"} y={isMobile ? "111.64126895738264" : "111.64126895738264"} rx="1" data-site-import-responsive="272" />
                    </g>
                    <g stroke="#10b981" fill="#10b981" filter="url(#candleGlow)">
                      <line x1="590.1999999999999" x2="590.1999999999999" y1="82.16664943408703" y2="119.22373898353943" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "3.7407941987151077" : "10.361475414087977"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "587.1999999999999" : "587.1999999999999"} y={isMobile ? "102.60148371647142" : "95.98080250109855"} rx="1" data-site-import-responsive="275" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444" filter="url(#candleGlow)">
                      <line x1="600.4" x2="600.4" y1="100.00284255714259" y2="128.74271593167146" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "7.4000870663169565" : "6.200653746876014"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "597.4" : "597.4"} y={isMobile ? "104.75947527571218" : "112.15956234202913"} rx="1" data-site-import-responsive="278" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444" filter="url(#candleGlow)">
                      <line x1="610.5999999999999" x2="610.5999999999999" y1="119.09838345681777" y2="143.63814932299925" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "11.289754826119989" : "13.598130738775396"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "607.5999999999999" : "607.5999999999999"} y={isMobile ? "124.5323214092178" : "124.5323214092178"} rx="1" data-site-import-responsive="281" />
                    </g>
                    <g stroke="#10b981" fill="#10b981" filter="url(#candleGlow)">
                      <line x1="620.8" x2="620.8" y1="114.08170422702564" y2="136.41511055445542" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "10.10689657468376" : "4.225747141853489"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "617.8" : "617.8"} y={isMobile ? "128.48677521150597" : "124.26102806965248"} rx="1" data-site-import-responsive="284" />
                    </g>
                    <g stroke="#10b981" fill="#10b981" filter="url(#candleGlow)">
                      <line x1="631" x2="631" y1="100.15247898193242" y2="132.04249906627624" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "8.268731185358149" : "6.03274173220737"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "628" : "628"} y={isMobile ? "111.87169569356679" : "114.10768514671757"} rx="1" data-site-import-responsive="287" />
                    </g>
                    <g stroke="#ef4444" fill="#ef4444" filter="url(#candleGlow)">
                      <line x1="641.1999999999999" x2="641.1999999999999" y1="101.55434442425192" y2="137.20729964189331" strokeWidth="1.3" />
                      <rect d={isMobile ? undefined : undefined} dx={isMobile ? undefined : undefined} dy={isMobile ? undefined : undefined} height={isMobile ? "2.453928283681563" : "11.169763670001032"} textLength={isMobile ? undefined : undefined} transform={isMobile ? undefined : undefined} viewBox={isMobile ? undefined : undefined} width={isMobile ? "6" : "6"} x={isMobile ? "638.1999999999999" : "638.1999999999999"} y={isMobile ? "110.6492903986054" : "105.19081230656647"} rx="1" data-site-import-responsive="290" />
                    </g>
                    <line x1="0" x2="640" y1="105" y2="105" stroke="#ccff00" strokeDasharray="5 4" opacity=".72" />
                    <rect x="642" y="96" width="55" height="18" rx="4" fill="#ccff00" />
                    <text x="647" y="108" fill="#080808" fontSize="8" fontFamily="monospace">277.7019</text>
                    <text x="4" y="328" fill="rgba(255,255,255,.3)" fontSize="8">03:05</text>
                    <text x="165" y="328" fill="rgba(255,255,255,.3)" fontSize="8">03:15</text>
                    <text x="325" y="328" fill="rgba(255,255,255,.3)" fontSize="8">03:25</text>
                    <text x="485" y="328" fill="rgba(255,255,255,.3)" fontSize="8">03:35</text>
                    <text x="622" y="328" fill="rgba(255,255,255,.3)" fontSize="8">03:45</text>
                  </svg>
                </div>
                <div className="terminal-foot justify-between">
                  <span><i /> LIVE PRICE TRACKING</span>
                  <span>VOL 2.84M</span>
                  <span>LAST UPDATE 14:32:36 ET</span>
                </div>
              </div>
              <div className="ticker-wrap terminal-alerts" id="feed">
                <div className="ticker-head items-center justify-between">
                  <span><svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M16.247 7.761a6 6 0 0 1 0 8.478" /><path d="M19.075 4.933a10 10 0 0 1 0 14.134" /><path d="M4.925 19.067a10 10 0 0 1 0-14.134" /><path d="M7.753 16.239a6 6 0 0 1 0-8.478" /><circle cx="12" cy="12" r="2" /></svg> LIVE SIGNALS</span>
                  <span className="mono muted">STREAMING · 14:32:36 ET</span>
                </div>
                <div className="ticker-list flex-col">
                  <div className="ticker-item items-center">
                    <time>14:32:08</time>
                    <strong className="lime">IONQ</strong>
                    <span>4.8σ move · 0 public catalysts</span>
                    <span className="ticker-sep">↗</span>
                  </div>
                  <div className="ticker-item items-center">
                    <time>14:31:42</time>
                    <strong className="green">RKLB</strong>
                    <span>$1.8M OTM call sweep detected</span>
                    <span className="ticker-sep">↗</span>
                  </div>
                  <div className="ticker-item items-center">
                    <time>14:30:16</time>
                    <strong className="blue">MACRO</strong>
                    <span>Bullish Liquidity · confidence 82%</span>
                    <span className="ticker-sep">↗</span>
                  </div>
                </div>
              </div>
            </div>
            <ImportedAsideLiveTelemetry />
          </div>
        </section>
        <div className="market-strip items-center">
          <div>
            <span className="market-label">MARKET REGIME</span>
            <b><span className="live-dot" /> Bullish liquidity</b>
            <span className="market-score">82% confidence</span>
          </div>
          <div>
            <span className="market-label">COVERAGE</span>
            <b>100 <small>ASSETS</small></b>
          </div>
          <div>
            <span className="market-label">ACTIVE ANOMALIES</span>
            <b className="lime">04 <small>HIGH IFS</small></b>
          </div>
          <div>
            <span className="market-label">ASI ERROR DECAY</span>
            <b className="green">−18.6% <small>30D</small></b>
          </div>
          <div className="market-asof mono [@media(max-width:740px)]:[grid-column:span_2]">NYSE · NASDAQ <span /> 14:32:08 ET</div>
          </div>
        <NewsWire initialData={news} />
        <ImportedSectionVolatilityPatternInvariance />
        <ImportedSectionEverySignalHasaReason />
        <ImportedSectionYourRadar />
        <footer className="footer [overflow:hidden]">
          <div className="footer-cta items-center justify-between [z-index:1]">
            <div>
              <span className="eyebrow items-center gap-[9px]"><span className="live-dot" /> BUILT FOR THE UNPRICED</span>
              <h2>Stay ahead of<br /><em>the signal.</em></h2>
            </div>
            <button>INITIALIZE LIVE STREAM <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 7h10v10" /><path d="M7 17 17 7" /></svg></button>
          </div>
          <div className="footer-links [z-index:1]">
            <div className="footer-brand [@media(max-width:740px)]:[grid-column:span_2]">
              <a className="brand items-center gap-[10px]" aria-label="NeuroQuant home" href="#home">
                <svg className="brand-mark" viewBox="0 0 40 40" fill="none" aria-hidden="true">
              <path d="M19.5 3.4a16.6 16.6 0 0 1 11.7 4.8M35.2 19.5a15.8 15.8 0 0 1-4.7 11.7M19.5 36.6a16.6 16.6 0 0 1-11.7-4.8M3.4 20.5A16.1 16.1 0 0 1 8.2 8.3" stroke="currentColor" strokeOpacity=".58" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M9.5 27.6 16 21l4.2 3.2 10.5-11" stroke="var(--lime)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M25.8 13.2h5.1v5.1" stroke="var(--lime)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M10.1 28.6v-4.2m5.7-1v-5m5.6 3.5v-4.5" stroke="var(--lime)" strokeOpacity=".7" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
                <span className="brand-name">NEURO<span>QUANT</span></span>
              </a>
              <p>Adaptive market intelligence.<br />For the signals hiding in plain sight.</p>
            </div>
            <div>
              <span className="footer-heading">PLATFORM</span>
              <a href="#feed">Live feed</a>
              <a href="#anomalies">Anomaly radar</a>
              <a href="#methodology">Methodology</a>
            </div>
            <div>
              <span className="footer-heading">RESEARCH</span>
              <a href="#boardroom">Boardroom models</a>
              <a href="#watchlist">Personal radar</a>
              <a href="#methodology">ASI learning loop</a>
            </div>
            <div className="disclaimer [@media(max-width:740px)]:[grid-column:span_2]">
              <span className="footer-heading">IMPORTANT INFORMATION</span>
              <p>All telemetry and company data shown are simulated for demonstration purposes. This platform is not investment advice. Probabilities are model estimates, not predictions or guarantees. Always conduct independent research.</p>
              <span className="copyright">© 2026 NEUROQUANT · ADAPTIVE SIGNALS, INFORMED DECISIONS.</span>
            </div>
          </div>
          <div className="footer-watermark" aria-hidden="true">NEUROQUANT</div>
        </footer>
        <div className="floating-help [z-index:10]">
          <button aria-label="Help and documentation">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <path d="M12 17h.01" />
            </svg>
          </button>
        </div>
      </main>
    </>
  );
}

function ImportedAsideLiveTelemetry() {
  return (
    <aside className="telemetry-panel glass [backdrop-filter:blur(16px)] [min-width:0px] [@media(max-width:740px)]:[grid-area:2/2]">
      <div className="telemetry-head items-start justify-between">
        <div>
          <span className="card-index">ORDER-FLOW MONITOR</span>
          <h2>Live telemetry</h2>
        </div>
        <span className="terminal-live whitespace-nowrap"><i /> ON</span>
      </div>
      <div className="telemetry-score items-end grid-cols-[1fr_auto] [gap:4px_5px]">
        <span>INFORMED FLOW SCORE</span>
        <strong>0.88<small>/1.00</small></strong>
        <svg className="sparkline [z-index:1]" viewBox="0 0 132 62" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="fade1" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#ccff00" stopOpacity=".28" />
              <stop offset="1" stopColor="#ccff00" stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon points="0,62 0,32.54739955227962 4,36.94765621455987 8,39.374375686517126 12,39.54868927784264 16,37.80578199226006 20,34.982115102156094 24,32.15710781975427 28,30.325886922529218 32,30.099946555748836 36,31.5242185978814 40,34.06460131636038 44,36.76959662640287 48,38.55823319972293 52,38.54909028644246 56,36.333009595100826 60,32.10860021340835 64,26.640035750900655 68,21.049002040341513 72,16.50153647733678 76,13.881489644717885 80,13.546296298096246 84,14.786498745150396 88,17.26517074335575 92,19.910402083559266 96,21.688949209906614 100,21.915321251394204 104,20.454980406409618 108,17.761686030107434 112,14.738051897318465 116,12.460647177439764 120,11.851034978336102 124,13.390187207011845 128,16.961004932166013 132,21.865955080445474 132,62" fill="url(#fade1)" />
          <polyline points="0,32.54739955227962 4,36.94765621455987 8,39.374375686517126 12,39.54868927784264 16,37.80578199226006 20,34.982115102156094 24,32.15710781975427 28,30.325886922529218 32,30.099946555748836 36,31.5242185978814 40,34.06460131636038 44,36.76959662640287 48,38.55823319972293 52,38.54909028644246 56,36.333009595100826 60,32.10860021340835 64,26.640035750900655 68,21.049002040341513 72,16.50153647733678 76,13.881489644717885 80,13.546296298096246 84,14.786498745150396 88,17.26517074335575 92,19.910402083559266 96,21.688949209906614 100,21.915321251394204 104,20.454980406409618 108,17.761686030107434 112,14.738051897318465 116,12.460647177439764 120,11.851034978336102 124,13.390187207011845 128,16.961004932166013 132,21.865955080445474" fill="none" stroke="#ccff00" strokeWidth="1.7" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div className="telemetry-metrics grid-cols-[1fr_1fr] [gap:11px_8px]">
        <div>
          <span>VOL EXPECTANCY</span>
          <b className="lime">3.42σ</b>
        </div>
        <div>
          <span>PUBLIC CATALYST</span>
          <b className="green">0 DETECTED</b>
        </div>
        <div>
          <span>MODEL CONFIDENCE</span>
          <b>96.8%</b>
        </div>
      </div>
      <div className="telemetry-alert-title justify-between">
        <span>PRIORITY ALERTS</span>
        <span>STREAMING <i /></span>
      </div>
      <div className="telemetry-alert items-center gap-[8px]">
        <span className="alert-mark lime place-items-center">I</span>
        <div>
          <b>IONQ · RESIDUAL VOLATILITY</b>
          <small>4.8σ move · 0 public catalysts</small>
        </div>
        <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 7h10v10" />
          <path d="M7 17 17 7" />
        </svg>
      </div>
      <div className="telemetry-alert items-center gap-[8px]">
        <span className="alert-mark green place-items-center">R</span>
        <div>
          <b>RKLB · OPTIONS IMBALANCE</b>
          <small>$1.8M OTM call sweep detected</small>
        </div>
        <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 7h10v10" />
          <path d="M7 17 17 7" />
        </svg>
      </div>
      <div className="telemetry-alert items-center gap-[8px]">
        <span className="alert-mark blue place-items-center">M</span>
        <div>
          <b>MACRO · REGIME UPDATE</b>
          <small>Bullish Liquidity · confidence 82%</small>
        </div>
        <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 7h10v10" />
          <path d="M7 17 17 7" />
        </svg>
      </div>
      <div className="terminal-learning items-center gap-[6px]"><span className="live-dot" /> ONLINE LEARNING ACTIVE <b>LOOP #3,449</b></div>
    </aside>
  );
}

function ImportedSectionVolatilityPatternInvariance() {
  return (
    <section className="intel-section" id="anomalies">
      <div className="section-label items-center justify-between [@media(max-width:740px)]:gap-[10px]">
        <span>01 — INTELLIGENCE OVERVIEW</span>
        <span className="mono muted">UNIVERSE SNAPSHOT · 14:32:08 ET</span>
      </div>
      <div className="bento-grid gap-[13px] [@media(max-width:740px)]:flex-col">
        <article className="glass card universe-card [backdrop-filter:blur(16px)] [grid-column:span_2] [overflow:hidden] [@media(max-width:1050px)]:[grid-column:span_2]">
          <div className="card-top items-start justify-between">
            <div>
              <span className="card-index">01 / 04</span>
              <h2>Volatility ×<br />pattern invariance</h2>
            </div>
            <button className="icon-btn items-center justify-center" aria-label="Volatility details">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                <path d="M12 17h.01" />
              </svg>
            </button>
          </div>
          <p className="card-desc">100-company universe · rolling 20-session classification</p>
          <div className="universe-viz">
            <div className="y-labels flex-col justify-between">
              <span>100</span>
              <span>75</span>
              <span>50</span>
              <span>25</span>
              <span>0</span>
            </div>
            <div className="bars-area">
              <div className="bar-grid flex-col justify-between">
                <i />
                <i />
                <i />
                <i />
              </div>
              <div className="bar-group items-end gap-[12%] justify-around">
                <div className="bar-col items-center flex-col gap-[8px] justify-end">
                  <div className="vbar noise" style={{ height: "15%" }}>
                    <b>15</b>
                  </div>
                  <span>HIGH NOISE</span>
                </div>
                <div className="bar-col items-center flex-col gap-[8px] justify-end">
                  <div className="vbar moderate" style={{ height: "30%" }}>
                    <b>30</b>
                  </div>
                  <span>TREND SHIFT</span>
                </div>
                <div className="bar-col items-center flex-col gap-[8px] justify-end">
                  <div className="vbar invariant" style={{ height: "55%" }}>
                    <b>55</b>
                  </div>
                  <span>INVARIANT</span>
                </div>
              </div>
            </div>
          </div>
          <div className="bar-legend">
            <span><i className="legend-noise" /> Shock-driven</span>
            <span><i className="legend-mid" /> Sector momentum</span>
            <span><i className="legend-lime" /> Geometric fidelity</span>
          </div>
          <div className="universe-footer items-center">
            <div>
              <b>100</b>
              <span>ASSETS ANALYZED</span>
            </div>
            <div>
              <b className="lime">04</b>
              <span>DARK-HORSE ANOMALIES</span>
            </div>
            <div className="refresh-label items-center gap-[6px]"><span className="live-dot" /> UPDATING LIVE</div>
          </div>
        </article>
        <article className="glass card leaderboard-card [backdrop-filter:blur(16px)] [overflow:hidden]" id="boardroom">
          <div className="card-top items-start justify-between">
            <div>
              <span className="card-index">02 / 04</span>
              <h2>Informed flow<br />leaderboard</h2>
            </div>
            <button className="more-btn items-center gap-[7px] justify-center">View all <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 7h10v10" /><path d="M7 17 17 7" /></svg></button>
          </div>
          <p className="card-desc">Highest conviction · no public catalyst</p>
          <div className="leader-head gap-[7px] grid-cols-[1fr_0.86fr_0.8fr_0.57fr]">
            <span>ASSET</span>
            <span>FLOW</span>
            <span>OTM CALLS</span>
            <span>DP %</span>
          </div>
          <div className="leader-rows flex-col">
            <button className={"leader-row \x72ow-selected items-center gap-[5px] grid-cols-[19px_1fr_0.86fr_0.8fr_0.57fr]"}>
              <span className="rank">01</span>
              <span className="asset-name flex-col gap-[4px]">
                <b>IONQ</b>
                <small>Technology</small>
              </span>
              <span className="flow-cell items-center gap-[5px]">
                <i>
                  <b style={{ width: "94%" }} />
                </i>
                <b>0.94</b>
              </span>
              <span className="mono">$2.4M</span>
              <span className="mono">38.2%</span>
            </button>
            <button className="leader-row items-center gap-[5px] grid-cols-[19px_1fr_0.86fr_0.8fr_0.57fr]">
              <span className="rank">02</span>
              <span className="asset-name flex-col gap-[4px]">
                <b>RKLB</b>
                <small>Industrials</small>
              </span>
              <span className="flow-cell items-center gap-[5px]">
                <i>
                  <b style={{ width: "88%" }} />
                </i>
                <b>0.88</b>
              </span>
              <span className="mono">$1.8M</span>
              <span className="mono">31.6%</span>
            </button>
            <button className="leader-row items-center gap-[5px] grid-cols-[19px_1fr_0.86fr_0.8fr_0.57fr]">
              <span className="rank">03</span>
              <span className="asset-name flex-col gap-[4px]">
                <b>SOUN</b>
                <small>Technology</small>
              </span>
              <span className="flow-cell items-center gap-[5px]">
                <i>
                  <b style={{ width: "82%" }} />
                </i>
                <b>0.82</b>
              </span>
              <span className="mono">$960K</span>
              <span className="mono">27.4%</span>
            </button>
            <button className="leader-row items-center gap-[5px] grid-cols-[19px_1fr_0.86fr_0.8fr_0.57fr]">
              <span className="rank">04</span>
              <span className="asset-name flex-col gap-[4px]">
                <b>APP</b>
                <small>Communication</small>
              </span>
              <span className="flow-cell items-center gap-[5px]">
                <i>
                  <b style={{ width: "79%" }} />
                </i>
                <b>0.79</b>
              </span>
              <span className="mono">$1.1M</span>
              <span className="mono">24.8%</span>
            </button>
          </div>
          <div className="leader-foot items-center justify-between">
            <span><i className="legend-lime" /> IFS score</span>
            <span>Form 4 bias: <b className="green">+3 bullish</b></span>
          </div>
        </article>
        <article className="anomaly-card [overflow:hidden]" id="featured">
          <div className="anomaly-grain" />
          <div className="anomaly-top justify-between">
            <span><span className="dark-dot" /> TOP ANOMALY · ZERO CATALYSTS</span>
            <span className="anomaly-number">01—04</span>
          </div>
          <h2>The quiet&lt;br/&gt;accumulation.</h2>
          <div className="anomaly-stock items-center justify-between">
            <div>
              <b>IONQ</b>
              <span>IonQ, Inc. · Technology</span>
            </div>
            <b>ε 4.8σ</b>
          </div>
          <div className="prob-label justify-between">
            <span>BOARDROOM DECISION TREE</span>
            <span>OUTCOME LIKELIHOOD</span>
          </div>
          <div className="prob-row items-center gap-[9px] grid-cols-[1fr_1.08fr]">
            <span>Strategic acquisition</span>
            <div>
              <i>
                <b style={{ width: "78%" }} />
              </i>
              <strong>78%</strong>
            </div>
          </div>
          <div className="prob-row items-center gap-[9px] grid-cols-[1fr_1.08fr]">
            <span>Executive restructuring</span>
            <div>
              <i>
                <b style={{ width: "54%" }} />
              </i>
              <strong>54%</strong>
            </div>
          </div>
          <div className="prob-row items-center gap-[9px] grid-cols-[1fr_1.08fr]">
            <span>Material disclosure</span>
            <div>
              <i>
                <b style={{ width: "31%" }} />
              </i>
              <strong>31%</strong>
            </div>
          </div>
          <button className="anomaly-link items-center gap-[7px]">Inspect decision tree <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 7h10v10" /><path d="M7 17 17 7" /></svg></button>
        </article>
        <article className="glass card contagion-card [backdrop-filter:blur(16px)] [overflow:hidden]">
          <div className="card-top items-start justify-between">
            <div>
              <span className="card-index">04 / 04</span>
              <h2>Peer shock<br />propagation</h2>
            </div>
            <span className="matrix-live"><i /> LIVE</span>
          </div>
          <p className="card-desc">Cross-company sector correlation · 5m</p>
          <div className="matrix-head items-center gap-[7px] grid-cols-[1.1fr_repeat(3,0.72fr)]">
            <span>SECTOR</span>
            <span>PEER</span>
            <span>MACRO</span>
            <span>FLOW</span>
          </div>
          <div className="matrix-row items-center gap-[7px] grid-cols-[1.1fr_repeat(3,0.72fr)]">
            <b>TECH</b>
            <span className="heat heat-3">0.82</span>
            <span className="heat heat-1">0.34</span>
            <span className="heat heat-4">0.91</span>
          </div>
          <div className="matrix-row items-center gap-[7px] grid-cols-[1.1fr_repeat(3,0.72fr)]">
            <b>AERO</b>
            <span className="heat heat-3">0.68</span>
            <span className="heat heat-2">0.52</span>
            <span className="heat heat-3">0.77</span>
          </div>
          <div className="matrix-row items-center gap-[7px] grid-cols-[1.1fr_repeat(3,0.72fr)]">
            <b>AI / ML</b>
            <span className="heat heat-3">0.74</span>
            <span className="heat heat-2">0.41</span>
            <span className="heat heat-3">0.86</span>
          </div>
          <div className="matrix-row items-center gap-[7px] grid-cols-[1.1fr_repeat(3,0.72fr)]">
            <b>FINTECH</b>
            <span className="heat heat-1">0.36</span>
            <span className="heat heat-3">0.78</span>
            <span className="heat heat-1">0.29</span>
          </div>
          <div className="matrix-row items-center gap-[7px] grid-cols-[1.1fr_repeat(3,0.72fr)]">
            <b>BIOTECH</b>
            <span className="heat heat-1">0.28</span>
            <span className="heat heat-1">0.31</span>
            <span className="heat heat-2">0.44</span>
          </div>
          <div className="matrix-legend items-center gap-[7px]">
            <span>LOW CONTAGION</span>
            <i />
            <span>HIGH CONTAGION</span>
          </div>
        </article>
      </div>
    </section>
  );
}

function ImportedSectionEverySignalHasaReason() {
  return (
    <section className="method-section" id="methodology">
      <div className="method-head items-end justify-between">
        <div>
          <span className="method-kicker">THE ENGINE · EXPLAINABLE BY DESIGN</span>
          <h2>Every signal has<br />a <em>reason.</em></h2>
        </div>
        <p>Five contextual layers turn raw market movement into calibrated probability—then learn from every outcome.</p>
      </div>
      <div className="method-content items-center">
        <div className="pipeline">
          <button className="layer-row items-center">
            <span className="layer-number place-items-center">01</span>
            <span className="layer-copy flex-col gap-[5px]">
              <b>Macro regime</b>
              <small>Liquidity, rates &amp; broad risk appetite</small>
            </span>
            <span className="layer-score flex-col gap-[5px]">
              <small>Bullish liquidity</small>
              <b>82%</b>
            </span>
            <span className="layer-arrow">↗</span>
          </button>
          <button className="layer-row items-center">
            <span className="layer-number place-items-center">02</span>
            <span className="layer-copy flex-col gap-[5px]">
              <b>Sector contagion</b>
              <small>Peer-relative shock propagation</small>
            </span>
            <span className="layer-score flex-col gap-[5px]">
              <small>Technology · +1.8σ</small>
              <b>74%</b>
            </span>
            <span className="layer-arrow">↗</span>
          </button>
          <button className="layer-row items-center">
            <span className="layer-number place-items-center">03</span>
            <span className="layer-copy flex-col gap-[5px]">
              <b>Microstructure invariance</b>
              <small>Pattern fidelity &amp; order-book signals</small>
            </span>
            <span className="layer-score flex-col gap-[5px]">
              <small>High invariance</small>
              <b>91%</b>
            </span>
            <span className="layer-arrow">↗</span>
          </button>
          <button className="layer-row items-center">
            <span className="layer-number place-items-center">04</span>
            <span className="layer-copy flex-col gap-[5px]">
              <b>Multi-modal news NLP</b>
              <small>Public catalyst and sentiment attribution</small>
            </span>
            <span className="layer-score flex-col gap-[5px]">
              <small>No catalyst found</small>
              <b>96%</b>
            </span>
            <span className="layer-arrow">↗</span>
          </button>
          <button className="layer-row items-center">
            <span className="layer-number place-items-center">05</span>
            <span className="layer-copy flex-col gap-[5px]">
              <b>ASI probability calibration</b>
              <small>Online error correction, no forgetting</small>
            </span>
            <span className="layer-score flex-col gap-[5px]">
              <small>Error −18.6%</small>
              <b>88%</b>
            </span>
            <span className="layer-arrow">↗</span>
          </button>
        </div>
        <div className="error-panel">
          <div className="error-heading items-start justify-between">
            <div>
              <span className="error-kicker">CONTINUOUS ONLINE ADAPTATION</span>
              <h3>Error decay loop</h3>
            </div>
            <span className="mono error-badge items-center gap-[5px]"><i /> LEARNING</span>
          </div>
          <p>Forecast error, measured against realized price consequences. Every loop updates weights without erasing prior regimes.</p>
          <div className="error-chart gap-[9px]">
            <div className="error-y flex-col justify-between">
              <span>1.0</span>
              <span>.6</span>
              <span>.2</span>
              <span>0</span>
            </div>
            <div className="error-plot justify-between">
              <i />
              <i />
              <i />
              <i />
              <svg viewBox="0 0 420 154" preserveAspectRatio="none" role="img" aria-label="Relative forecast error decays over 12 feedback loops">
                <defs>
                  <linearGradient id="errorFade" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="#ccff00" stopOpacity=".22" />
                    <stop offset="1" stopColor="#ccff00" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d="M0 14 C24 15 26 53 56 58 S86 45 105 76 S142 60 158 88 S184 71 206 101 S234 84 254 111 S285 96 302 121 S332 109 349 129 S384 117 420 137 L420 154 L0 154Z" fill="url(#errorFade)" />
                <path d="M0 14 C24 15 26 53 56 58 S86 45 105 76 S142 60 158 88 S184 71 206 101 S234 84 254 111 S285 96 302 121 S332 109 349 129 S384 117 420 137" fill="none" stroke="#8ea900" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              </svg>
              <div className="loop-labels justify-between">
                <span>01</span>
                <span>03</span>
                <span>06</span>
                <span>09</span>
                <span>12</span>
              </div>
            </div>
          </div>
          <div className="error-summary gap-[10px] grid-cols-[repeat(3,1fr)]">
            <div>
              <b>−18.6%</b>
              <span>RELATIVE ERROR · 30D</span>
            </div>
            <div>
              <b>12,840</b>
              <span>FEEDBACK LOOPS</span>
            </div>
            <div>
              <b>0.94</b>
              <span>PATTERN INVARIANCE (Iₚ)</span>
            </div>
          </div>
        </div>
      </div>
      <div className="method-foot items-center gap-[8px] [@media(max-width:740px)]:flex-wrap"><svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></svg><span>ZERO-COST QUANT ARCHITECTURE</span><i />No privileged feeds required. Public market data, statistical residuals, and adaptive calibration.</div>
    </section>
  );
}

function ImportedSectionYourRadar() {
  return (
    <section className="watch-section" id="watchlist">
      <div className="section-label items-center justify-between [@media(max-width:740px)]:gap-[10px]">
        <span>02 — WATCHLIST &amp; THRESHOLD STUDIO</span>
        <span className="mono muted">PERSONAL RADAR · 3 TRACKED</span>
      </div>
      <div className="watch-layout gap-[14px]">
        <div className="glass watch-controls [backdrop-filter:blur(16px)]">
          <div className="watch-title items-start justify-between">
            <div>
              <span className="card-index">CONTROL DECK / 01</span>
              <h2>Your radar</h2>
            </div>
            <button className="icon-btn items-center justify-center" aria-label="Watchlist settings">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10 5H3" />
                <path d="M12 19H3" />
                <path d="M14 3v4" />
                <path d="M16 17v4" />
                <path d="M21 12h-9" />
                <path d="M21 19h-5" />
                <path d="M21 5h-7" />
                <path d="M8 10v4" />
                <path d="M8 12H3" />
              </svg>
            </button>
          </div>
          <label className="search-field items-center gap-[9px]">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m21 21-4.34-4.34" />
              <circle cx="11" cy="11" r="8" />
            </svg>
            <input id="asset-search" placeholder="Search assets..." aria-label="Search assets" defaultValue="" />
            <kbd>⌘ K</kbd>
          </label>
          <div className="watch-list flex-col">
            <div className="watch-item items-center gap-[8px] grid-cols-[20px_1fr_80px_75px]">
              <button className="pin-btn pinned" aria-label="Remove IONQ from watchlist">◆</button>
              <button className="watch-asset flex-col gap-[4px]">
                <b>IONQ</b>
                <small>IonQ, Inc.</small>
              </button>
              <svg className="sparkline [z-index:1]" viewBox="0 0 132 62" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="fade4" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="#10b981" stopOpacity=".28" />
                    <stop offset="1" stopColor="#10b981" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <polygon points="0,62 0,39.54868927784264 4,37.80578199226006 8,34.982115102156094 12,32.15710781975427 16,30.325886922529218 20,30.099946555748836 24,31.5242185978814 28,34.06460131636038 32,36.76959662640287 36,38.55823319972293 40,38.54909028644246 44,36.333009595100826 48,32.10860021340835 52,26.640035750900655 56,21.049002040341513 60,16.50153647733678 64,13.881489644717885 68,13.546296298096248 72,15.236498745150396 76,18.16517074335575 80,21.260402083559267 84,23.038949209906615 88,23.265321251394205 92,21.804980406409616 96,19.111686030107432 100,16.088051897318465 104,13.810647177439765 108,13.201034978336102 112,14.740187207011845 116,18.31100493216601 120,23.215955080445475 124,28.36522982565265 128,32.58056356197905 132,34.92573062925212 132,62" fill="url(#fade4)" />
                <polyline points="0,39.54868927784264 4,37.80578199226006 8,34.982115102156094 12,32.15710781975427 16,30.325886922529218 20,30.099946555748836 24,31.5242185978814 28,34.06460131636038 32,36.76959662640287 36,38.55823319972293 40,38.54909028644246 44,36.333009595100826 48,32.10860021340835 52,26.640035750900655 56,21.049002040341513 60,16.50153647733678 64,13.881489644717885 68,13.546296298096248 72,15.236498745150396 76,18.16517074335575 80,21.260402083559267 84,23.038949209906615 88,23.265321251394205 92,21.804980406409616 96,19.111686030107432 100,16.088051897318465 104,13.810647177439765 108,13.201034978336102 112,14.740187207011845 116,18.31100493216601 120,23.215955080445475 124,28.36522982565265 128,32.58056356197905 132,34.92573062925212" fill="none" stroke="#10b981" strokeWidth="1.7" vectorEffect="non-scaling-stroke" />
              </svg>
              <b className="watch-price">$42.92<small>+8.42%</small></b>
            </div>
            <div className="watch-item items-center gap-[8px] grid-cols-[20px_1fr_80px_75px]">
              <button className="pin-btn pinned" aria-label="Remove RKLB from watchlist">◆</button>
              <button className="watch-asset flex-col gap-[4px]">
                <b>RKLB</b>
                <small>Rocket Lab USA</small>
              </button>
              <svg className="sparkline [z-index:1]" viewBox="0 0 132 62" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="fade4" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="#10b981" stopOpacity=".28" />
                    <stop offset="1" stopColor="#10b981" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <polygon points="0,62 0,39.54868927784264 4,37.80578199226006 8,34.982115102156094 12,32.15710781975427 16,30.325886922529218 20,30.099946555748836 24,31.5242185978814 28,34.06460131636038 32,36.76959662640287 36,38.55823319972293 40,38.54909028644246 44,36.333009595100826 48,32.10860021340835 52,26.640035750900655 56,21.049002040341513 60,16.50153647733678 64,13.881489644717885 68,13.546296298096248 72,15.236498745150396 76,18.16517074335575 80,21.260402083559267 84,23.038949209906615 88,23.265321251394205 92,21.804980406409616 96,19.111686030107432 100,16.088051897318465 104,13.810647177439765 108,13.201034978336102 112,14.740187207011845 116,18.31100493216601 120,23.215955080445475 124,28.36522982565265 128,32.58056356197905 132,34.92573062925212 132,62" fill="url(#fade4)" />
                <polyline points="0,39.54868927784264 4,37.80578199226006 8,34.982115102156094 12,32.15710781975427 16,30.325886922529218 20,30.099946555748836 24,31.5242185978814 28,34.06460131636038 32,36.76959662640287 36,38.55823319972293 40,38.54909028644246 44,36.333009595100826 48,32.10860021340835 52,26.640035750900655 56,21.049002040341513 60,16.50153647733678 64,13.881489644717885 68,13.546296298096248 72,15.236498745150396 76,18.16517074335575 80,21.260402083559267 84,23.038949209906615 88,23.265321251394205 92,21.804980406409616 96,19.111686030107432 100,16.088051897318465 104,13.810647177439765 108,13.201034978336102 112,14.740187207011845 116,18.31100493216601 120,23.215955080445475 124,28.36522982565265 128,32.58056356197905 132,34.92573062925212" fill="none" stroke="#10b981" strokeWidth="1.7" vectorEffect="non-scaling-stroke" />
              </svg>
              <b className="watch-price">$28.14<small>+5.16%</small></b>
            </div>
            <div className="watch-item items-center gap-[8px] grid-cols-[20px_1fr_80px_75px]">
              <button className="pin-btn" aria-label="Add SOUN to watchlist">◇</button>
              <button className="watch-asset flex-col gap-[4px]">
                <b>SOUN</b>
                <small>SoundHound AI</small>
              </button>
              <svg className="sparkline [z-index:1]" viewBox="0 0 132 62" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="fade4" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="#10b981" stopOpacity=".28" />
                    <stop offset="1" stopColor="#10b981" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <polygon points="0,62 0,39.54868927784264 4,37.80578199226006 8,34.982115102156094 12,32.15710781975427 16,30.325886922529218 20,30.099946555748836 24,31.5242185978814 28,34.06460131636038 32,36.76959662640287 36,38.55823319972293 40,38.54909028644246 44,36.333009595100826 48,32.10860021340835 52,26.640035750900655 56,21.049002040341513 60,16.50153647733678 64,13.881489644717885 68,13.546296298096248 72,15.236498745150396 76,18.16517074335575 80,21.260402083559267 84,23.038949209906615 88,23.265321251394205 92,21.804980406409616 96,19.111686030107432 100,16.088051897318465 104,13.810647177439765 108,13.201034978336102 112,14.740187207011845 116,18.31100493216601 120,23.215955080445475 124,28.36522982565265 128,32.58056356197905 132,34.92573062925212 132,62" fill="url(#fade4)" />
                <polyline points="0,39.54868927784264 4,37.80578199226006 8,34.982115102156094 12,32.15710781975427 16,30.325886922529218 20,30.099946555748836 24,31.5242185978814 28,34.06460131636038 32,36.76959662640287 36,38.55823319972293 40,38.54909028644246 44,36.333009595100826 48,32.10860021340835 52,26.640035750900655 56,21.049002040341513 60,16.50153647733678 64,13.881489644717885 68,13.546296298096248 72,15.236498745150396 76,18.16517074335575 80,21.260402083559267 84,23.038949209906615 88,23.265321251394205 92,21.804980406409616 96,19.111686030107432 100,16.088051897318465 104,13.810647177439765 108,13.201034978336102 112,14.740187207011845 116,18.31100493216601 120,23.215955080445475 124,28.36522982565265 128,32.58056356197905 132,34.92573062925212" fill="none" stroke="#10b981" strokeWidth="1.7" vectorEffect="non-scaling-stroke" />
              </svg>
              <b className="watch-price">$11.72<small>+3.64%</small></b>
            </div>
            <div className="watch-item items-center gap-[8px] grid-cols-[20px_1fr_80px_75px]">
              <button className="pin-btn" aria-label="Add APP to watchlist">◇</button>
              <button className="watch-asset flex-col gap-[4px]">
                <b>APP</b>
                <small>AppLovin Corp.</small>
              </button>
              <svg className="sparkline [z-index:1]" viewBox="0 0 132 62" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="fade3" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="#10b981" stopOpacity=".28" />
                    <stop offset="1" stopColor="#10b981" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <polygon points="0,62 0,39.374375686517126 4,39.54868927784264 8,37.80578199226006 12,34.982115102156094 16,32.15710781975427 20,30.325886922529218 24,30.099946555748836 28,31.5242185978814 32,34.06460131636038 36,36.76959662640287 40,38.55823319972293 44,38.54909028644246 48,36.333009595100826 52,32.10860021340835 56,26.640035750900655 60,21.049002040341513 64,16.50153647733678 68,13.881489644717885 72,13.546296298096248 76,15.236498745150396 80,18.16517074335575 84,20.810402083559268 88,22.588949209906616 92,22.815321251394202 96,21.354980406409616 100,18.661686030107433 104,15.638051897318466 108,13.360647177439764 112,12.751034978336103 116,14.290187207011844 120,17.86100493216601 124,22.765955080445476 128,27.915229825652652 132,32.130563561979045 132,62" fill="url(#fade3)" />
                <polyline points="0,39.374375686517126 4,39.54868927784264 8,37.80578199226006 12,34.982115102156094 16,32.15710781975427 20,30.325886922529218 24,30.099946555748836 28,31.5242185978814 32,34.06460131636038 36,36.76959662640287 40,38.55823319972293 44,38.54909028644246 48,36.333009595100826 52,32.10860021340835 56,26.640035750900655 60,21.049002040341513 64,16.50153647733678 68,13.881489644717885 72,13.546296298096248 76,15.236498745150396 80,18.16517074335575 84,20.810402083559268 88,22.588949209906616 92,22.815321251394202 96,21.354980406409616 100,18.661686030107433 104,15.638051897318466 108,13.360647177439764 112,12.751034978336103 116,14.290187207011844 120,17.86100493216601 124,22.765955080445476 128,27.915229825652652 132,32.130563561979045" fill="none" stroke="#10b981" strokeWidth="1.7" vectorEffect="non-scaling-stroke" />
              </svg>
              <b className="watch-price">$342.25<small>+2.18%</small></b>
            </div>
            <div className="watch-item items-center gap-[8px] grid-cols-[20px_1fr_80px_75px]">
              <button className="pin-btn pinned" aria-label="Remove NVDA from watchlist">◆</button>
              <button className="watch-asset flex-col gap-[4px]">
                <b>NVDA</b>
                <small>NVIDIA Corp.</small>
              </button>
              <svg className="sparkline [z-index:1]" viewBox="0 0 132 62" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="fade4" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="#10b981" stopOpacity=".28" />
                    <stop offset="1" stopColor="#10b981" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <polygon points="0,62 0,39.54868927784264 4,37.80578199226006 8,34.982115102156094 12,32.15710781975427 16,30.325886922529218 20,30.099946555748836 24,31.5242185978814 28,34.06460131636038 32,36.76959662640287 36,38.55823319972293 40,38.54909028644246 44,36.333009595100826 48,32.10860021340835 52,26.640035750900655 56,21.049002040341513 60,16.50153647733678 64,13.881489644717885 68,13.546296298096248 72,15.236498745150396 76,18.16517074335575 80,21.260402083559267 84,23.038949209906615 88,23.265321251394205 92,21.804980406409616 96,19.111686030107432 100,16.088051897318465 104,13.810647177439765 108,13.201034978336102 112,14.740187207011845 116,18.31100493216601 120,23.215955080445475 124,28.36522982565265 128,32.58056356197905 132,34.92573062925212 132,62" fill="url(#fade4)" />
                <polyline points="0,39.54868927784264 4,37.80578199226006 8,34.982115102156094 12,32.15710781975427 16,30.325886922529218 20,30.099946555748836 24,31.5242185978814 28,34.06460131636038 32,36.76959662640287 36,38.55823319972293 40,38.54909028644246 44,36.333009595100826 48,32.10860021340835 52,26.640035750900655 56,21.049002040341513 60,16.50153647733678 64,13.881489644717885 68,13.546296298096248 72,15.236498745150396 76,18.16517074335575 80,21.260402083559267 84,23.038949209906615 88,23.265321251394205 92,21.804980406409616 96,19.111686030107432 100,16.088051897318465 104,13.810647177439765 108,13.201034978336102 112,14.740187207011845 116,18.31100493216601 120,23.215955080445475 124,28.36522982565265 128,32.58056356197905 132,34.92573062925212" fill="none" stroke="#10b981" strokeWidth="1.7" vectorEffect="non-scaling-stroke" />
              </svg>
              <b className="watch-price">$142.28<small>+1.26%</small></b>
            </div>
          </div>
          <button className="add-asset items-center gap-[8px]"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="M12 5v14" /></svg> Add an asset to your radar <span>100 available</span></button>
        </div>
        <div className="glass thresholds [backdrop-filter:blur(16px)]">
          <div className="threshold-head items-start justify-between">
            <div>
              <span className="card-index">ALERT CONFIGURATION / 02</span>
              <h2>Signal thresholds</h2>
            </div>
            <span className="saved-pill items-center gap-[6px]"><span className="live-dot" /> AUTO-SAVED</span>
          </div>
          <p className="card-desc">Tune the sensitivity of your real-time alert stream.</p>
          <label className="slider-control">
            <span className="slider-top items-center justify-between">
              <b>Volatility expectancy <i>(Vₑ)</i></b>
              <span>3.0σ</span>
            </span>
            <input type="range" min="1" max="6" step="0.1" aria-label="Volatility expectancy threshold" defaultValue="3" />
            <span className="slider-captions justify-between">
              <span>MORE SIGNALS</span>
              <span>HIGHER CONVICTION</span>
            </span>
          </label>
          <label className="slider-control">
            <span className="slider-top items-center justify-between">
              <b>Informed flow score <i>(IFS)</i></b>
              <span>0.75</span>
            </span>
            <input type="range" min="0.5" max="0.98" step="0.01" aria-label="Informed flow score threshold" defaultValue="0.75" />
            <span className="slider-captions justify-between">
              <span>WIDER NET</span>
              <span>HIGHER CONVICTION</span>
            </span>
          </label>
          <div className="threshold-summary items-center gap-[10px]">
            <div className="summary-icon place-items-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10.268 21a2 2 0 0 0 3.464 0" />
                <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />
              </svg>
            </div>
            <p>Alert when <b>Vₑ &gt; 3.0σ</b> or <b>IFS ≥ 0.75</b> with no public catalyst.</p>
            <span className="summary-count whitespace-nowrap">04<small> MATCHES</small></span>
          </div>
          <button className="stream-button items-center gap-[10px]"><span className="stream-icon"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 10v3" /><path d="M6 6v11" /><path d="M10 3v18" /><path d="M14 8v7" /><path d="M18 5v13" /><path d="M22 10v3" /></svg></span>Pause live stream<span className="toggle-indicator active"><i /></span></button>
        </div>
      </div>
      <div className="detail-drawer glass [backdrop-filter:blur(16px)]">
        <div className="detail-title items-center justify-between">
          <div>
            <span className="card-index">ASSET DEEP DIVE / SELECTED</span>
            <h2>IONQ <span>· IonQ, Inc.</span></h2>
          </div>
          <span className="detail-live"><i /> LIVE SCORING</span>
        </div>
        <div className="detail-grid [gap:0px]">
          <div className="detail-layer items-start gap-[9px]">
            <span>01</span>
            <div>
              <b>Macro regime</b>
              <small>Liquidity, rates &amp; broad risk appetite</small>
            </div>
            <strong>82%</strong>
          </div>
          <div className="detail-layer items-start gap-[9px]">
            <span>02</span>
            <div>
              <b>Sector contagion</b>
              <small>Peer-relative shock propagation</small>
            </div>
            <strong>74%</strong>
          </div>
          <div className="detail-layer items-start gap-[9px]">
            <span>03</span>
            <div>
              <b>Microstructure invariance</b>
              <small>Pattern fidelity &amp; order-book signals</small>
            </div>
            <strong>0.94</strong>
          </div>
          <div className="detail-layer items-start gap-[9px]">
            <span>04</span>
            <div>
              <b>Multi-modal news NLP</b>
              <small>Public catalyst and sentiment attribution</small>
            </div>
            <strong>0 catalysts</strong>
          </div>
          <div className="detail-layer items-start gap-[9px]">
            <span>05</span>
            <div>
              <b>ASI probability calibration</b>
              <small>Online error correction, no forgetting</small>
            </div>
            <strong>88%</strong>
          </div>
        </div>
        <div className="detail-bottom items-center [@media(max-width:740px)]:flex-wrap">
          <span><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></svg> BOARDROOM OUTCOME MODEL</span>
          <div>
            <span>Offer accepted</span>
            <i>
              <b style={{ width: "78%" }} />
            </i>
            <b>78%</b>
          </div>
          <button className="icon-btn items-center justify-center" aria-label="View featured anomaly">
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 7h10v10" />
              <path d="M7 17 17 7" />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}

function subscribeMobile(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}
