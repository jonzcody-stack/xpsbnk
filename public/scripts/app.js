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
      const forceLive = el.hasAttribute("data-available-balance") && Boolean(state && state.show && !isValid);
      const showInvalid = supportsUserInvalid
        ? el.matches(":user-invalid") || forceLive
        : Boolean(state && state.show && !isValid);

      if (!supportsUserInvalid && state && state.show) {
        el.classList.toggle("user-invalid-fallback", !isValid);
        el.classList.toggle("user-valid-fallback", isValid);
      } else if (el.hasAttribute("data-available-balance")) {
        el.classList.toggle("user-invalid-fallback", forceLive);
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

    const syncBalanceAmountField = (el) => {
      if (!el || !el.hasAttribute || !el.hasAttribute("data-available-balance")) return;
      const balance = Number(el.dataset.availableBalance || 0);
      const unverifiedLimit = Number(el.dataset.unverifiedLimit || 0);
      const raw = String(el.value || "").trim();
      const errEl = el.dataset.error ? document.getElementById(el.dataset.error) : null;
      const hintEl = document.querySelector(`[data-balance-hint="${el.id}"]`);
      const fmt = (n) =>
        "$" +
        Number(n || 0).toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });

      if (!raw) {
        el.setCustomValidity("");
        if (errEl) {
          errEl.textContent = `Enter an amount up to ${fmt(
            unverifiedLimit > 0 ? Math.min(balance, unverifiedLimit) : balance
          )}.`;
        }
        if (hintEl) {
          hintEl.textContent =
            balance <= 0
              ? "Your available balance is $0.00. Fund your account to transact."
              : `Enter an amount less than or equal to ${fmt(balance)}.`;
          hintEl.classList.remove("text-mint-500", "text-amber-400");
          hintEl.classList.add(balance <= 0 ? "text-amber-400" : "xps-muted");
        }
        return;
      }

      const val = Number(raw);
      let customMsg = "";
      if (!Number.isFinite(val) || val <= 0) {
        customMsg = "Please enter an amount greater than $0.00.";
      } else if (balance <= 0) {
        customMsg = "Your available balance is $0.00. Please fund your account first.";
      } else if (val > balance) {
        customMsg = `Amount (${fmt(val)}) exceeds your available balance (${fmt(
          balance
        )}). Please enter an amount less than or equal to ${fmt(balance)}.`;
      } else if (unverifiedLimit > 0 && val > unverifiedLimit) {
        customMsg = `Unverified accounts are limited to ${fmt(
          unverifiedLimit
        )} per transfer. Verify your email in Profile to send more.`;
      }

      el.setCustomValidity(customMsg);
      if (errEl && customMsg) {
        errEl.textContent = customMsg;
      }

      if (hintEl) {
        if (customMsg) {
          hintEl.textContent = "";
        } else {
          const remaining = Math.max(0, Number((balance - val).toFixed(2)));
          hintEl.textContent = `Within available balance • Remaining after transaction: ${fmt(
            remaining
          )}`;
          hintEl.classList.remove("xps-muted", "text-amber-400");
          hintEl.classList.add("text-mint-500");
        }
      }
    };

    document.querySelectorAll("input, select, textarea").forEach((el) => {
      if (!el.hasAttribute("aria-invalid")) {
        el.setAttribute("aria-invalid", "false");
      }
      if (el.hasAttribute("data-available-balance")) {
        syncBalanceAmountField(el);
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
        syncBalanceAmountField(el);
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
      syncBalanceAmountField(el);
      if (el.hasAttribute("data-available-balance") && el.validity && !el.validity.valid) {
        st.show = true;
        dirtyState.set(el, st);
        if (!supportsUserInvalid) {
          el.classList.add("user-invalid-fallback");
        }
      }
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

  // 5. Dashboard Balance & History Visibility Toggle
  function initBalancePrivacyToggle() {
    const STORAGE_KEY = "xps-hide-balances";
    const toggles = document.querySelectorAll("[data-balance-eye-toggle]");
    const maskables = document.querySelectorAll("[data-maskable-amount]");
    if (!toggles.length || !maskables.length) return;

    const applyMaskState = (hidden) => {
      maskables.forEach((el) => {
        if (!el.dataset.rawValue) {
          el.dataset.rawValue = el.textContent.trim();
        }
        el.textContent = hidden ? el.dataset.maskValue || "••••••" : el.dataset.rawValue;
      });

      toggles.forEach((btn) => {
        btn.setAttribute("aria-pressed", hidden ? "true" : "false");
        btn.setAttribute(
          "aria-label",
          hidden ? "Show account balance and transaction amounts" : "Hide account balance and transaction amounts"
        );
        const openIcon = btn.querySelector("[data-eye-open]");
        const closedIcon = btn.querySelector("[data-eye-closed]");
        const label = btn.querySelector("[data-eye-label]");
        if (openIcon) openIcon.classList.toggle("hidden", hidden);
        if (closedIcon) closedIcon.classList.toggle("hidden", !hidden);
        if (label) label.textContent = hidden ? "Show Amounts" : "Hide Amounts";
      });
    };

    let isHidden = false;
    try {
      isHidden = localStorage.getItem(STORAGE_KEY) === "1";
    } catch (_) {}
    applyMaskState(isHidden);

    toggles.forEach((btn) => {
      btn.addEventListener("click", () => {
        isHidden = !isHidden;
        try {
          localStorage.setItem(STORAGE_KEY, isHidden ? "1" : "0");
        } catch (_) {}
        applyMaskState(isHidden);
      });
    });
  }

  // 6. Dashboard Notifications Bell & Mark-as-Read
  function initNotifications() {
    const popover = document.getElementById("xps-notif-menu");
    const trigger = document.querySelector("[data-notif-trigger]");
    if (!popover || !trigger) return;

    const badge = document.querySelector("[data-notif-badge]");
    const countLabel = popover.querySelector("[data-notif-count-label]");
    const markAllBtn = popover.querySelector("[data-notif-mark-all]");

    const syncUnreadUI = (count) => {
      const safe = Math.max(0, Number(count) || 0);
      if (badge) {
        badge.textContent = safe > 99 ? "99+" : String(safe);
        badge.classList.toggle("hidden", safe === 0);
      }
      if (countLabel) {
        countLabel.textContent = safe > 0 ? `${safe} unread` : "All caught up";
      }
      if (markAllBtn) {
        markAllBtn.classList.toggle("hidden", safe === 0);
      }
      trigger.setAttribute("aria-label", safe > 0 ? `Notifications (${safe} unread)` : "Notifications");
    };

    const setItemRead = (item) => {
      item.dataset.notifUnread = "0";
      item.classList.remove("bg-mint-500/5");
      item.classList.add("opacity-75");
      const dot = item.querySelector("[data-notif-dot]");
      if (dot) {
        dot.classList.remove("bg-mint-500");
        dot.classList.add("bg-transparent");
      }
    };

    popover.querySelectorAll("[data-notif-item]").forEach((item) => {
      item.addEventListener("click", async () => {
        if (item.dataset.notifUnread !== "1") return;
        const id = item.dataset.notifId;
        if (!id) return;
        try {
          const data = await window.xpsFetch(`/account/notifications/${encodeURIComponent(id)}/read`, {
            method: "POST",
          });
          if (data && data.ok) {
            setItemRead(item);
            syncUnreadUI(data.unreadCount);
          }
        } catch (_) {}
      });
    });

    if (markAllBtn) {
      markAllBtn.addEventListener("click", async () => {
        const prevText = markAllBtn.textContent;
        markAllBtn.disabled = true;
        markAllBtn.textContent = "Updating...";
        try {
          const data = await window.xpsFetch("/account/notifications/read-all", {
            method: "POST",
          });
          if (data && data.ok) {
            popover.querySelectorAll('[data-notif-item][data-notif-unread="1"]').forEach(setItemRead);
            syncUnreadUI(0);
          }
        } catch (_) {
          // Keep current state if request fails
        } finally {
          markAllBtn.disabled = false;
          markAllBtn.textContent = prevText;
        }
      });
    }

    // Fallback toggle for browsers without native Popover API
    if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
      popover.classList.add("hidden");
      trigger.addEventListener("click", (e) => {
        e.stopPropagation();
        popover.classList.toggle("hidden");
        popover.style.position = "fixed";
        const rect = trigger.getBoundingClientRect();
        popover.style.top = `${rect.bottom + 8}px`;
        popover.style.right = `${Math.max(12, window.innerWidth - rect.right)}px`;
        popover.style.zIndex = "60";
      });
      document.addEventListener("click", (e) => {
        if (!popover.contains(e.target) && !trigger.contains(e.target)) {
          popover.classList.add("hidden");
        }
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initNetworkMonitor();
    initValidation();
    initNavigationAndAlerts();
    initBalancePrivacyToggle();
    initNotifications();
  });
})();
