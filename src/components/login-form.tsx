"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "@/actions/auth";
import { LogIn } from "lucide-react";

export default function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="username" className="mb-1 block text-xs font-semibold text-spa-text">Username</label>
        <input
          id="username" name="username" autoComplete="username" required autoFocus
          className="w-full rounded-lg border border-spa-border bg-white px-3 py-2.5 text-sm focus:border-spa-accent focus:outline-none focus:ring-1 focus:ring-spa-accent"
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-xs font-semibold text-spa-text">Password</label>
        <input
          id="password" name="password" type="password" autoComplete="current-password" required
          className="w-full rounded-lg border border-spa-border bg-white px-3 py-2.5 text-sm focus:border-spa-accent focus:outline-none focus:ring-1 focus:ring-spa-accent"
        />
      </div>
      {state.error && (
        <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">
          {state.error}
        </p>
      )}
      <button
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-spa-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-spa-primary-soft disabled:opacity-60"
      >
        <LogIn className="h-4 w-4" /> {pending ? "Memproses..." : "Masuk"}
      </button>
    </form>
  );
}
