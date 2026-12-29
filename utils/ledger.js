const { generateReference, generateRoutingNumber } = require("./helpers");

const SETTLED_TXN_STATUSES = new Set(["completed", "approved", "verified"]);
const SETTLED_DEPOSIT_STATUSES = new Set(["approved", "verified"]);
const SETTLED_WITHDRAWAL_STATUSES = new Set(["completed", "approved"]);
const INFLOW_TYPES = new Set(["deposit", "credit", "loan"]);
const OUTFLOW_TYPES = new Set(["withdrawal", "debit", "transfer", "wire", "card"]);

const round2 = (num) => Number((Number(num) || 0).toFixed(2));

const toTime = (val) => {
  if (!val) return 0;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? 0 : d.getTime();
};

const toIsoDate = (val) => {
  const t = toTime(val);
  return t ? new Date(t).toISOString() : "";
};

const toPlain = (item) => {
  if (!item) return {};
  return typeof item.toObject === "function" ? item.toObject() : { ...item };
};

const isBankMethodName = (method = "") =>
  /bank|ach|wire|fednow|rtp/i.test(String(method || ""));

const getSignedImpact = (txn) => {
  if (!txn) return 0;
  const status = String(txn.status || "").toLowerCase();
  if (!SETTLED_TXN_STATUSES.has(status)) return 0;
  const amount = Math.max(0, Number(txn.amount) || 0);
  const fee = Math.max(0, Number(txn.fee) || 0);
  const type = String(txn.type || "").toLowerCase();
  if (INFLOW_TYPES.has(type)) return round2(amount);
  if (OUTFLOW_TYPES.has(type)) return round2(-(amount + fee));
  return 0;
};

const sumSettledNet = (transactions) =>
  round2((Array.isArray(transactions) ? transactions : []).reduce((acc, t) => acc + getSignedImpact(t), 0));

const sumSettledDeposits = (deposits) =>
  round2(
    (Array.isArray(deposits) ? deposits : []).reduce((acc, d) => {
      if (d && SETTLED_DEPOSIT_STATUSES.has(String(d.status || "").toLowerCase())) {
        return acc + Math.max(0, Number(d.amount) || 0);
      }
      return acc;
    }, 0)
  );

const sumSettledWithdrawals = (withdrawals) =>
  round2(
    (Array.isArray(withdrawals) ? withdrawals : []).reduce((acc, w) => {
      if (w && SETTLED_WITHDRAWAL_STATUSES.has(String(w.status || "").toLowerCase())) {
        return acc + Math.max(0, Number(w.amount) || 0);
      }
      return acc;
    }, 0)
  );

const mapTxnStatusToDepositStatus = (status) => {
  const s = String(status || "").toLowerCase();
  if (s === "completed" || s === "verified") return "verified";
  if (s === "approved") return "approved";
  if (s === "declined" || s === "failed") return "declined";
  return "pending";
};

const mapTxnStatusToWithdrawalStatus = (status) => {
  const s = String(status || "").toLowerCase();
  if (s === "verified" || s === "completed") return "completed";
  if (s === "approved") return "approved";
  if (s === "declined" || s === "failed") return "declined";
  return "pending";
};

const mapTxnStatusToLoanStatus = (status) => {
  const s = String(status || "").toLowerCase();
  if (s === "verified" || s === "completed") return "completed";
  if (s === "approved") return "approved";
  if (s === "declined" || s === "failed") return "declined";
  return "processing";
};

const mapLoanStatusToTxnStatus = (status) => {
  const s = String(status || "").toLowerCase();
  if (s === "completed") return "completed";
  if (s === "approved") return "approved";
  if (s === "declined") return "declined";
  return "pending";
};

const buildDepositDescription = (dep) => {
  const method = dep.method || "Bank Transfer";
  const refText = dep.hash ? String(dep.hash).trim() : dep.reference || "";
  const shortRef = refText ? `${refText.slice(0, 14)}${refText.length > 14 ? "..." : ""}` : "";
  if (shortRef) {
    return `Deposit via ${method} (Ref: ${shortRef})`;
  }
  return `Deposit via ${method}`;
};

