import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { adsAllowed, CONSENT_CHANGE_EVENT } from "@/lib/consent";
import { trackEvent } from "@/lib/analytics";

/**
 * Adsterra ad units for freegeotagger.com.
 *
 * Serving model (Dec 2026 audit fix): banners load from same-origin static
 * frames in client/public/ad-frames/ so the ad request carries this domain as
 * its Referer and does not inherit the page CSP the way srcDoc frames do.
 * The .htaccess CSP allows https: for script/frame/img/connect because
 * Adsterra serving hosts rotate; other directives stay strict.
 *
 * Guardrails: no Social Bar (deleted — notification-style creatives look like
 * scareware on a privacy tool); popunder only on /blog/* routes, at most once
 * per 24h, never on tool pages; EEA/UK visitors get slots only after consent
 * (see lib/consent.ts). Empty slots collapse after 8s and the "Advertisement"
 * label only shows once a slot actually fills.
 */

const NATIVE_KEY = "167abe101dc49f0b1f83907503d24724";
const NATIVE_CONTAINER_ID = `container-${NATIVE_KEY}`;
const NATIVE_SRC = "https://pl31849741.profitableratecpmnetwork.com/${NATIVE_KEY}/invoke.js";
const POPUNDER_SRC = "https://pl31849740.profitableratecpmnetwork.com/9b/58/bf/9b58bf0299849cb1cd2af305c2fbce70.js";

type Fill = "loading" | "filled" | "empty";

/** Re-render when the visitor makes/changes a consent choice. */
function useAdsAllowed(): boolean {
  const [allowed, setAllowed] = useState<boolean>(() =>
    typeof window === "undefined" ? false : adsAllowed(),
  );
  useEffect(() => {
    const update = () => setAllowed(adsAllowed());
    update();
    window.addEventListener(CONSENT_CHANGE_EVENT, update);
    return () => window.removeEventListener(CONSENT_CHANGE_EVENT, update);
  }, []);
  return allowed;
}

/** Poll a fill check; collapse the slot if nothing rendered within 8s. */
function useFill(check: () => boolean, deps: unknown[]): Fill {
  const [state, setState] = useState<Fill>("loading");
  useEffect(() => {
    setState("loading");
    const start = Date.now();
    const id = window.setInterval(() => {
      let filled = false;
      try { filled = check(); } catch { filled = false; }
      if (filled) {
        setState("filled");
        window.clearInterval(id);
      } else if (Date.now() - start > 8000) {
        setState("empty");
        window.clearInterval(id);
      }
    }, 500);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

function useAdSlotEvent(slot: string, fill: Fill, pathname: string) {
  const sent = useRef<string | null>(null);
  useEffect(() => {
    if (fill === "loading") return;
    const key = `${slot}:${pathname}`;
    if (sent.current === key) return;
    sent.current = key;
    trackEvent("ad_slot", { slot, filled: fill === "filled" });
  }, [fill, slot, pathname]);
}

function AdLabel() {
  return (
    <span className="mb-1 block text-center text-[10px] font-medium uppercase tracking-widest text-muted-foreground/60">
      Advertisement
    </span>
  );
}

function BannerFrame({ size, width, height, className = "" }: {
  size: string; width: number; height: number; className?: string;
}) {
  const [pathname] = useLocation();
  const allowed = useAdsAllowed();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const fill = useFill(() => {
    const d = frameRef.current?.contentDocument;
    return !!d && Array.from(d.querySelectorAll("iframe,img,a")).some(
      (e) => (e as HTMLElement).offsetHeight > 20,
    );
  }, [pathname, allowed]);
  useAdSlotEvent(`banner_${size}`, fill, pathname);

  if (!allowed || fill === "empty") return null;
  return (
    <div
      className={`not-prose my-8 flex flex-col items-center ${className}`}
      role="complementary"
      aria-label="Advertisement"
      data-testid={`adsterra-banner-${size}`}
      style={{ minHeight: height }}
    >
      {fill === "filled" && <AdLabel />}
      <iframe
        key={pathname}
        ref={frameRef}
        title="Advertisement"
        src={`/ad-frames/${size}.html`}
        width={width}
        height={height}
        scrolling="no"
        loading="lazy"
        style={{ border: 0, display: "block", maxWidth: "100%" }}
      />
    </div>
  );
}

/** 300x250 medium rectangle (blog articles). */
export function AdsterraRectangle({ className = "" }: { className?: string }) {
  return <BannerFrame size="300x250" width={300} height={250} className={className} />;
}

/** 728x90 leaderboard, desktop only (>=768px); renders nothing below that. */
export function AdsterraLeaderboard({ className = "" }: { className?: string }) {
  const [isDesktop, setIsDesktop] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  if (!isDesktop) return null;
  return <BannerFrame size="728x90" width={728} height={90} className={className} />;
}

/**
 * Adsterra native banner. The container div renders first; the loader script
 * is inserted immediately before it so the container exists when it runs.
 * One native slot per page (duplicate container IDs break the unit).
 */
export function AdsterraNative({ className = "" }: { className?: string }) {
  const [pathname] = useLocation();
  const allowed = useAdsAllowed();
  const wrapRef = useRef<HTMLDivElement>(null);
  const fill = useFill(() => {
    const c = document.getElementById(NATIVE_CONTAINER_ID);
    return (c?.offsetHeight ?? 0) > 50;
  }, [pathname, allowed]);
  useAdSlotEvent("native", fill, pathname);

  useEffect(() => {
    if (!allowed) return;
    const container = document.getElementById(NATIVE_CONTAINER_ID);
    if (!container || !container.parentElement) return;
    container.innerHTML = "";
    const script = document.createElement("script");
    script.async = true;
    script.setAttribute("data-cfasync", "false");
    script.src = NATIVE_SRC;
    container.parentElement.insertBefore(script, container);
    return () => {
      script.remove();
      container.innerHTML = "";
    };
  }, [pathname, allowed]);

  if (!allowed || fill === "empty") return null;
  return (
    <div
      ref={wrapRef}
      className={`not-prose my-8 ${className}`}
      role="complementary"
      aria-label="Advertisement"
      data-testid="adsterra-native"
    >
      {fill === "filled" && <AdLabel />}
      <div id={NATIVE_CONTAINER_ID} />
    </div>
  );
}

/**
 * Popunder: blog articles only, at most once per 24 hours per browser, and
 * only where ads are allowed. Never on tool pages — it fires on the next
 * click, which on a tool page means "Download" or the file picker.
 */
export function AdsterraPopunder() {
  const [pathname] = useLocation();
  const allowed = useAdsAllowed();
  useEffect(() => {
    if (!allowed || !pathname.startsWith("/blog/")) return;
    try {
      const last = Number(localStorage.getItem("fgt-popunder-ts") || 0);
      if (Date.now() - last < 24 * 60 * 60 * 1000) return;
      localStorage.setItem("fgt-popunder-ts", String(Date.now()));
    } catch {
      return; // storage unavailable: do not fire blind
    }
    const script = document.createElement("script");
    script.src = POPUNDER_SRC;
    document.body.appendChild(script);
    return () => { script.remove(); };
  }, [pathname, allowed]);
  return null;
}
