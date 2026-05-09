"use client";

import { useMemo, useState } from "react";
import { demoClients } from "@/lib/demo-fixtures";
import { Button } from "@/components/ui/button";

type Client = {
  id: string;
  name: string;
  company: string;
  email: string;
  phone?: string;
};

function avatarColor(name: string) {
  const variants = ["avatar-teal", "avatar-blue", "avatar-purple", "avatar-amber"];
  return variants[name.length % variants.length];
}

function Initials({ name }: { name: string }) {
  return (
    <div className={`avatar-initials h-10 w-10 rounded-xl text-sm ${avatarColor(name)}`}>
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

export function OfflineClientsManager() {
  const [clients, setClients] = useState<Client[]>(demoClients);
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const sorted = useMemo(
    () => [...clients].sort((a, b) => a.name.localeCompare(b.name)),
    [clients],
  );

  function addClient() {
    if (!name.trim()) return;
    setClients((prev) => [
      {
        id: `offline-client-${crypto.randomUUID()}`,
        name: name.trim(),
        company: company.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
      },
      ...prev,
    ]);
    setName("");
    setCompany("");
    setEmail("");
    setPhone("");
  }

  return (
    <>
      <section className="surface-panel overflow-hidden">
        <div className="panel-header">
          <h2 className="text-sm font-semibold text-foreground">New client</h2>
        </div>
        <div className="grid gap-4 p-6 md:grid-cols-2">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-muted">
              Name *
            </label>
            <input
              className="input-field"
              placeholder="Amina Rahman"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-muted">
              Company
            </label>
            <input
              className="input-field"
              placeholder="Northwind Ventures"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-muted">
              Email
            </label>
            <input
              type="email"
              className="input-field"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-muted">
              Phone
            </label>
            <input
              className="input-field"
              placeholder="+1 555 0100"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <Button type="button" className="min-h-[44px]" onClick={addClient}>
              Save client
            </Button>
          </div>
        </div>
      </section>

      <div className="panel-header">
        <h2 className="text-sm font-semibold text-foreground">All clients</h2>
        <span className="text-xs text-muted">{sorted.length} items</span>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {sorted.map((c) => (
          <li key={c.id} className="surface-panel list-row-interactive flex items-start gap-4 p-4">
            <Initials name={c.name} />
            <div className="min-w-0 flex-1">
              <p className="font-medium text-foreground">{c.name}</p>
              <p className="mt-1 text-sm text-muted">
                {[c.company, c.email, c.phone].filter(Boolean).join(" · ") || "—"}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