const buildDepositNarration = (dep) => {
  const parts = [];
  if (isBankMethodName(dep.method)) {
    if (dep.address) parts.push(`Bank: ${dep.address}`);
    if (dep.hash) parts.push(`Ref: ${dep.hash}`);
  } else {
    if (dep.address) parts.push(`Deposit address: ${dep.address}`);
    if (dep.hash) parts.push(`Hash: ${dep.hash}`);
  }
  return parts.join(" | ");
};

const depositKeyChanged = (curr, prev) => {
  if (!prev) return true;
  return (
    round2(curr.amount) !== round2(prev.amount) ||
    String(curr.status || "") !== String(prev.status || "") ||
    toIsoDate(curr.date) !== toIsoDate(prev.date) ||
    String(curr.method || "") !== String(prev.method || "") ||
    String(curr.address || "") !== String(prev.address || "") ||
    String(curr.hash || "") !== String(prev.hash || "")
  );
};

const txnKeyChanged = (curr, prev) => {
  if (!prev) return true;
  return (
    round2(curr.amount) !== round2(prev.amount) ||
    String(curr.status || "") !== String(prev.status || "") ||
    toIsoDate(curr.date) !== toIsoDate(prev.date) ||
    String(curr.channel || "") !== String(prev.channel || "")
  );
};

/**
 * Generates unique 9-digit ABA routing numbers for ACH and Wire if missing on a user.
 * Mutates user document and returns true if any field was assigned.
 */
async function ensureUserRoutingNumbers(user, UserModel) {
  if (!user) return false;
  let changed = false;

  const isTaken = async (field, val) => {
    if (!UserModel || typeof UserModel.exists !== "function") return false;
    const query = { [field]: val };
    if (user._id) query._id = { $ne: user._id };
    return Boolean(await UserModel.exists(query));
  };

  if (!user.achRoutingNumber || !/^\d{9}$/.test(String(user.achRoutingNumber).trim())) {
    let candidate = generateRoutingNumber();
    let attempts = 0;
    while (
      attempts < 25 &&
      (candidate === user.wireRoutingNumber || (await isTaken("achRoutingNumber", candidate)))
    ) {
      candidate = generateRoutingNumber();
      attempts++;
    }
    user.achRoutingNumber = candidate;
    changed = true;
  }

  if (!user.wireRoutingNumber || !/^\d{9}$/.test(String(user.wireRoutingNumber).trim())) {
    let candidate = generateRoutingNumber();
    let attempts = 0;
    while (
      attempts < 25 &&
      (candidate === user.achRoutingNumber || (await isTaken("wireRoutingNumber", candidate)))
    ) {
      candidate = generateRoutingNumber();
      attempts++;
    }
    user.wireRoutingNumber = candidate;
    changed = true;
  }

  return changed;
}

/**
 * Reconciles user.deposits / user.withdrawals / user.loans with user.transactions,
 * handles bidirectional sync (Admin edits either Deposit or Transaction),
 * updates user.balance / totalDeposit / totalWithdrawn automatically,
 * handles backdated chronological ordering, and recomputes running balanceAfter.
 */
