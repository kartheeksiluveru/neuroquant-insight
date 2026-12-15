import { useEffect, useState, useSyncExternalStore } from "react";
import { createFileRoute } from "@tanstack/react-router";
import capturedCSS from "../styles/site.css?raw";
import liquidGlassCSS from "../styles/liquid-glass.css?raw";
import tokensCSS from "../styles/tokens.css?raw";
import { useLiquidGlass } from "@/hooks/useLiquidGlass";
import { NewsWire } from "@/components/news-wire";
import { LiveMarketConsole } from "@/components/live-market-console";
import { NeuroQuantMark } from "@/components/neuroquant-mark";
import { ThreeLockup } from "@/components/three-lockup";
import { newsQueryOptions } from "@/lib/news-query";
import { loadingNewsStream } from "@/lib/news";
import { OrbitalLaunchGate } from "@/components/orbital-launch-gate";

export const Route = createFileRoute("/")({
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(newsQueryOptions);
    return { news: loadingNewsStream() };
  },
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
  const topbarRef = useLiquidGlass<HTMLElement>();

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
      <style>{`${tokensCSS}\n${capturedCSS}\n${liquidGlassCSS}`}</style>
      <main className="app-shell liquid-glass-backdrop isolate [overflow:hidden]">
        <div className="ambient ambient-lime right-[5%] [z-index:-1]" />
        <div className="ambient ambient-green left-[-220px] [z-index:-1]" />
        <div className={"\x67rid-texture [mask-image:linear-gradient(rgb(0,0,0)_0px,rgba(0,0,0,0)_70%)] [z-index:-1]"} />
        <header ref={topbarRef} className="topbar liquid-glass items-center gap-[20px] justify-between [z-index:5]">
          <button className="warp-back-to-site" type="button" tabIndex={-1} aria-label="Back to landing">
            <span>Back to landing</span>
          </button>
          <a className="brand items-center gap-[10px]" aria-label="NeuroQuant home" href="#home">
            <ThreeLockup />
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
            <button className="nav-cta search-cta gap-[9px] place-items-center" aria-label="Search assets" onClick={() => document.getElementById("hero-ticker-search")?.focus()}>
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
        <LiveMarketConsole />
        <NewsWire initialData={news} />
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
              <a className="brand items-center gap-[10px]" href="#home">
                <span className="brand-symbol"><NeuroQuantMark /></span>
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
      <OrbitalLaunchGate />
    </>
  );
}

function subscribeMobile(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}
