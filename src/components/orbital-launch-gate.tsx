import { Fragment, useEffect, useRef } from "react";

type PanelMotion = {
  element: HTMLElement;
  delay: number;
  duration: number;
  dx: number;
  dy: number;
};

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smoothstep = (value: number) => value * value * (3 - 2 * value);

function bezierEase(value: number) {
  const target = clamp(value);
  const coordinate = (t: number, a: number, b: number) =>
    3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3;
  let low = 0;
  let high = 1;
  for (let index = 0; index < 12; index += 1) {
    const middle = (low + high) / 2;
    if (coordinate(middle, 0.16, 0.3) < target) low = middle;
    else high = middle;
  }
  return coordinate((low + high) / 2, 1, 1);
}

function inverseSmoothstep(value: number) {
  let low = 0;
  let high = 1;
  for (let index = 0; index < 18; index += 1) {
    const middle = (low + high) / 2;
    if (smoothstep(middle) < value) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

export function OrbitalLaunchGate() {
  const gateRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const gate = gateRef.current;
    const landingFrame = gate?.querySelector("iframe");
    const win = window;
    const doc = win.document;
    const workspace = doc.querySelector<HTMLElement>(".app-shell");
    const ring = doc.querySelector<HTMLElement>(".warp-portal-ring");
    const ringLayers = doc.querySelectorAll<HTMLElement>(".warp-portal-ring__layer");
    const backButton = doc.querySelector<HTMLButtonElement>(".warp-back-to-site");
    const landingWindow = landingFrame?.contentWindow;
    if (!gate || !landingFrame || !workspace || !ring || !landingWindow || !ringLayers) return;

    const origin = win.location.origin;
    const queryValue = new URLSearchParams(win.location.search).get("wp");
    const parsedDebugValue = queryValue === null ? Number.NaN : Number(queryValue);
    const debugProgress = Number.isFinite(parsedDebugValue)
      ? clamp(parsedDebugValue)
      : null;
    const reducedMotion = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reducedMotion ? 0.8 : 3.1;
    const savedOverflow = doc.documentElement.style.overflow;
    const savedScrollBehavior = doc.documentElement.style.scrollBehavior;
    const panelDefinitions = [
      [".hero-chart-card", 0],
      [".hero-insight-column", 0.09],
      ["#watchlist", 0.16],
      ["#boardroom", 0.23],
      [".news-wire", 0.3],
    ] as const;
    let panels: PanelMotion[] = [];
    let wp = debugProgress ?? 0;
    let wpT = 0;
    let opened = debugProgress === 1;
    let entered = false;
    let cueSent = false;
    let panelsMeasured = false;
    let workspacePrepared = false;
    let priorTime = performance.now();
    let animationFrame = 0;
    let destroyed = false;
    const entryStart = inverseSmoothstep(0.824);
    let lastTarget = 0;

    const setLandingState = (warping: boolean) => {
      landingWindow.postMessage({ type: "warp:state", warping }, origin);
    };

    const setWorkspaceState = (type: "ws:enter" | "ws:leave") => {
      workspace.dispatchEvent(new CustomEvent(type, { bubbles: false }));
      win.dispatchEvent(new CustomEvent(type));
    };

    const prepareWorkspace = () => {
      workspacePrepared = true;
      panelsMeasured = false;
      workspace.classList.add("warp-workspace");
      workspace.scrollTop = 0;
      workspace.style.pointerEvents = "none";
      workspace.style.visibility = "hidden";
      panels = panelDefinitions.flatMap(([selector, delay]) => {
        const element = doc.querySelector<HTMLElement>(selector);
        if (!element) return [];
        element.style.opacity = "0";
        element.style.filter = "blur(14px)";
        element.style.transform = "scale(.12)";
        element.style.transformOrigin = "center center";
        element.style.transition = "none";
        // The final aperture window is about 0.55s. Fit the 0.30s maximum
        // stagger and each panel's motion inside it so arrival has no snap.
        return [{ element, delay, duration: 0.24, dx: 0, dy: 0 }];
      });
      const header = doc.querySelector<HTMLElement>(".topbar");
      if (header) {
        header.style.opacity = "0";
        header.style.filter = "blur(8px)";
        header.style.setProperty("--warp-topbar-y", "-26px");
        header.style.transition = "none";
      }
    };

    const measurePanels = () => {
      const centerX = win.innerWidth / 2;
      const centerY = win.innerHeight / 2;
      panels.forEach((panel) => {
        panel.element.style.transform = "none";
        const rect = panel.element.getBoundingClientRect();
        panel.dx = centerX - (rect.left + rect.width / 2);
        panel.dy = centerY - (rect.top + rect.height / 2);
      });
    };

    const start = () => {
      if (wpT === 1 || debugProgress !== null) return;
      wpT = 1;
      gate.classList.add("is-warping");
      landingFrame.setAttribute("aria-hidden", "true");
      if (wp === 0) {
        entered = false;
        cueSent = false;
        prepareWorkspace();
      }
      doc.documentElement.style.scrollBehavior = "auto";
      doc.documentElement.style.overflow = "hidden";
      priorTime = performance.now();
      setLandingState(true);
    };

    const leave = () => {
      if (wpT === 0) return;
      wpT = 0;
      gate.classList.add("is-warping");
      // Keep the landing UI and simulation suppressed while the aperture is
      // closing. Revealing it here makes it fade in behind the shrinking rim.
      setWorkspaceState("ws:leave");
      priorTime = performance.now();
    };

    if (debugProgress !== null) {
      gate.classList.add("is-warping");
      prepareWorkspace();
      doc.documentElement.style.scrollBehavior = "auto";
      doc.documentElement.style.overflow = "hidden";
      setLandingState(debugProgress > 0);
    }

    const isWorkspaceFrame = (source: MessageEventSource | null) =>
      Array.from(workspace.querySelectorAll("iframe")).some(
        (frame) => frame.contentWindow === source,
      );

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== origin || !event.data) return;
      if (event.source === landingWindow && event.data.type === "neuroquant-launch") {
        start();
        return;
      }
      if (
        (event.source === landingWindow || isWorkspaceFrame(event.source)) &&
        event.data.type === "ws:exit"
      ) {
        leave();
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && wpT === 1) {
        event.preventDefault();
        leave();
      }
    };

    const applyPanelProgress = (elapsed: number, active: boolean) => {
      panels.forEach((panel) => {
        const local = active
          ? bezierEase((elapsed - panel.delay) / panel.duration)
          : 1;
        const scale = 0.12 + 0.88 * local;
        panel.element.style.opacity = String(local);
        panel.element.style.filter = `blur(${14 * (1 - local)}px)`;
        panel.element.style.transform = active
          ? `translate(${panel.dx * (1 - local)}px, ${panel.dy * (1 - local)}px) scale(${scale})`
          : "none";
      });

      const header = doc.querySelector<HTMLElement>(".topbar");
      if (header) {
        const local = active ? bezierEase((elapsed - 0.2) / 0.34) : 1;
        header.style.opacity = String(local);
        header.style.filter = `blur(${8 * (1 - local)}px)`;
        header.style.setProperty("--warp-topbar-y", `${-26 * (1 - local)}px`);
      }
    };

    const frame = (now: number) => {
      if (destroyed) return;
      // Cap frame gaps (background-tab resumes, GPU stalls) so a single late
      // frame cannot jump the aperture from one side to the other.
      const dt = Math.min(1 / 30, Math.max(0, (now - priorTime) / 1000));
      priorTime = now;
      if (debugProgress === null && wp !== wpT) {
        const step = dt / duration;
        wp = wpT === 1 ? Math.min(wpT, wp + step) : Math.max(wpT, wp - step);
      }

      const WE = smoothstep(wp);
      const ZM = Math.exp(3.7 * WE * WE);
      const SPIN = 15 * WE ** 1.5;
      const ip = clamp((WE - 0.8) / 0.2);
      const ie = 1 - (1 - ip) ** 3;
      const RX = Math.hypot(win.innerWidth, win.innerHeight) / 2 + 60;
      // Keep the workspace in its settled/open state until the reverse dive
      // has actually begun moving; this avoids a one-frame state snap on Back.
      const isOpen = debugProgress === null ? wpT === 1 && wp >= 1 : debugProgress === 1;
      const active = debugProgress !== null ? debugProgress > 0 : wpT === 1 || wp > 0;

      if (active) {
        workspace.classList.add("warp-workspace");
        workspace.style.visibility = ip > 0 || isOpen ? "visible" : "hidden";
        workspace.style.pointerEvents = isOpen ? "auto" : "none";
        // Keep the fully expanded aperture in place after arrival. Switching
        // from a circle to `none` on the final frame can cause a visible pop.
        workspace.style.clipPath = `circle(${RX * ie}px at 50% 50%)`;
        workspace.style.setProperty("--portal-radius", `${RX * ie}px`);
        doc.documentElement.style.overflow = "hidden";
        doc.documentElement.style.scrollBehavior = "auto";
      } else {
        workspace.classList.remove("warp-workspace");
        workspace.removeAttribute("style");
        panels.forEach(({ element }) => element.removeAttribute("style"));
        const header = doc.querySelector<HTMLElement>(".topbar");
        header?.removeAttribute("style");
        doc.documentElement.style.overflow = savedOverflow;
        doc.documentElement.style.scrollBehavior = savedScrollBehavior;
        panels = [];
      }

      const becameOpen = isOpen && !opened;
      const beganLeaving = opened && !isOpen;
      opened = isOpen;
      gate.classList.toggle("is-open", opened);
      landingFrame.setAttribute("aria-hidden", String(opened || (wpT === 1 && wp > 0)));
      if (backButton) backButton.tabIndex = opened ? 0 : -1;
      if (becameOpen) backButton?.focus({ preventScroll: true });
      if (beganLeaving) gate.classList.add("is-warping");

      const elapsed = Math.max(0, (wp - entryStart) * duration);
      if (ip > 0.12 && !entered) {
        entered = true;
        if (!panelsMeasured) {
          measurePanels();
          panelsMeasured = true;
        }
        setWorkspaceState("ws:enter");
      }
      if (entered && active) {
        applyPanelProgress(elapsed, true);
        if (elapsed >= 0.38 && !cueSent) {
          cueSent = true;
          win.dispatchEvent(new Event("neuroquant:entry-cue"));
        }
      } else if (active) {
        applyPanelProgress(0, true);
      }
      if (workspacePrepared && lastTarget === 1 && wpT === 0 && wp === 0 && debugProgress === null) {
        gate.classList.remove("is-warping", "is-open");
        landingFrame.setAttribute("aria-hidden", "false");
        setLandingState(false);
        landingWindow.postMessage({ type: "warp:focus-launch" }, origin);
        entered = false;
        cueSent = false;
        panelsMeasured = false;
        workspacePrepared = false;
      }
      lastTarget = wpT;

      ring.style.width = `${2 * RX * ie}px`;
      ring.style.height = `${2 * RX * ie}px`;
      // Fade the rim to zero at full aperture so it reappears seamlessly
      // when the closing transition reverses from the open state.
      ring.style.opacity = String(0.9 * (1 - ip * ip));
      ring.style.setProperty("--ring-width", `${1.5 + 9 * (1 - ip)}px`);
      ring.style.display = ip > 0 && !opened ? "block" : "none";
      const rotations = [wp * 348.75, -wp * 348.75, wp * 242.6];
      ringLayers.forEach((layer, index) => {
        layer.style.transform = `rotate(${rotations[index] ?? 0}deg)`;
      });

      landingWindow.postMessage({ type: "warp:progress", wp, WE, ZM, SPIN, ip, ie, opened, active }, origin);
      if (opened) gate.classList.remove("is-warping");
      animationFrame = win.requestAnimationFrame(frame);
    };

    win.addEventListener("message", onMessage);
    win.addEventListener("keydown", onKeyDown, true);
    backButton?.addEventListener("click", leave);
    animationFrame = win.requestAnimationFrame(frame);

    return () => {
      destroyed = true;
      win.cancelAnimationFrame(animationFrame);
      win.removeEventListener("message", onMessage);
      win.removeEventListener("keydown", onKeyDown, true);
      backButton?.removeEventListener("click", leave);
      workspace.classList.remove("warp-workspace");
      workspace.removeAttribute("style");
      gate.classList.remove("is-warping", "is-open");
      doc.documentElement.style.overflow = savedOverflow;
      doc.documentElement.style.scrollBehavior = savedScrollBehavior;
      setLandingState(false);
    };
  }, []);

  return (
    <Fragment>
      <div ref={gateRef} className="orbital-iframe-gate">
        <iframe title="Orbital Alpha" src="/orbital-alpha.html" />
      </div>
      <div className="warp-portal-ring" aria-hidden="true">
        <span className="warp-portal-ring__layer warp-portal-ring__layer--one" />
        <span className="warp-portal-ring__layer warp-portal-ring__layer--two" />
        <span className="warp-portal-ring__layer warp-portal-ring__layer--three" />
      </div>
    </Fragment>
  );
}
