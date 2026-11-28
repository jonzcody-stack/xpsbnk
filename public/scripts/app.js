(function () {
  // 1. Theme (Dark / Light / System) Controller
  const THEME_KEY = "xps-theme";

  function applyTheme(value) {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const html = document.documentElement;
    const effective = value || "dark";

    if (meta) {
      meta.content = effective;
    }

    const prefersLight = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
    const isLight = effective === "light" || (effective === "light dark" && prefersLight);

    html.classList.toggle("light", isLight);
    html.classList.toggle("dark", !isLight);
    html.setAttribute("data-theme", isLight ? "light" : "dark");

    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.setAttribute("aria-pressed", !isLight ? "true" : "false");
      const sun = btn.querySelector("[data-icon-sun]");
      const moon = btn.querySelector("[data-icon-moon]");
      if (sun) sun.classList.toggle("hidden", !isLight);
      if (moon) moon.classList.toggle("hidden", isLight);
    });

    document.querySelectorAll("[data-theme-choice]").forEach((btn) => {
      const active = btn.dataset.themeChoice === effective;
      btn.classList.toggle("ring-2", active);
      btn.classList.toggle("ring-mint-500", active);
    });
  }

  function setTheme(value) {
    try {
      if (value === "light dark") {
        localStorage.removeItem(THEME_KEY);
      } else {
        localStorage.setItem(THEME_KEY, value);
      }
    } catch (_) {}
    applyTheme(value);
  }

  function initTheme() {
    let saved = "dark";
    try {
      saved = localStorage.getItem(THEME_KEY) || "dark";
    } catch (_) {}
    applyTheme(saved);

    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const isCurrentlyLight = document.documentElement.classList.contains("light");
        setTheme(isCurrentlyLight ? "dark" : "light");
      });
    });

    document.querySelectorAll("[data-theme-choice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setTheme(btn.dataset.themeChoice);
      });
    });

    window.addEventListener("storage", (e) => {
      if (e.key === THEME_KEY) {
        applyTheme(e.newValue || "dark");
      }
    });
  }

  // 2. Network & Offline Resilience Banner + Fetch Helper
  function initNetworkMonitor() {
    const banner = document.getElementById("xps-offline-banner");
    const syncStatus = () => {
      if (!banner) return;
      banner.classList.toggle("hidden", navigator.onLine !== false);
    };
    window.addEventListener("online", syncStatus);
    window.addEventListener("offline", syncStatus);
    syncStatus();
  }

  window.xpsFetch = async function (url, options = {}, timeoutMs = 12000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          ...(options.headers || {}),
        },
      });
      clearTimeout(timer);
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || `Request failed (${response.status})`);
      }
      return data;
    } catch (err) {
      clearTimeout(timer);
      if (err.name === "AbortError") {
        throw new Error("Network request timed out. Please check your connection and try again.");
      }
      if (!navigator.onLine) {
        throw new Error("You appear to be offline. Reconnect to the internet and try again.");
      }
      throw err;
    }
  };

  // 3. Accessible Validation & ARIA Sync (Modern Web Guidance)
  function initValidation() {
    const announcer = document.createElement("div");
    announcer.setAttribute("aria-live", "polite");
    announcer.className = "visually-hidden";
    document.body.appendChild(announcer);

    const dirtyState = new WeakMap();
    const supportsUserInvalid = (() => {
      try {
        return CSS.supports("selector(:user-invalid)");
      } catch (_) {
        return false;
      }
    })();

    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
      else el.removeAttribute("aria-describedby");
    };

    const syncField = (el, announce = false) => {
      if (!el.matches || !el.matches("input, select, textarea")) return;
      const isValid = el.validity ? el.validity.valid : true;
      const state = dirtyState.get(el);
      const showInvalid = supportsUserInvalid
        ? el.matches(":user-invalid")
        : Boolean(state && state.show && !isValid);

      if (!supportsUserInvalid && state && state.show) {
        el.classList.toggle("user-invalid-fallback", !isValid);
        el.classList.toggle("user-valid-fallback", isValid);
      }

      el.setAttribute("aria-invalid", showInvalid ? "true" : "false");
      linkError(el, showInvalid);

      if (showInvalid && announce && el.dataset.error) {
        const errEl = document.getElementById(el.dataset.error);
        if (errEl) {
          announcer.textContent = errEl.textContent.trim();
        }
      }
    };

    document.querySelectorAll("input, select, textarea").forEach((el) => {
      if (!el.hasAttribute("aria-invalid")) {
        el.setAttribute("aria-invalid", "false");
      }
    });

    document.addEventListener(
      "blur",
      (e) => {
        const el = e.target;
        if (!el.matches?.("input, select, textarea")) return;
        const st = dirtyState.get(el) || { interacted: false, show: false };
        if (st.interacted) {
          st.show = true;
          dirtyState.set(el, st);
        }
        syncField(el, true);
      },
      true
    );

    document.addEventListener("input", (e) => {
      const el = e.target;
      if (!el.matches?.("input, select, textarea")) return;
      const st = dirtyState.get(el) || { interacted: false, show: false };
      st.interacted = true;
      dirtyState.set(el, st);
      if (el.setCustomValidity) el.setCustomValidity("");
      syncField(el, false);
    });

    document.addEventListener(
      "invalid",
      (e) => {
        const el = e.target;
        dirtyState.set(el, { interacted: true, show: true });
        syncField(el, false);
      },
      true
    );

    // Double-submit guard on valid form submission
    document.addEventListener("submit", (e) => {
      const form = e.target;
      if (!(form instanceof HTMLFormElement)) return;
      if (!form.checkValidity()) return;
      const btn = form.querySelector('button[type="submit"][data-loading-text]');
      if (btn && !btn.disabled) {
        btn.disabled = true;
        btn.dataset.originalText = btn.innerHTML;
        btn.innerHTML = `<span class="inline-flex items-center gap-2"><svg class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path></svg>${btn.dataset.loadingText}</span>`;
      }
    });
  }

  // 4. Dashboard Sidebar Drawer & Alert Dismiss
  function initNavigationAndAlerts() {
    const drawer = document.getElementById("xps-sidebar");
    const backdrop = document.getElementById("xps-sidebar-backdrop");
    const openBtn = document.getElementById("xps-sidebar-open");
    const closeBtn = document.getElementById("xps-sidebar-close");

    const setDrawer = (open) => {
      if (!drawer) return;
      drawer.classList.toggle("-translate-x-full", !open);
      if (backdrop) backdrop.classList.toggle("hidden", !open);
      if (openBtn) openBtn.setAttribute("aria-expanded", open ? "true" : "false");
    };

    if (openBtn) openBtn.addEventListener("click", () => setDrawer(true));
    if (closeBtn) closeBtn.addEventListener("click", () => setDrawer(false));
    if (backdrop) backdrop.addEventListener("click", () => setDrawer(false));

    document.querySelectorAll("[data-dismiss-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = document.querySelector(btn.dataset.dismissTarget);
        if (target) target.remove();
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initNetworkMonitor();
    initValidation();
    initNavigationAndAlerts();
  });
})();
