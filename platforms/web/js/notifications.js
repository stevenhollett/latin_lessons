/**
 * Non-blocking in-page toast/banner notifications ($NO_BROWSER_ALERTS)
 * and deployed version.json update checker ($RELEASE_VERSION).
 */

export function showToast({
  message,
  type = "info",
  critical = false,
  actionLabel = null,
  onAction = null,
  timeoutMs = 4500,
}) {
  const region = document.getElementById("toast-region");
  if (!region) return null;

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.setAttribute("role", critical ? "alert" : "status");

  const body = document.createElement("div");
  body.className = "toast-body";
  const text = document.createElement("span");
  text.textContent = message;
  body.appendChild(text);

  if (actionLabel && typeof onAction === "function") {
    const actionBtn = document.createElement("button");
    actionBtn.type = "button";
    actionBtn.className = "btn btn-primary btn-sm";
    actionBtn.textContent = actionLabel;
    actionBtn.addEventListener("click", async () => {
      actionBtn.disabled = true;
      try {
        await onAction(actionBtn);
      } finally {
        if (toast.isConnected) toast.remove();
      }
    });
    body.appendChild(actionBtn);
  }

  const dismiss = document.createElement("button");
  dismiss.type = "button";
  dismiss.className = "close-btn";
  dismiss.setAttribute("aria-label", "Dismiss notification");
  dismiss.textContent = "×";
  dismiss.addEventListener("click", () => toast.remove());

  toast.append(body, dismiss);
  region.appendChild(toast);

  if (!critical && timeoutMs > 0) {
    window.setTimeout(() => {
      if (toast.isConnected) toast.remove();
    }, timeoutMs);
  }

  return toast;
}

export async function forceUpdateReload(targetVersion, actionBtn = null) {
  if (actionBtn) {
    actionBtn.textContent = "Updating…";
  }
  try {
    const pageUrl = new URL(window.location.href);
    pageUrl.search = "";
    pageUrl.hash = "";
    const indexUrl = new URL("./index.html", pageUrl);
    await Promise.allSettled([
      fetch(pageUrl.toString(), { cache: "reload" }),
      fetch(indexUrl.toString(), { cache: "reload" }),
    ]);
  } catch {
    // Proceed to cache-busted navigation even if pre-revalidation fetch fails
  }
  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set("v", targetVersion);
  nextUrl.searchParams.set("t", String(Date.now()));
  window.location.replace(nextUrl.toString());
}

export function initVersionChecker(currentVersion) {
  let lastChecked = 0;
  let notifiedVersion = null;

  async function check() {
    const now = Date.now();
    if (now - lastChecked < 60_000) return;
    lastChecked = now;

    try {
      const res = await fetch(`./version.json?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.version && data.version !== currentVersion && data.version !== notifiedVersion) {
        notifiedVersion = data.version;
        showToast({
          message: `A newer version (v${data.version}) is available.`,
          type: "info",
          critical: true,
          actionLabel: "Refresh to update",
          onAction: (btn) => forceUpdateReload(data.version, btn),
        });
      }
    } catch {
      // Offline or local file mode: ignore silently
    }
  }

  check();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      check();
    }
  });
}
