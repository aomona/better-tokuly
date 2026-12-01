// Exact Web Native Module ABI v1 for Tokuly (`apps/mobile/modules/web/index.js`).
// Implements `tokuly-map` and `tokuly-rtc-view` custom elements plus `later(request)`
// handlers for `tokuly-status`, `tokuly-web-data`, `tokuly-trim`, and `tokuly-call-deadline`.

export const abi = 1;

export const roster = {
  "tokuly-map": { snapshot: false },
  "tokuly-rtc-view": { snapshot: false },
};

const MODULES = [
  "tokuly-map",
  "tokuly-rtc-view",
  "tokuly-trim",
  "tokuly-call-deadline",
  "tokuly-web-data",
];

let hostHooks = {
  changed: () => {},
  agent: false,
  now: () => Date.now(),
};

const pendingDeadlines = new Map();

function parseProps(propsJson) {
  try {
    const parsed = JSON.parse(propsJson || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function isDarkScheme() {
  try {
    return Boolean(
      typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
  } catch {
    return false;
  }
}

function renderMapView(box, props) {
  const dark = isDarkScheme();
  const mode = String(props.mode || "map");
  const latNum = Number.parseFloat(String(props.lat ?? "35.6595"));
  const lngNum = Number.parseFloat(String(props.lng ?? "139.7006"));
  const lat = Number.isFinite(latNum) ? latNum.toFixed(4) : "35.6595";
  const lng = Number.isFinite(lngNum) ? lngNum.toFixed(4) : "139.7006";
  const pinsCount = Math.max(0, Number.parseInt(String(props.pins ?? "0"), 10) || 0);
  const locality = String(props.locality || "東京エリア");

  const modeBadge =
    mode === "fog" ? "未踏霧マップ" : mode === "heatmap" ? "モーメントマップ" : "ライブマップ";

  const bgColor = dark ? "#141022" : "#ebe6fa";
  const roadMinor = dark ? "#241d3d" : "#ffffff";
  const roadMajor = dark ? "#322857" : "#dcd3f7";
  const parkFill = dark ? "#183329" : "#daf5b3";
  const waterFill = dark ? "#152b47" : "#bce3ff";
  const ink = dark ? "#f6f3ff" : "#17122b";

  box.style.position = "relative";
  box.style.overflow = "hidden";
  box.style.background = bgColor;
  box.style.color = ink;

  const pinSvg =
    pinsCount > 0
      ? `<g transform="translate(260, 190)">
           <circle cx="0" cy="0" r="18" fill="#ffffff" stroke="${ink}" stroke-width="3"/>
           <circle cx="0" cy="0" r="13" fill="#ff5c9d"/>
           <text x="0" y="5" text-anchor="middle" font-size="12" font-weight="900" fill="#ffffff">${pinsCount}</text>
         </g>`
      : "";

  const heatSvg =
    mode === "heatmap"
      ? `<circle cx="145" cy="175" r="56" fill="#7859f7" opacity="0.22"/>
         <circle cx="245" cy="240" r="44" fill="#ff5c9d" opacity="0.22"/>`
      : "";

  box.innerHTML = `
    <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;display:block;" aria-hidden="true">
      <rect width="400" height="500" fill="${bgColor}"/>
      <path d="M -20 95 Q 110 60 220 120 T 430 90 L 430 145 Q 290 175 190 145 T -20 135 Z" fill="${waterFill}" opacity="0.9"/>
      <rect x="36" y="180" width="110" height="82" rx="18" fill="${parkFill}"/>
      <rect x="265" y="290" width="96" height="90" rx="20" fill="${parkFill}"/>
      <g stroke="${roadMinor}" stroke-width="7" stroke-linecap="round" fill="none">
        <path d="M 0 65 L 400 45"/>
        <path d="M 0 215 L 400 205"/>
        <path d="M 0 340 L 400 325"/>
        <path d="M 0 430 L 400 445"/>
        <path d="M 75 0 L 65 500"/>
        <path d="M 195 0 L 210 500"/>
        <path d="M 315 0 L 305 500"/>
      </g>
      <g stroke="${roadMajor}" stroke-width="11" stroke-linecap="round" fill="none">
        <path d="M -10 280 Q 170 250 410 270"/>
        <path d="M 140 -10 Q 155 240 135 510"/>
      </g>
      ${heatSvg}
      <g transform="translate(198, 252)">
        <circle cx="0" cy="0" r="28" fill="#7859f7" opacity="0.22"/>
        <circle cx="0" cy="0" r="14" fill="#ffffff" stroke="#17122b" stroke-width="3"/>
        <circle cx="0" cy="0" r="8" fill="#7859f7"/>
      </g>
      <text x="198" y="302" text-anchor="middle" font-size="11" font-weight="800" fill="${ink}" opacity="0.55">${modeBadge} · ${locality}${latNum !== 0 || lngNum !== 0 ? ` (${lat}, ${lng})` : ""}</text>
      ${pinSvg}
    </svg>
  `;
}

function renderRtcView(box, props) {
  const dark = isDarkScheme();
  const kind = String(props.kind || "live");
  const roomId = String(props.roomId || "room");
  const status = String(props.roomStatus || props.status || "ready");
  const cameraOn = String(props.cameraOn ?? "false") === "true";
  const micOn = String(props.micOn ?? "true") === "true";
  const participants = String(props.participants ?? "1");

  const kindLabel =
    kind === "call"
      ? "1対1/グループ通話"
      : kind === "space"
        ? "音声スペース"
        : "ライブ配信ステージ";

  box.style.background = dark
    ? "linear-gradient(135deg, #141926 0%, #231b38 100%)"
    : "linear-gradient(135deg, #f3f4f6 0%, #ede9fe 100%)";
  box.style.color = dark ? "#f9fafb" : "#111827";
  box.style.borderColor = status === "live" || status === "connected" ? "#6d4ef5" : "#a1a1aa";

  box.replaceChildren();
  const title = document.createElement("div");
  title.textContent = `${kindLabel} · ${status}`;
  title.style.cssText =
    "font-size:0.85rem;font-weight:700;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";

  const meta = document.createElement("div");
  meta.textContent = `ID: ${roomId} · 参加 ${participants} · カメラ:${cameraOn ? "ON" : "OFF"} · マイク:${micOn ? "ON" : "OFF"}`;
  meta.style.cssText =
    "font-size:0.75rem;opacity:0.88;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";

  box.append(title, meta);
}

export function create(tag, element, propsJson, event) {
  const props = parseProps(propsJson);
  const root = element.shadowRoot ?? element.attachShadow({ mode: "open" });
  const box = document.createElement("div");
  const isMap = tag === "tokuly-map";
  box.style.cssText = [
    "box-sizing:border-box",
    "width:100%",
    "height:100%",
    isMap ? "padding:0" : "padding:10px 12px",
    isMap ? "border-radius:0" : "border-radius:12px",
    isMap ? "border:none" : "border-width:1px;border-style:solid",
    "display:flex",
    "flex-direction:column",
    "justify-content:center",
    "gap:4px",
    "overflow:hidden",
    "pointer-events:none",
    "font-family:system-ui,-apple-system,sans-serif",
  ].join(";");
  root.replaceChildren(box);

  const handle = { tag, box, event, props };
  if (tag === "tokuly-map") {
    renderMapView(box, props);
  } else if (tag === "tokuly-rtc-view") {
    renderRtcView(box, props);
  }

  if (typeof event === "function") {
    event(7);
  }
  return handle;
}

export function setProps(handle, propsJson) {
  if (!handle) return;
  const props = parseProps(propsJson);
  handle.props = props;
  if (handle.tag === "tokuly-map") {
    renderMapView(handle.box, props);
  } else if (handle.tag === "tokuly-rtc-view") {
    renderRtcView(handle.box, props);
  }
}

export function snapshot() {}

export function destroy(handle) {
  if (!handle) return;
  if (handle.box?.parentNode) {
    handle.box.replaceChildren();
  }
}

export function connect(hooks) {
  if (hooks && typeof hooks === "object") {
    hostHooks = {
      changed: typeof hooks.changed === "function" ? hooks.changed : () => {},
      agent: Boolean(hooks.agent),
      now: typeof hooks.now === "function" ? hooks.now : () => Date.now(),
    };
  }
}

export async function later(request) {
  const req = request && typeof request === "object" ? request : {};
  const mod = String(req.module ?? "tokuly-status");
  const method = String(req.method ?? "");

  if (mod === "tokuly-status") {
    return {
      ok: true,
      customModulesLoaded: true,
      platform: "web",
      modules: [...MODULES],
    };
  }

  if (mod === "tokuly-web-data" && method === "clearAll") {
    try {
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.clear();
      }
      if (typeof caches !== "undefined" && typeof caches.keys === "function") {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
      return { ok: true, cleared: true, platform: "web" };
    } catch (error) {
      return {
        ok: false,
        cleared: false,
        platform: "web",
        error: String(error instanceof Error ? error.message : error),
      };
    }
  }

  if (mod === "tokuly-trim" && method === "trim") {
    const uri = String(req.uri ?? "").trim();
    const startMs = Number(req.startMs);
    const endMs = Number(req.endMs);
    if (!uri) {
      return { ok: false, error: "対象の動画URIが空です。", platform: "web" };
    }
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || startMs < 0 || endMs <= startMs) {
      return {
        ok: false,
        error: "トリム範囲（startMs < endMs）が不正です。",
        platform: "web",
      };
    }
    return {
      ok: true,
      outputUri: uri,
      startMs: Math.round(startMs),
      endMs: Math.round(endMs),
      durationMs: Math.round(endMs - startMs),
      mode: "web-spec",
      platform: "web",
    };
  }

  if (mod === "tokuly-call-deadline") {
    const callId = String(req.callId ?? "").trim();
    if (!callId) {
      return { ok: false, error: "callId が空です。", platform: "web" };
    }
    const existing = pendingDeadlines.get(callId);
    if (existing !== undefined) {
      clearTimeout(existing);
      pendingDeadlines.delete(callId);
    }

    if (method === "cancel") {
      return { ok: true, callId, cancelled: true, platform: "web" };
    }

    if (method === "endRingingAt") {
      const atMillis = Number(req.atMillis);
      const delayMs = Number.isFinite(atMillis) ? Math.max(0, atMillis - hostHooks.now()) : 30000;
      const boundedDelay = hostHooks.agent ? Math.min(delayMs, 50) : delayMs;
      const timer = setTimeout(() => {
        pendingDeadlines.delete(callId);
        try {
          hostHooks.changed("tokuly-call-deadline");
        } catch {}
      }, boundedDelay);
      pendingDeadlines.set(callId, timer);
      return {
        ok: true,
        callId,
        scheduled: true,
        delayMs: Math.round(delayMs),
        platform: "web",
      };
    }
  }

  return { ok: false, error: `Unsupported native request: ${mod}/${method}`, platform: "web" };
}
