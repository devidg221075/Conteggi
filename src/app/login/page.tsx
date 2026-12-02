"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sent" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await createClient().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${location.origin}/auth/callback`, shouldCreateUser: false },
    });
    setState(error ? "error" : "sent");
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Gestionale</h1>
        <p className="mt-1 text-[color:var(--muted)]">Accesso privato. Ti mando un link via email.</p>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="la tua email"
          className="h-12 rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] px-4"
        />
        <button className="h-12 rounded-full bg-brand font-semibold">Ricevi il link</button>
      </form>
      {state === "sent" && <p className="text-[color:var(--positive)]">Controlla la posta e apri il link.</p>}
      {state === "error" && <p className="text-[color:var(--negative)]">Non riesco a inviare il link. Riprova.</p>}
    </main>
  );
}
