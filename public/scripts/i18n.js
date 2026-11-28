(function () {
  const STORAGE_KEY = "xps-lang";

  const LANGUAGES = [
    { code: "en", label: "English", short: "EN", flag: "🇺🇸", dir: "ltr" },
    { code: "es", label: "Español", short: "ES", flag: "🇪🇸", dir: "ltr" },
    { code: "fr", label: "Français", short: "FR", flag: "🇫🇷", dir: "ltr" },
    { code: "de", label: "Deutsch", short: "DE", flag: "🇩🇪", dir: "ltr" },
    { code: "pt", label: "Português", short: "PT", flag: "🇧🇷", dir: "ltr" },
    { code: "it", label: "Italiano", short: "IT", flag: "🇮🇹", dir: "ltr" },
    { code: "ar", label: "العربية", short: "AR", flag: "🇸🇦", dir: "rtl" },
    { code: "zh", label: "中文", short: "ZH", flag: "🇨🇳", dir: "ltr" },
  ];

  const DICT = {
    es: {
      "Home": "Inicio",
      "Personal": "Personal",
      "Business": "Empresas",
      "Loans": "Préstamos",
      "Services": "Servicios",
      "About": "Nosotros",
      "Contact": "Contacto",
      "Sign In": "Iniciar sesión",
      "Open Account": "Abrir cuenta",
      "Go to Dashboard": "Ir al panel",
      "Return to Dashboard": "Volver al panel",
      "Dashboard": "Panel",
      "Sign Out": "Cerrar sesión",
      "Available Balance": "Saldo disponible",
      "Account Number": "Número de cuenta",
      "Account Type": "Tipo de cuenta",
      "Online Deposit": "Depósito en línea",
      "Domestic Transfer": "Transferencia nacional",
      "Wire Transfer": "Transferencia internacional",
      "Virtual Card": "Tarjeta virtual",
      "Loans & Mortgages": "Préstamos e hipotecas",
      "Withdraw": "Retirar",
      "Transaction History": "Historial de transacciones",
      "Account Manager": "Gerente de cuenta",
      "Profile & Security": "Perfil y seguridad",
      "Deposit": "Depositar",
      "Transfer": "Transferir",
      "Quick Actions": "Acciones rápidas",
      "Recent Transactions": "Transacciones recientes",
      "View All": "Ver todo",
      "THE SMARTER WAY TO BANK": "LA FORMA MÁS INTELIGENTE DE OPERAR",
      "Get Started": "Comenzar",
      "Why XPSBank": "Por qué XPSBank",
    },
    fr: {
      "Home": "Accueil",
      "Personal": "Particuliers",
      "Business": "Entreprises",
      "Loans": "Prêts",
      "Services": "Services",
      "About": "À propos",
      "Contact": "Contact",
      "Sign In": "Connexion",
      "Open Account": "Ouvrir un compte",
      "Go to Dashboard": "Tableau de bord",
      "Return to Dashboard": "Retour au tableau de bord",
      "Dashboard": "Tableau de bord",
      "Sign Out": "Déconnexion",
      "Available Balance": "Solde disponible",
      "Account Number": "Numéro de compte",
      "Account Type": "Type de compte",
      "Online Deposit": "Dépôt en ligne",
      "Domestic Transfer": "Virement national",
      "Wire Transfer": "Virement international",
      "Virtual Card": "Carte virtuelle",
      "Loans & Mortgages": "Prêts & Hypothèques",
      "Withdraw": "Retrait",
      "Transaction History": "Historique des transactions",
      "Account Manager": "Gestionnaire de compte",
      "Profile & Security": "Profil & Sécurité",
      "Deposit": "Déposer",
      "Transfer": "Transférer",
      "Quick Actions": "Actions rapides",
      "Recent Transactions": "Transactions récentes",
      "View All": "Tout voir",
      "THE SMARTER WAY TO BANK": "LA BANQUE PLUS INTELLIGENTE",
      "Get Started": "Commencer",
      "Why XPSBank": "Pourquoi XPSBank",
    },
    de: {
      "Home": "Startseite",
      "Personal": "Privat",
      "Business": "Geschäft",
      "Loans": "Kredite",
      "Services": "Dienste",
      "About": "Über uns",
      "Contact": "Kontakt",
      "Sign In": "Anmelden",
      "Open Account": "Konto eröffnen",
      "Go to Dashboard": "Zum Dashboard",
      "Return to Dashboard": "Zurück zum Dashboard",
      "Dashboard": "Dashboard",
      "Sign Out": "Abmelden",
      "Available Balance": "Verfügbares Guthaben",
      "Account Number": "Kontonummer",
      "Account Type": "Kontotyp",
      "Online Deposit": "Online-Einzahlung",
      "Domestic Transfer": "Inlandsüberweisung",
      "Wire Transfer": "Auslandsüberweisung",
      "Virtual Card": "Virtuelle Karte",
      "Loans & Mortgages": "Kredite & Hypotheken",
      "Withdraw": "Auszahlen",
      "Transaction History": "Transaktionsverlauf",
      "Account Manager": "Kontobetreuer",
      "Profile & Security": "Profil & Sicherheit",
      "Deposit": "Einzahlen",
      "Transfer": "Überweisen",
      "Quick Actions": "Schnellaktionen",
      "Recent Transactions": "Letzte Transaktionen",
      "View All": "Alle ansehen",
      "THE SMARTER WAY TO BANK": "DER INTELLIGENTERE WEG ZUM BANKING",
      "Get Started": "Loslegen",
      "Why XPSBank": "Warum XPSBank",
    },
    pt: {
      "Home": "Início",
      "Personal": "Pessoal",
      "Business": "Empresas",
      "Loans": "Empréstimos",
      "Services": "Serviços",
      "About": "Sobre",
      "Contact": "Contato",
      "Sign In": "Entrar",
      "Open Account": "Abrir conta",
      "Go to Dashboard": "Ir para o painel",
      "Return to Dashboard": "Voltar ao painel",
      "Dashboard": "Painel",
      "Sign Out": "Sair",
      "Available Balance": "Saldo disponível",
      "Account Number": "Número da conta",
      "Account Type": "Tipo de conta",
      "Online Deposit": "Depósito online",
      "Domestic Transfer": "Transferência local",
      "Wire Transfer": "Transferência internacional",
      "Virtual Card": "Cartão virtual",
      "Loans & Mortgages": "Empréstimos",
      "Withdraw": "Sacar",
      "Transaction History": "Histórico de transações",
      "Account Manager": "Gerente de conta",
      "Profile & Security": "Perfil e segurança",
      "Deposit": "Depositar",
      "Transfer": "Transferir",
      "Quick Actions": "Ações rápidas",
      "Recent Transactions": "Transações recentes",
      "View All": "Ver tudo",
      "THE SMARTER WAY TO BANK": "A FORMA MAIS INTELIGENTE DE USAR BANCO",
      "Get Started": "Começar",
      "Why XPSBank": "Por que XPSBank",
    },
    it: {
      "Home": "Home",
      "Personal": "Personale",
      "Business": "Business",
      "Loans": "Prestiti",
      "Services": "Servizi",
      "About": "Chi siamo",
      "Contact": "Contatti",
      "Sign In": "Accedi",
      "Open Account": "Apri conto",
      "Go to Dashboard": "Vai alla dashboard",
      "Return to Dashboard": "Torna alla dashboard",
      "Dashboard": "Dashboard",
      "Sign Out": "Esci",
      "Available Balance": "Saldo disponibile",
      "Account Number": "Numero conto",
      "Account Type": "Tipo di conto",
      "Online Deposit": "Deposito online",
      "Domestic Transfer": "Bonifico nazionale",
      "Wire Transfer": "Bonifico estero",
      "Virtual Card": "Carta virtuale",
      "Loans & Mortgages": "Prestiti e mutui",
      "Withdraw": "Preleva",
      "Transaction History": "Storico transazioni",
      "Account Manager": "Gestore conto",
      "Profile & Security": "Profilo e sicurezza",
      "Deposit": "Deposita",
      "Transfer": "Trasferisci",
      "Quick Actions": "Azioni rapide",
      "Recent Transactions": "Transazioni recenti",
      "View All": "Vedi tutto",
      "THE SMARTER WAY TO BANK": "IL MODO PIÙ SMART DI FARE BANCA",
      "Get Started": "Inizia ora",
      "Why XPSBank": "Perché XPSBank",
    },
    ar: {
      "Home": "الرئيسية",
      "Personal": "الأفراد",
      "Business": "الأعمال",
      "Loans": "القروض",
      "Services": "الخدمات",
      "About": "عن البنك",
      "Contact": "اتصل بنا",
      "Sign In": "تسجيل الدخول",
      "Open Account": "افتح حساباً",
      "Go to Dashboard": "لوحة التحكم",
      "Return to Dashboard": "العودة إلى لوحة التحكم",
      "Dashboard": "لوحة التحكم",
      "Sign Out": "تسجيل الخروج",
      "Available Balance": "الرصيد المتاح",
      "Account Number": "رقم الحساب",
      "Account Type": "نوع الحساب",
      "Online Deposit": "إيداع إلكتروني",
      "Domestic Transfer": "تحويل محلي",
      "Wire Transfer": "حوالة دولية",
      "Virtual Card": "البطاقة الافتراضية",
      "Loans & Mortgages": "القروض والتمويل",
      "Withdraw": "سحب",
      "Transaction History": "سجل المعاملات",
      "Account Manager": "مدير الحساب",
      "Profile & Security": "الملف الشخصي والأمان",
      "Deposit": "إيداع",
      "Transfer": "تحويل",
      "Quick Actions": "إجراءات سريعة",
      "Recent Transactions": "أحدث المعاملات",
      "View All": "عرض الكل",
      "THE SMARTER WAY TO BANK": "الطريقة الأذكى للخدمات المصرفية",
      "Get Started": "ابدأ الآن",
      "Why XPSBank": "لماذا XPSBank",
    },
    zh: {
      "Home": "首页",
      "Personal": "个人银行",
      "Business": "企业银行",
      "Loans": "贷款服务",
      "Services": "金融服务",
      "About": "关于我们",
      "Contact": "联系我们",
      "Sign In": "登录",
      "Open Account": "开立账户",
      "Go to Dashboard": "进入控制台",
      "Return to Dashboard": "返回控制台",
      "Dashboard": "控制台",
      "Sign Out": "退出登录",
      "Available Balance": "可用余额",
      "Account Number": "账户号码",
      "Account Type": "账户类型",
      "Online Deposit": "在线存款",
      "Domestic Transfer": "本地转账",
      "Wire Transfer": "国际电汇",
      "Virtual Card": "虚拟银行卡",
      "Loans & Mortgages": "贷款与按揭",
      "Withdraw": "提款",
      "Transaction History": "交易记录",
      "Account Manager": "客户经理",
      "Profile & Security": "个人资料与安全",
      "Deposit": "存款",
      "Transfer": "转账",
      "Quick Actions": "快捷操作",
      "Recent Transactions": "最近交易",
      "View All": "查看全部",
      "THE SMARTER WAY TO BANK": "更智能的数字银行体验",
      "Get Started": "立即开始",
      "Why XPSBank": "为什么选择 XPSBank",
    },
  };

  function getSavedLang() {
    try {
      return localStorage.getItem(STORAGE_KEY) || "en";
    } catch (_) {
      return "en";
    }
  }

  function setSavedLang(code) {
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch (_) {}
  }

  function applyLanguage(code) {
    const langObj = LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
    document.documentElement.lang = langObj.code;
    document.documentElement.dir = langObj.dir;

    const map = DICT[langObj.code] || null;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      if (!el.dataset.i18nOriginal) {
        el.dataset.i18nOriginal = el.textContent.trim();
      }
      const key = el.dataset.i18n || el.dataset.i18nOriginal;
      if (langObj.code === "en" || !map) {
        el.textContent = el.dataset.i18nOriginal;
      } else if (map[key]) {
        el.textContent = map[key];
      } else if (map[el.dataset.i18nOriginal]) {
        el.textContent = map[el.dataset.i18nOriginal];
      }
    });

    // Update all language switcher UI triggers & active checkmarks
    document.querySelectorAll("[data-lang-current-label]").forEach((el) => {
      el.textContent = `${langObj.flag} ${langObj.short}`;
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

  function initLanguageSwitchers() {
    const current = getSavedLang();
    applyLanguage(current);

    document.querySelectorAll("[data-lang-option]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.dataset.langOption;
        setSavedLang(code);
        applyLanguage(code);

        // Close parent popover if open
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