function reconcileUserLedger(user, options = {}) {
  const prevUser = options.prevUser || null;
  const source = options.source || "dashboard";

  if (!Array.isArray(user.deposits)) user.deposits = [];
  if (!Array.isArray(user.withdrawals)) user.withdrawals = [];
  if (!Array.isArray(user.loans)) user.loans = [];
  if (!Array.isArray(user.transactions)) user.transactions = [];
  if (!Array.isArray(user.notifications)) user.notifications = [];

  let changed = false;
  let creditedDeposits = 0;
  let approvedDeltaForDashboard = 0;

  const prevDeposits = prevUser && Array.isArray(prevUser.deposits) ? prevUser.deposits : [];
  const prevWithdrawals = prevUser && Array.isArray(prevUser.withdrawals) ? prevUser.withdrawals : [];
  const prevLoans = prevUser && Array.isArray(prevUser.loans) ? prevUser.loans : [];
  const prevTxns = prevUser && Array.isArray(prevUser.transactions) ? prevUser.transactions : [];

  const prevDepositByRef = new Map();
  prevDeposits.forEach((d) => {
    if (d && d.reference) prevDepositByRef.set(String(d.reference), d);
  });

  const prevWithdrawalByRef = new Map();
  prevWithdrawals.forEach((w) => {
    if (w && w.reference) prevWithdrawalByRef.set(String(w.reference), w);
  });

  const prevLoanByRef = new Map();
  prevLoans.forEach((l) => {
    if (l && l.reference) prevLoanByRef.set(String(l.reference), l);
  });

  const prevTxnByRef = new Map();
  prevTxns.forEach((t) => {
    if (t && t.reference) prevTxnByRef.set(String(t.reference), t);
  });

  // 1. Ensure references & dates on all subdocuments
  user.deposits.forEach((dep) => {
    if (!dep.date || Number.isNaN(new Date(dep.date).getTime())) {
      dep.date = new Date();
      changed = true;
    }
    if (!dep.reference || !String(dep.reference).trim()) {
      dep.reference = generateReference("DEP", dep.date);
      changed = true;
    }
    if (!dep.status) {
      dep.status = "pending";
      changed = true;
    }
    dep.amount = Math.max(0, round2(dep.amount));
  });

  user.withdrawals.forEach((wd) => {
    if (!wd.date || Number.isNaN(new Date(wd.date).getTime())) {
      wd.date = new Date();
      changed = true;
    }
    if (!wd.reference || !String(wd.reference).trim()) {
      wd.reference = generateReference("WDR", wd.date);
      changed = true;
    }
    wd.amount = Math.max(0, round2(wd.amount));
  });

  user.loans.forEach((ln) => {
    if (!ln.date || Number.isNaN(new Date(ln.date).getTime())) {
      ln.date = new Date();
      changed = true;
    }
    if (!ln.reference || !String(ln.reference).trim()) {
      ln.reference = generateReference("LN", ln.date);
      changed = true;
    }
    ln.amount = Math.max(0, round2(ln.amount));
  });

  user.transactions.forEach((txn) => {
    if (!txn.date || Number.isNaN(new Date(txn.date).getTime())) {
      txn.date = new Date();
      changed = true;
    }
    if (!txn.reference || !String(txn.reference).trim()) {
      const prefix = txn.type === "deposit" ? "DEP" : txn.type === "withdrawal" ? "WDR" : txn.type === "loan" ? "LN" : "TXN";
      txn.reference = generateReference(prefix, txn.date);
      changed = true;
    }
    txn.amount = Math.max(0, round2(txn.amount));
    txn.fee = Math.max(0, round2(txn.fee));
  });

  // 2. If admin deleted a deposit/withdrawal/loan, remove its linked transaction too
  if (prevUser) {
    const currDepositRefs = new Set(user.deposits.map((d) => String(d.reference)));
    const deletedDepositRefs = new Set();
    prevDepositByRef.forEach((_, ref) => {
      if (!currDepositRefs.has(ref)) deletedDepositRefs.add(ref);
    });

    const currWithdrawalRefs = new Set(user.withdrawals.map((w) => String(w.reference)));
    const deletedWithdrawalRefs = new Set();
    prevWithdrawalByRef.forEach((_, ref) => {
      if (!currWithdrawalRefs.has(ref)) deletedWithdrawalRefs.add(ref);
    });

    const currLoanRefs = new Set(user.loans.map((l) => String(l.reference)));
    const deletedLoanRefs = new Set();
    prevLoanByRef.forEach((_, ref) => {
      if (!currLoanRefs.has(ref)) deletedLoanRefs.add(ref);
    });

    if (deletedDepositRefs.size || deletedWithdrawalRefs.size || deletedLoanRefs.size) {
      const beforeLen = user.transactions.length;
      user.transactions = user.transactions.filter((t) => {
        const ref = String(t.reference || "");
        if (t.type === "deposit" && deletedDepositRefs.has(ref)) return false;
        if (t.type === "withdrawal" && deletedWithdrawalRefs.has(ref)) return false;
        if (t.type === "loan" && deletedLoanRefs.has(ref)) return false;
        return true;
      });
      if (user.transactions.length !== beforeLen) changed = true;
    }
  }

  // Track which transactions are already linked to a deposit
  const matchedTxnIds = new Set();

  // 3. Sync DEPOSITS <-> TRANSACTIONS
  for (let i = 0; i < user.deposits.length; i++) {
    const dep = user.deposits[i];
    const ref = String(dep.reference);
    const prevDep = prevDepositByRef.get(ref) || null;
    const isNewlyApproved = dep.status === "approved";

    // Match by reference first; legacy fallback by matching deposit amount (only when not matched yet)
    let txnIdx = user.transactions.findIndex(
      (t, idx) => !matchedTxnIds.has(idx) && t.reference && String(t.reference) === ref
    );
    if (txnIdx === -1) {
      txnIdx = user.transactions.findIndex(
        (t, idx) =>
          !matchedTxnIds.has(idx) &&
          t.type === "deposit" &&
          round2(t.amount) === round2(dep.amount) &&
          !user.deposits.some((other) => other !== dep && String(other.reference) === String(t.reference))
      );
    }

    if (txnIdx !== -1) {
      matchedTxnIds.add(txnIdx);
      const txn = user.transactions[txnIdx];
      const prevTxn = prevTxnByRef.get(String(txn.reference)) || null;

      // Determine direction if editing from admin
      const depChanged = prevUser ? depositKeyChanged(dep, prevDep) : false;
      const txnChanged = prevUser ? txnKeyChanged(txn, prevTxn) : false;

      if (prevUser && !depChanged && txnChanged) {
        // Admin edited the Transaction row directly -> propagate back to Deposit
        const mappedStatus = mapTxnStatusToDepositStatus(txn.status);
        if (dep.status !== mappedStatus) {
          dep.status = mappedStatus;
          changed = true;
        }
        if (round2(dep.amount) !== round2(txn.amount)) {
          dep.amount = round2(txn.amount);
          changed = true;
        }
        if (toIsoDate(dep.date) !== toIsoDate(txn.date)) {
          dep.date = new Date(txn.date);
          changed = true;
        }
        if (txn.channel && dep.method !== txn.channel) {
          dep.method = txn.channel;
          changed = true;
        }
        if (String(txn.reference) !== ref) {
          txn.reference = ref;
          changed = true;
        }
      } else {
        // Deposit is source of truth -> normalize approved -> verified and propagate to Transaction
        if (dep.status === "approved") {
          dep.status = "verified";
          changed = true;
          creditedDeposits++;
          if (!prevUser && source === "dashboard") {
            approvedDeltaForDashboard = round2(approvedDeltaForDashboard + dep.amount);
          }
          user.notifications.unshift({
            title: "Deposit Credited",
            description: `$${dep.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} has been credited to your XPSBank balance.`,
            date: new Date(),
            status: "pending",
          });
        }

        const expectedCategory = isBankMethodName(dep.method) ? "Bank Deposit" : "Account Funding";
        const expectedChannel = dep.method || txn.channel || "Bank Transfer";

        if (String(txn.reference) !== ref) {
          txn.reference = ref;
          changed = true;
        }
        if (round2(txn.amount) !== round2(dep.amount)) {
          txn.amount = round2(dep.amount);
          changed = true;
        }
        if (toIsoDate(txn.date) !== toIsoDate(dep.date)) {
          txn.date = new Date(dep.date);
          changed = true;
        }
        if (txn.status !== dep.status) {
          txn.status = dep.status;
          changed = true;
        }
        if (txn.channel !== expectedChannel) {
          txn.channel = expectedChannel;
          changed = true;
        }
        if (txn.category !== expectedCategory) {
          txn.category = expectedCategory;
          changed = true;
        }
        if (txn.type !== "deposit") {
          txn.type = "deposit";
          changed = true;
        }
        const currDesc = String(txn.description || "");
        if (!currDesc || /^(Deposit via|Approved deposit via)/i.test(currDesc)) {
          const nextDesc = buildDepositDescription(dep);
          if (currDesc !== nextDesc) {
            txn.description = nextDesc;
            changed = true;
          }
        }
        const currNarr = String(txn.narration || "");
        if (depChanged || !currNarr) {
          const nextNarr = buildDepositNarration(dep);
          if (nextNarr && currNarr !== nextNarr) {
            txn.narration = nextNarr;
            changed = true;
          }
        }
      }
    } else {
      // No matching transaction -> auto-create one
      if (isNewlyApproved) {
        dep.status = "verified";
        creditedDeposits++;
        if (!prevUser && source === "dashboard") {
          approvedDeltaForDashboard = round2(approvedDeltaForDashboard + dep.amount);
        }
        user.notifications.unshift({
          title: "Deposit Credited",
          description: `$${dep.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} has been credited to your XPSBank balance.`,
          date: new Date(),
          status: "pending",
        });
      }

      const newTxn = {
        reference: ref,
        amount: round2(dep.amount),
        fee: 0,
        balanceAfter: round2(user.balance),
        date: dep.date ? new Date(dep.date) : new Date(),
        type: "deposit",
        category: isBankMethodName(dep.method) ? "Bank Deposit" : "Account Funding",
        channel: dep.method || "Bank Transfer",
        status: dep.status,
        description: buildDepositDescription(dep),
        narration: buildDepositNarration(dep),
      };
      user.transactions.push(newTxn);
      matchedTxnIds.add(user.transactions.length - 1);
      changed = true;
    }
  }

  // 3b. If admin added a brand-new deposit row directly inside Transactions, mirror it to Deposits
  if (prevUser) {
    const existingDepositRefs = new Set(user.deposits.map((d) => String(d.reference)));
    const deletedDepositRefs = new Set();
    prevDepositByRef.forEach((_, ref) => {
      if (!existingDepositRefs.has(ref)) deletedDepositRefs.add(ref);
    });

    user.transactions.forEach((txn) => {
      if (txn.type !== "deposit") return;
      const ref = String(txn.reference || "");
      if (!ref || existingDepositRefs.has(ref) || deletedDepositRefs.has(ref)) return;
      const depStatus = mapTxnStatusToDepositStatus(txn.status);
      user.deposits.push({
        reference: ref,
        amount: round2(txn.amount),
        method: txn.channel || "Bank Transfer",
        address: txn.recipientAccount || "",
        hash: ref,
        date: txn.date ? new Date(txn.date) : new Date(),
        status: depStatus,
      });
      existingDepositRefs.add(ref);
      changed = true;
    });
  }

  // 4. Bidirectional sync for WITHDRAWALS <-> TRANSACTIONS (when edited in admin)
  if (prevUser) {
    user.withdrawals.forEach((wd) => {
      const ref = String(wd.reference);
      const prevWd = prevWithdrawalByRef.get(ref);
      const txn = user.transactions.find((t) => t.type === "withdrawal" && String(t.reference) === ref);
      if (!txn) return;
      const prevTxn = prevTxnByRef.get(ref);
      const wdChanged =
        !prevWd ||
        round2(wd.amount) !== round2(prevWd.amount) ||
        String(wd.status || "") !== String(prevWd.status || "") ||
        toIsoDate(wd.date) !== toIsoDate(prevWd.date) ||
        String(wd.method || "") !== String(prevWd.method || "");
      const txnChanged = txnKeyChanged(txn, prevTxn);

      if (wdChanged) {
        if (round2(txn.amount) !== round2(wd.amount)) {
          txn.amount = round2(wd.amount);
          changed = true;
        }
        if (toIsoDate(txn.date) !== toIsoDate(wd.date)) {
          txn.date = new Date(wd.date);
          changed = true;
        }
        if (wd.status && txn.status !== wd.status) {
          txn.status = wd.status;
          changed = true;
        }
        if (wd.method && txn.channel !== wd.method) {
          txn.channel = wd.method;
          changed = true;
        }
      } else if (txnChanged) {
        const mapped = mapTxnStatusToWithdrawalStatus(txn.status);
        if (wd.status !== mapped) {
          wd.status = mapped;
          changed = true;
        }
        if (round2(wd.amount) !== round2(txn.amount)) {
          wd.amount = round2(txn.amount);
          changed = true;
        }
        if (toIsoDate(wd.date) !== toIsoDate(txn.date)) {
          wd.date = new Date(txn.date);
          changed = true;
        }
      }
    });

    // 5. Bidirectional sync for LOANS <-> TRANSACTIONS (when edited in admin)
    user.loans.forEach((ln) => {
      const ref = String(ln.reference);
      const prevLn = prevLoanByRef.get(ref);
      const txn = user.transactions.find((t) => t.type === "loan" && String(t.reference) === ref);
      if (!txn) return;
      const prevTxn = prevTxnByRef.get(ref);
      const lnChanged =
        !prevLn ||
        round2(ln.amount) !== round2(prevLn.amount) ||
        String(ln.status || "") !== String(prevLn.status || "") ||
        toIsoDate(ln.date) !== toIsoDate(prevLn.date);
      const txnChanged = txnKeyChanged(txn, prevTxn);

      if (lnChanged) {
        const mappedTxnStatus = mapLoanStatusToTxnStatus(ln.status);
        if (round2(txn.amount) !== round2(ln.amount)) {
          txn.amount = round2(ln.amount);
          changed = true;
        }
        if (toIsoDate(txn.date) !== toIsoDate(ln.date)) {
          txn.date = new Date(ln.date);
          changed = true;
        }
        if (txn.status !== mappedTxnStatus) {
          txn.status = mappedTxnStatus;
          changed = true;
        }
      } else if (txnChanged) {
        const mappedLnStatus = mapTxnStatusToLoanStatus(txn.status);
        if (ln.status !== mappedLnStatus) {
          ln.status = mappedLnStatus;
          changed = true;
        }
        if (round2(ln.amount) !== round2(txn.amount)) {
          ln.amount = round2(txn.amount);
          changed = true;
        }
        if (toIsoDate(ln.date) !== toIsoDate(txn.date)) {
          ln.date = new Date(txn.date);
          changed = true;
        }
      }
    });
  }

  // 6. Auto-recalculate balance, totalDeposit, and totalWithdrawn
  const newSettledNet = sumSettledNet(user.transactions);
  let balanceDelta = 0;

  if (prevUser) {
    const prevSettledNet = sumSettledNet(prevTxns);
    const prevBalance = round2(prevUser.balance);
    const submittedBalance = round2(user.balance);
    const netDelta = round2(newSettledNet - prevSettledNet);
    const adminManuallyEditedBalance = Math.abs(submittedBalance - prevBalance) >= 0.01;

    if (Math.abs(netDelta) >= 0.01 && !adminManuallyEditedBalance) {
      const nextBalance = round2(prevBalance + netDelta);
      if (nextBalance !== submittedBalance) {
        user.balance = nextBalance;
        balanceDelta = netDelta;
        changed = true;
      }
    }
  } else if (Math.abs(approvedDeltaForDashboard) >= 0.01) {
    user.balance = round2(round2(user.balance) + approvedDeltaForDashboard);
    balanceDelta = approvedDeltaForDashboard;
    changed = true;
  }

  const nextTotalDeposit = sumSettledDeposits(user.deposits);
  if (round2(user.totalDeposit) !== nextTotalDeposit) {
    user.totalDeposit = nextTotalDeposit;
    changed = true;
  }

  const nextTotalWithdrawn = sumSettledWithdrawals(user.withdrawals);
  if (round2(user.totalWithdrawn) !== nextTotalWithdrawn) {
    user.totalWithdrawn = nextTotalWithdrawn;
    changed = true;
  }

  // 7. Sort chronologically (oldest -> newest) so backdated items get exact running balanceAfter
  const originalOrder = user.transactions.map((t, idx) => ({ item: t, idx }));
  originalOrder.sort((a, b) => {
    const diff = toTime(a.item.date) - toTime(b.item.date);
    return diff !== 0 ? diff : a.idx - b.idx;
  });

  const isAlreadySorted = originalOrder.every((entry, idx) => entry.idx === idx);
  if (!isAlreadySorted) {
    user.transactions = originalOrder.map((entry) => entry.item);
    changed = true;
  }

  const depositOrder = user.deposits.map((d, idx) => ({ item: d, idx }));
  depositOrder.sort((a, b) => {
    const diff = toTime(a.item.date) - toTime(b.item.date);
    return diff !== 0 ? diff : a.idx - b.idx;
  });
  if (!depositOrder.every((entry, idx) => entry.idx === idx)) {
    user.deposits = depositOrder.map((entry) => entry.item);
    changed = true;
  }

  // Compute implied opening balance to preserve any historical manual balance adjustments
  let openingBalance = round2(round2(user.balance) - newSettledNet);
  if (Math.abs(openingBalance) < 0.01) openingBalance = 0;

  let running = openingBalance;
  user.transactions.forEach((txn) => {
    const impact = getSignedImpact(txn);
    if (impact !== 0) {
      running = round2(running + impact);
    }
    const prevBalAfter = txn.balanceAfter === undefined || txn.balanceAfter === null ? null : round2(txn.balanceAfter);
    if (prevBalAfter !== running) {
      txn.balanceAfter = running;
      changed = true;
    }
  });

  return { changed, balanceDelta, creditedDeposits, openingBalance };
}

