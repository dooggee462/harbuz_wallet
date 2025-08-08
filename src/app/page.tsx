"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";

type Transaction = {
  id: string;
  type: "send" | "receive";
  amount: number; // in harbuji
  to?: string;
  from?: string;
  timestamp: number;
  note?: string;
};

function loadNumberFromStorage(key: string, fallback: number): number {
  if (typeof window === "undefined") return fallback;
  const raw = window.localStorage.getItem(key);
  const parsed = raw ? Number(raw) : NaN;
  return Number.isFinite(parsed) ? parsed : fallback;
}

function loadTransactions(): Transaction[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem("harbuz_wallet_transactions");
    return raw ? (JSON.parse(raw) as Transaction[]) : [];
  } catch {
    return [];
  }
}

export default function Home() {
  const [balance, setBalance] = useState<number>(0);
  const [address, setAddress] = useState<string>("");
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  // form state
  const [sendTo, setSendTo] = useState("");
  const [amount, setAmount] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");

  // initialize from localStorage
  useEffect(() => {
    const initialBalance = loadNumberFromStorage("harbuz_wallet_balance", 100);
    const existingAddress =
      (typeof window !== "undefined" && window.localStorage.getItem("harbuz_wallet_address")) || "";
    const txs = loadTransactions();

    setBalance(initialBalance);
    setAddress(existingAddress || generateAddress());
    setTransactions(txs);
  }, []);

  // persist balance, address, transactions
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("harbuz_wallet_balance", String(balance));
  }, [balance]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("harbuz_wallet_address", address);
  }, [address]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("harbuz_wallet_transactions", JSON.stringify(transactions));
  }, [transactions]);

  function generateAddress(): string {
    const newAddr = `HRBZ-${Math.random().toString(36).slice(2, 6)}-${Math.random()
      .toString(36)
      .slice(2, 6)}-${Date.now().toString(36).slice(-4)}`.toUpperCase();
    if (typeof window !== "undefined") {
      window.localStorage.setItem("harbuz_wallet_address", newAddr);
    }
    return newAddr;
  }

  function handleReceiveDemo(amountToReceive: number) {
    const clamped = Math.max(1, Math.floor(amountToReceive));
    setBalance((b) => b + clamped);
    setTransactions((txs) => [
      {
        id: cryptoRandomId(),
        type: "receive",
        amount: clamped,
        from: "Fermier generos",
        timestamp: Date.now(),
        note: "Recoltă bonus",
      },
      ...txs,
    ]);
    setSuccess(`Ai primit ${clamped} harbuji!`);
    setError("");
  }

  function cryptoRandomId(): string {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const parsedAmount = Math.floor(Number(amount));
    if (!sendTo || sendTo.length < 4) {
      setError("Te rog introdu adresa destinatarului (minim 4 caractere).");
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Suma trebuie să fie un număr întreg pozitiv.");
      return;
    }
    if (parsedAmount > balance) {
      setError("Fonduri insuficiente în portofel.");
      return;
    }

    setBalance((b) => b - parsedAmount);
    setTransactions((txs) => [
      {
        id: cryptoRandomId(),
        type: "send",
        amount: parsedAmount,
        to: sendTo,
        timestamp: Date.now(),
        note: note || undefined,
      },
      ...txs,
    ]);
    setSuccess(`Ai trimis ${parsedAmount} harbuji către ${sendTo}.`);
    setSendTo("");
    setAmount("");
    setNote("");
  }

  const formattedBalance = useMemo(() => `${balance} 🍉`, [balance]);

  return (
    <div className="font-sans min-h-screen grid grid-rows-[auto_1fr] p-6 sm:p-10">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
          <span className="inline-flex items-center gap-2">
            <Image src="/watermelon.svg" alt="Harbuz" width={28} height={28} priority />
            Harbuz Wallet
          </span>
        </h1>
        <button
          type="button"
          className="text-xs rounded-md border px-3 py-1.5 hover:bg-[#f2f2f2] dark:hover:bg-[#1a1a1a]"
          onClick={() => setAddress(generateAddress())}
        >
          Generează adresă
        </button>
      </header>

      <main className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border p-5 flex flex-col gap-4">
          <div>
            <div className="text-sm text-[#666]">Adresa mea</div>
            <div className="font-mono text-lg break-all">{address || "…"}</div>
          </div>
          <div>
            <div className="text-sm text-[#666]">Sold</div>
            <div className="text-4xl font-bold">{formattedBalance}</div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className="rounded-md border px-3 py-2 text-sm hover:bg-[#f2f2f2] dark:hover:bg-[#1a1a1a]"
              onClick={() => handleReceiveDemo(5)}
            >
              Primește 5 🍉
            </button>
            <button
              type="button"
              className="rounded-md border px-3 py-2 text-sm hover:bg-[#f2f2f2] dark:hover:bg-[#1a1a1a]"
              onClick={() => handleReceiveDemo(20)}
            >
              Primește 20 🍉
            </button>
          </div>
          {error && (
            <div className="text-sm text-red-600" role="alert">
              {error}
            </div>
          )}
          {success && (
            <div className="text-sm text-green-600" role="status">
              {success}
            </div>
          )}
        </section>

        <section className="rounded-xl border p-5">
          <h2 className="text-lg font-medium mb-4">Trimite harbuji</h2>
          <form className="grid gap-4" onSubmit={handleSend}>
            <label className="grid gap-1">
              <span className="text-sm text-[#666]">Către adresa</span>
              <input
                className="rounded-md border px-3 py-2 bg-transparent"
                placeholder="Ex: HRBZ-ABCD-1234"
                value={sendTo}
                onChange={(e) => setSendTo(e.target.value)}
              />
            </label>
            <label className="grid gap-1">
              <span className="text-sm text-[#666]">Suma (🍉)</span>
              <input
                className="rounded-md border px-3 py-2 bg-transparent"
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            <label className="grid gap-1">
              <span className="text-sm text-[#666]">Notiță (opțional)</span>
              <input
                className="rounded-md border px-3 py-2 bg-transparent"
                placeholder="Descriere scurtă"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <button
              type="submit"
              className="rounded-md border px-3 py-2 text-sm font-medium bg-foreground text-background hover:opacity-90"
            >
              Trimite
            </button>
          </form>
        </section>

        <section className="rounded-xl border p-5 md:col-span-2">
          <h2 className="text-lg font-medium mb-4">Tranzacții</h2>
          {transactions.length === 0 ? (
            <div className="text-sm text-[#666]">Nu există tranzacții încă.</div>
          ) : (
            <ul className="divide-y">
              {transactions.map((tx) => (
                <li key={tx.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={
                          tx.type === "receive"
                            ? "text-green-600 font-medium"
                            : "text-red-600 font-medium"
                        }
                      >
                        {tx.type === "receive" ? "+" : "-"}
                        {tx.amount} 🍉
                      </span>
                      <span className="text-xs text-[#666] font-mono">
                        {new Date(tx.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-sm truncate">
                      {tx.type === "send" ? (
                        <>
                          Către: <span className="font-mono">{tx.to}</span>
                        </>
                      ) : (
                        <>
                          De la: <span className="font-mono">{tx.from}</span>
                        </>
                      )}
                    </div>
                    {tx.note && (
                      <div className="text-xs text-[#666] truncate">{tx.note}</div>
                    )}
                  </div>
                  <div className="text-xs text-[#999] font-mono shrink-0">
                    {tx.id.slice(0, 8)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
