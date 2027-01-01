(function () {
  const STORAGE_KEY = "xps-lang";
  const RTL_LANGS = new Set(["ar", "ckb", "dv", "fa", "he", "iw", "ps", "sd", "ug", "ur", "yi"]);

  // Full Google Translate Website Element language list (ISO/BCP-47 codes)
  const LANGUAGES = [
    { code: "en", label: "English", short: "EN", native: "English" },
    { code: "af", label: "Afrikaans", short: "AF", native: "Afrikaans" },
    { code: "sq", label: "Albanian", short: "SQ", native: "Shqip" },
    { code: "am", label: "Amharic", short: "AM", native: "አማርኛ" },
    { code: "ar", label: "Arabic", short: "AR", native: "العربية" },
    { code: "hy", label: "Armenian", short: "HY", native: "Հայերեն" },
    { code: "as", label: "Assamese", short: "AS", native: "অসমীয়া" },
    { code: "ay", label: "Aymara", short: "AY", native: "Aymar aru" },
    { code: "az", label: "Azerbaijani", short: "AZ", native: "Azərbaycan" },
    { code: "bm", label: "Bambara", short: "BM", native: "Bamanankan" },
    { code: "eu", label: "Basque", short: "EU", native: "Euskara" },
    { code: "be", label: "Belarusian", short: "BE", native: "Беларуская" },
    { code: "bn", label: "Bengali", short: "BN", native: "বাংলা" },
    { code: "bho", label: "Bhojpuri", short: "BHO", native: "भोजपुरी" },
    { code: "bs", label: "Bosnian", short: "BS", native: "Bosanski" },
    { code: "bg", label: "Bulgarian", short: "BG", native: "Български" },
    { code: "ca", label: "Catalan", short: "CA", native: "Català" },
    { code: "ceb", label: "Cebuano", short: "CEB", native: "Cebuano" },
    { code: "ny", label: "Chichewa", short: "NY", native: "Chichewa" },
    { code: "zh-CN", label: "Chinese (Simplified)", short: "ZH", native: "简体中文" },
    { code: "zh-TW", label: "Chinese (Traditional)", short: "ZHT", native: "繁體中文" },
    { code: "co", label: "Corsican", short: "CO", native: "Corsu" },
    { code: "hr", label: "Croatian", short: "HR", native: "Hrvatski" },
    { code: "cs", label: "Czech", short: "CS", native: "Čeština" },
    { code: "da", label: "Danish", short: "DA", native: "Dansk" },
    { code: "dv", label: "Dhivehi", short: "DV", native: "ދިވެހި" },
    { code: "doi", label: "Dogri", short: "DOI", native: "डोगरी" },
    { code: "nl", label: "Dutch", short: "NL", native: "Nederlands" },
    { code: "eo", label: "Esperanto", short: "EO", native: "Esperanto" },
    { code: "et", label: "Estonian", short: "ET", native: "Eesti" },
    { code: "ee", label: "Ewe", short: "EE", native: "Eʋegbe" },
    { code: "tl", label: "Filipino", short: "TL", native: "Tagalog" },
    { code: "fi", label: "Finnish", short: "FI", native: "Suomi" },
    { code: "fr", label: "French", short: "FR", native: "Français" },
    { code: "fy", label: "Frisian", short: "FY", native: "Frysk" },
    { code: "gl", label: "Galician", short: "GL", native: "Galego" },
    { code: "ka", label: "Georgian", short: "KA", native: "ქართული" },
    { code: "de", label: "German", short: "DE", native: "Deutsch" },
    { code: "el", label: "Greek", short: "EL", native: "Ελληνικά" },
    { code: "gn", label: "Guarani", short: "GN", native: "Avañe'ẽ" },
    { code: "gu", label: "Gujarati", short: "GU", native: "ગુજરાતી" },
    { code: "ht", label: "Haitian Creole", short: "HT", native: "Kreyòl ayisyen" },
    { code: "ha", label: "Hausa", short: "HA", native: "Hausa" },
    { code: "haw", label: "Hawaiian", short: "HAW", native: "ʻŌlelo Hawaiʻi" },
    { code: "iw", label: "Hebrew", short: "HE", native: "עברית" },
    { code: "hi", label: "Hindi", short: "HI", native: "हिन्दी" },
    { code: "hmn", label: "Hmong", short: "HMN", native: "Hmoob" },
    { code: "hu", label: "Hungarian", short: "HU", native: "Magyar" },
    { code: "is", label: "Icelandic", short: "IS", native: "Íslenska" },
    { code: "ig", label: "Igbo", short: "IG", native: "Igbo" },
    { code: "ilo", label: "Ilocano", short: "ILO", native: "Ilokano" },
    { code: "id", label: "Indonesian", short: "ID", native: "Bahasa Indonesia" },
    { code: "ga", label: "Irish", short: "GA", native: "Gaeilge" },
    { code: "it", label: "Italian", short: "IT", native: "Italiano" },
    { code: "ja", label: "Japanese", short: "JA", native: "日本語" },
    { code: "jw", label: "Javanese", short: "JV", native: "Basa Jawa" },
    { code: "kn", label: "Kannada", short: "KN", native: "ಕನ್ನಡ" },
    { code: "kk", label: "Kazakh", short: "KK", native: "Қазақ" },
    { code: "km", label: "Khmer", short: "KM", native: "ខ្មែរ" },
    { code: "rw", label: "Kinyarwanda", short: "RW", native: "Kinyarwanda" },
    { code: "gom", label: "Konkani", short: "GOM", native: "कोंकणी" },
    { code: "ko", label: "Korean", short: "KO", native: "한국어" },
    { code: "kri", label: "Krio", short: "KRI", native: "Krio" },
    { code: "ku", label: "Kurdish (Kurmanji)", short: "KU", native: "Kurdî" },
    { code: "ckb", label: "Kurdish (Sorani)", short: "CKB", native: "کوردی" },
    { code: "ky", label: "Kyrgyz", short: "KY", native: "Кыргызча" },
    { code: "lo", label: "Lao", short: "LO", native: "ລາວ" },
    { code: "la", label: "Latin", short: "LA", native: "Latina" },
    { code: "lv", label: "Latvian", short: "LV", native: "Latviešu" },
    { code: "ln", label: "Lingala", short: "LN", native: "Lingála" },
    { code: "lt", label: "Lithuanian", short: "LT", native: "Lietuvių" },
    { code: "lg", label: "Luganda", short: "LG", native: "Luganda" },
    { code: "lb", label: "Luxembourgish", short: "LB", native: "Lëtzebuergesch" },
    { code: "mk", label: "Macedonian", short: "MK", native: "Македонски" },
    { code: "mai", label: "Maithili", short: "MAI", native: "मैथिली" },
    { code: "mg", label: "Malagasy", short: "MG", native: "Malagasy" },
    { code: "ms", label: "Malay", short: "MS", native: "Bahasa Melayu" },
    { code: "ml", label: "Malayalam", short: "ML", native: "മലയാളം" },
    { code: "mt", label: "Maltese", short: "MT", native: "Malti" },
    { code: "mi", label: "Maori", short: "MI", native: "Māori" },
    { code: "mr", label: "Marathi", short: "MR", native: "मराठी" },
    { code: "mni-Mtei", label: "Meiteilon (Manipuri)", short: "MNI", native: "ꯃꯤꯇꯩꯂꯣꯟ" },
    { code: "lus", label: "Mizo", short: "LUS", native: "Mizo ṭawng" },
    { code: "mn", label: "Mongolian", short: "MN", native: "Монгол" },
    { code: "my", label: "Myanmar (Burmese)", short: "MY", native: "မြန်မာ" },
    { code: "ne", label: "Nepali", short: "NE", native: "नेपाली" },
    { code: "no", label: "Norwegian", short: "NO", native: "Norsk" },
    { code: "or", label: "Odia (Oriya)", short: "OR", native: "ଓଡ଼ିଆ" },
    { code: "om", label: "Oromo", short: "OM", native: "Afaan Oromoo" },
    { code: "ps", label: "Pashto", short: "PS", native: "پښتو" },
    { code: "fa", label: "Persian", short: "FA", native: "فارسی" },
    { code: "pl", label: "Polish", short: "PL", native: "Polski" },
    { code: "pt", label: "Portuguese", short: "PT", native: "Português" },
    { code: "pa", label: "Punjabi", short: "PA", native: "ਪੰਜਾਬੀ" },
    { code: "qu", label: "Quechua", short: "QU", native: "Runasimi" },
    { code: "ro", label: "Romanian", short: "RO", native: "Română" },
    { code: "ru", label: "Russian", short: "RU", native: "Русский" },
    { code: "sm", label: "Samoan", short: "SM", native: "Gagana Samoa" },
    { code: "sa", label: "Sanskrit", short: "SA", native: "संस्कृतम्" },
    { code: "gd", label: "Scots Gaelic", short: "GD", native: "Gàidhlig" },
    { code: "nso", label: "Sepedi", short: "NSO", native: "Sesotho sa Leboa" },
    { code: "sr", label: "Serbian", short: "SR", native: "Српски" },
    { code: "st", label: "Sesotho", short: "ST", native: "Sesotho" },
    { code: "sn", label: "Shona", short: "SN", native: "chiShona" },
    { code: "sd", label: "Sindhi", short: "SD", native: "سنڌي" },
    { code: "si", label: "Sinhala", short: "SI", native: "සිංහල" },
    { code: "sk", label: "Slovak", short: "SK", native: "Slovenčina" },
    { code: "sl", label: "Slovenian", short: "SL", native: "Slovenščina" },
    { code: "so", label: "Somali", short: "SO", native: "Soomaali" },
    { code: "es", label: "Spanish", short: "ES", native: "Español" },
    { code: "su", label: "Sundanese", short: "SU", native: "Basa Sunda" },
    { code: "sw", label: "Swahili", short: "SW", native: "Kiswahili" },
    { code: "sv", label: "Swedish", short: "SV", native: "Svenska" },
    { code: "tg", label: "Tajik", short: "TG", native: "Тоҷикӣ" },
    { code: "ta", label: "Tamil", short: "TA", native: "தமிழ்" },
    { code: "tt", label: "Tatar", short: "TT", native: "Татар" },
    { code: "te", label: "Telugu", short: "TE", native: "తెలుగు" },
    { code: "th", label: "Thai", short: "TH", native: "ไทย" },
    { code: "ti", label: "Tigrinya", short: "TI", native: "ትግርኛ" },
    { code: "ts", label: "Tsonga", short: "TS", native: "Xitsonga" },
    { code: "tr", label: "Turkish", short: "TR", native: "Türkçe" },
    { code: "tk", label: "Turkmen", short: "TK", native: "Türkmençe" },
    { code: "ak", label: "Twi (Akan)", short: "AK", native: "Twi" },
    { code: "uk", label: "Ukrainian", short: "UK", native: "Українська" },
    { code: "ur", label: "Urdu", short: "UR", native: "اردو" },
    { code: "ug", label: "Uyghur", short: "UG", native: "ئۇيغۇرچە" },
    { code: "uz", label: "Uzbek", short: "UZ", native: "Oʻzbek" },
    { code: "vi", label: "Vietnamese", short: "VI", native: "Tiếng Việt" },
    { code: "cy", label: "Welsh", short: "CY", native: "Cymraeg" },
    { code: "xh", label: "Xhosa", short: "XH", native: "isiXhosa" },
    { code: "yi", label: "Yiddish", short: "YI", native: "ייִדיש" },
    { code: "yo", label: "Yoruba", short: "YO", native: "Yorùbá" },
    { code: "zu", label: "Zulu", short: "ZU", native: "isiZulu" },
  ];

  let gtLoading = false;
  let gtReady = false;
  let pendingGtLang = null;

  function getSavedLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) || "en";
      if (saved === "zh") return "zh-CN";
      if (saved === "he") return "iw";
      if (saved === "jv") return "jw";
      return saved;
    } catch (_) {
      return "en";
    }
  }

  function setSavedLang(code) {
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch (_) {}
  }

  function setGoogTransCookie(code) {
    const host = window.location.hostname;
    const expirePast = "Thu, 01 Jan 1970 00:00:00 UTC";
    if (!code || code === "en") {
      document.cookie = `googtrans=; expires=${expirePast}; path=/`;
      if (host && host.includes(".")) {
        document.cookie = `googtrans=; expires=${expirePast}; path=/; domain=.${host}`;
        document.cookie = `googtrans=; expires=${expirePast}; path=/; domain=${host}`;
      }
      return;
    }
    const val = `/en/${code}`;
    document.cookie = `googtrans=${val}; path=/`;
    if (host && host.includes(".")) {
      document.cookie = `googtrans=${val}; path=/; domain=.${host}`;
    }
  }

  function ensureGoogleTranslateContainer() {
    let el = document.getElementById("google_translate_element");
    if (!el) {
      el = document.createElement("div");
      el.id = "google_translate_element";
      el.className = "notranslate";
      el.setAttribute("aria-hidden", "true");
      el.style.display = "none";
      document.body.appendChild(el);
    }
    return el;
  }

  function triggerGoogleCombo(code) {
    const combo = document.querySelector(".goog-te-combo");
    if (!combo) return false;
    if (code === "en") {
      // Resetting back to English
      combo.value = "en";
      combo.dispatchEvent(new Event("change", { bubbles: true }));
      setTimeout(() => {
        const frame = document.querySelector("iframe.goog-te-banner-frame");
        if (frame && frame.contentDocument) {
          const restore = frame.contentDocument.querySelector('button[id$=".restore"]');
          if (restore) restore.click();
        }
      }, 150);
      return true;
    }
    const hasOption = Array.from(combo.options).some((opt) => opt.value === code);
    if (!hasOption) return false;
    combo.value = code;
    combo.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  window.xpsGoogleTranslateInit = function () {
    ensureGoogleTranslateContainer();
    try {
      new window.google.translate.TranslateElement(
        {
          pageLanguage: "en",
          autoDisplay: false,
          includedLanguages: LANGUAGES.map((l) => l.code).join(","),
        },
        "google_translate_element"
      );
      gtReady = true;
      const target = pendingGtLang || getSavedLang();
      if (target && target !== "en") {
        let attempts = 0;
        const timer = setInterval(() => {
          attempts++;
          if (triggerGoogleCombo(target) || attempts >= 25) {
            clearInterval(timer);
          }
        }, 200);
      }
    } catch (_) {}
  };

  function loadGoogleTranslateScript() {
    if (gtReady || gtLoading) return;
    gtLoading = true;
    ensureGoogleTranslateContainer();
    const s = document.createElement("script");
    s.src = "https://translate.google.com/translate_a/element.js?cb=xpsGoogleTranslateInit";
    s.async = true;
    s.onerror = () => {
      gtLoading = false;
    };
    document.head.appendChild(s);
  }

  function findLang(code) {
    return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
  }

  function updateTriggerUI(code) {
    const langObj = findLang(code);
    document.documentElement.lang = langObj.code === "iw" ? "he" : langObj.code;
    document.documentElement.dir = RTL_LANGS.has(langObj.code) ? "rtl" : "ltr";

    document.querySelectorAll("[data-lang-current-label]").forEach((el) => {
      el.textContent = langObj.short;
      el.title = langObj.label;
    });

    document.querySelectorAll("[data-lang-option]").forEach((btn) => {
      const isSelected = btn.dataset.langOption === langObj.code;
      btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
      btn.classList.toggle("bg-mint-500/15", isSelected);
      btn.classList.toggle("text-mint-500", isSelected);
      const check = btn.querySelector("[data-lang-check]");
      if (check) check.classList.toggle("opacity-0", !isSelected);
    });
  }

  function applyLanguage(code, { userInitiated = false } = {}) {
    const langObj = findLang(code);
    const prev = getSavedLang();
    setSavedLang(langObj.code);
    setGoogTransCookie(langObj.code);
    updateTriggerUI(langObj.code);

    if (langObj.code === "en") {
      pendingGtLang = null;
      if (userInitiated && prev !== "en") {
        // Clean reload restores original untranslated DOM cleanly
        window.location.reload();
        return;
      }
      if (gtReady) triggerGoogleCombo("en");
      return;
    }

    pendingGtLang = langObj.code;
    if (!gtReady) {
      loadGoogleTranslateScript();
    } else {
      triggerGoogleCombo(langObj.code);
    }
  }

  function escapeAttr(str) {
    return String(str).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function renderLanguageList(container, filter = "") {
    const current = getSavedLang();
    const q = filter.trim().toLowerCase();
    const items = q
      ? LANGUAGES.filter(
          (l) =>
            l.label.toLowerCase().includes(q) ||
            l.native.toLowerCase().includes(q) ||
            l.code.toLowerCase().includes(q)
        )
      : LANGUAGES;

    if (!items.length) {
      container.innerHTML = `<div class="px-3 py-4 text-center text-xs xps-muted">No matching language</div>`;
      return;
    }

    container.innerHTML = items
      .map((lang) => {
        const isSelected = lang.code === current;
        const subtitle = lang.native !== lang.label ? `<span class="text-[11px] xps-muted">${escapeAttr(lang.native)}</span>` : "";
        return `<button
          type="button"
          data-lang-option="${escapeAttr(lang.code)}"
          aria-pressed="${isSelected ? "true" : "false"}"
          class="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-xs font-medium hover:bg-[var(--xps-surface-2)] transition text-left ${isSelected ? "bg-mint-500/15 text-mint-500" : ""}"
        >
          <span class="flex flex-col leading-tight min-w-0">
            <span class="truncate font-semibold">${escapeAttr(lang.label)}</span>
            ${subtitle}
          </span>
          <svg data-lang-check class="w-4 h-4 shrink-0 text-mint-500 transition-opacity ${isSelected ? "" : "opacity-0"}" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clip-rule="evenodd" />
          </svg>
        </button>`;
      })
      .join("");
  }

  function initLanguageSwitchers() {
    const current = getSavedLang();
    updateTriggerUI(current);

    if (current && current !== "en") {
      setGoogTransCookie(current);
      loadGoogleTranslateScript();
    }

    document.querySelectorAll("[data-lang-count]").forEach((el) => {
      el.textContent = `${LANGUAGES.length} languages`;
    });

    document.querySelectorAll("[data-lang-list]").forEach((listEl) => {
      renderLanguageList(listEl, "");

      listEl.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-lang-option]");
        if (!btn) return;
        const code = btn.dataset.langOption;
        applyLanguage(code, { userInitiated: true });

        const popover = btn.closest("[popover]");
        if (popover && typeof popover.hidePopover === "function") {
          try {
            popover.hidePopover();
          } catch (_) {}
        } else if (popover) {
          popover.classList.add("hidden");
        }
      });
    });

    document.querySelectorAll("[data-lang-search]").forEach((input) => {
      input.addEventListener("input", () => {
        const popover = input.closest(".xps-lang-popover");
        const listEl = popover ? popover.querySelector("[data-lang-list]") : null;
        if (listEl) renderLanguageList(listEl, input.value);
      });
    });

    // Clear search and scroll active item into view when popover opens
    document.querySelectorAll(".xps-lang-popover").forEach((popover) => {
      popover.addEventListener("toggle", (e) => {
        if (e.newState === "open") {
          const searchInput = popover.querySelector("[data-lang-search]");
          if (searchInput && searchInput.value) {
            searchInput.value = "";
            const listEl = popover.querySelector("[data-lang-list]");
            if (listEl) renderLanguageList(listEl, "");
          }
          if (searchInput) {
            setTimeout(() => searchInput.focus({ preventScroll: true }), 40);
          }
        }
      });
    });

    // Fallback toggle for browsers without native Popover API
    document.querySelectorAll("[data-lang-trigger]").forEach((trigger) => {
      if (Object.hasOwn(HTMLElement.prototype, "popover")) return;
      const targetId = trigger.getAttribute("popovertarget");
      const target = targetId ? document.getElementById(targetId) : null;
      if (!target) return;
      target.classList.add("hidden");
      trigger.addEventListener("click", (e) => {
        e.stopPropagation();
        target.classList.toggle("hidden");
        target.style.position = "fixed";
        const rect = trigger.getBoundingClientRect();
        target.style.top = `${rect.bottom + 8}px`;
        target.style.right = `${Math.max(12, window.innerWidth - rect.right)}px`;
        target.style.zIndex = "60";
      });
      document.addEventListener("click", (e) => {
        if (!target.contains(e.target) && e.target !== trigger) {
          target.classList.add("hidden");
        }
      });
    });
  }

  window.XPS_I18N = { LANGUAGES, applyLanguage, getSavedLang };
  document.addEventListener("DOMContentLoaded", initLanguageSwitchers);
})();