/**
 * Helper for AdminBro before-edit hook: auto-fills missing references on newly added
 * deposits, transactions, withdrawals, and loans so Mongoose validation never rejects them.
 */
function ensurePayloadReferences(payload) {
  if (!payload || typeof payload !== "object") return payload;
  const collections = [
    { name: "deposits", prefix: "DEP" },
    { name: "transactions", prefix: "TXN" },
    { name: "withdrawals", prefix: "WDR" },
    { name: "loans", prefix: "LN" },
  ];

  collections.forEach(({ name, prefix }) => {
    const indices = new Set();
    const re = new RegExp(`^${name}\\.(\\d+)\\.`);
    Object.keys(payload).forEach((key) => {
      const m = key.match(re);
      if (m) indices.add(m[1]);
    });

    indices.forEach((idx) => {
      const refKey = `${name}.${idx}.reference`;
      const dateKey = `${name}.${idx}.date`;
      if (!payload[refKey] || !String(payload[refKey]).trim()) {
        let p = prefix;
        if (name === "transactions") {
          const typeVal = String(payload[`transactions.${idx}.type`] || "").toLowerCase();
          if (typeVal === "deposit") p = "DEP";
          else if (typeVal === "withdrawal") p = "WDR";
          else if (typeVal === "loan") p = "LN";
        }
        payload[refKey] = generateReference(p, payload[dateKey] || null);
      }
    });
  });

  return payload;
}

module.exports = {
  ensureUserRoutingNumbers,
  reconcileUserLedger,
  ensurePayloadReferences,
  getSignedImpact,
  sumSettledNet,
  sumSettledDeposits,
  sumSettledWithdrawals,
  round2,
  toPlain,
};
