"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Brand } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";
import { Radio, TextField } from "@/components/ui/fields";
import { Modal } from "@/components/ui/modal";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";
import { HOME_FOR, useLogin, useSession } from "@/lib/hooks/session";
import type { Role } from "@/lib/types";
import { Lines } from "@/components/motion/lines";

const ROLES: { value: Role; label: string; user: string }[] = [
  { value: "hostel", label: "Hostel", user: "Username" },
  { value: "judge", label: "Judge", user: "Email" },
  { value: "club", label: "Club", user: "Username" },
  { value: "convener", label: "Convener", user: "Username" },
];

const isRole = (v: string | null): v is Role => !!v && ROLES.some((r) => r.value === v);

export function LoginForm() {
  const params = useSearchParams();
  const router = useRouter();
  const session = useSession();
  const login = useLogin();
  const initialRole = params.get("role");
  const [role, setRole] = useState<Role>(isRole(initialRole) ? initialRole : "hostel");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [forgot, setForgot] = useState(false);

  const next = params.get("next");
  const destination = (r: Role) => (next && next.startsWith("/") && !next.startsWith("//") ? next : HOME_FOR[r]);

  // Already signed in: go straight to the dashboard.
  useEffect(() => {
    if (session.data && !login.isPending && !login.isSuccess) router.replace(HOME_FOR[session.data.role]);
  }, [session.data, login.isPending, login.isSuccess, router]);

  const err = login.error instanceof ApiError ? login.error : null;
  const fields = err?.fields ?? {};

  const submit = (e: FormEvent) => {
    e.preventDefault();
    login.mutate(
      { role, username, password },
      {
        onSuccess: (s) => router.push(s.role === role ? destination(s.role) : HOME_FOR[s.role]),
      },
    );
  };

  return (
    <form onSubmit={submit} noValidate className="flex w-full max-w-[460px] flex-col gap-6">
      <Brand />
      <div className="h-2 md:h-4" />
      <Lines as="h1" className="text-h2">
        Log in to <em>Sahyog</em>
      </Lines>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-caption text-muted">Log in as</legend>
        <div className="grid grid-cols-2 gap-3 md:gap-4">
          {ROLES.map((r) => {
            const on = role === r.value;
            return (
              <label
                key={r.value}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-md border p-4 text-body transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink",
                  on ? "border-ink bg-ink text-white" : "border-field bg-surface hover:bg-tint",
                )}
              >
                <input
                  type="radio"
                  name="role"
                  value={r.value}
                  checked={on}
                  onChange={() => {
                    setRole(r.value);
                    login.reset();
                  }}
                  className="sr-only"
                />
                <Radio checked={on} inverse={on} />
                {r.label}
              </label>
            );
          })}
        </div>
      </fieldset>
      <TextField
        label={ROLES.find((r) => r.value === role)!.user}
        value={username}
        onChange={setUsername}
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        error={fields.username}
      />
      <TextField
        label="Password"
        type="password"
        value={password}
        onChange={setPassword}
        autoComplete="current-password"
        error={fields.password}
      />
      <Button type="submit" variant="filled" size="lg" full loading={login.isPending}>
        Log in
      </Button>
      <button
        type="button"
        onClick={() => setForgot(true)}
        className="self-start text-small underline underline-offset-4"
      >
        Forgot password?
      </button>

      <Modal
        open={forgot}
        onClose={() => setForgot(false)}
        title="Forgot password"
        actions={
          <Button variant="filled" onClick={() => setForgot(false)}>
            Done
          </Button>
        }
      >
        <p className="text-body">
          {role === "hostel"
            ? "Ask the Sahyog convener to send new credentials to your Hostel Welfare Secretary’s email."
            : "Ask the Sahyog convener to reset it."}{" "}
          <a href="mailto:convener@iitg.ac.in" className="underline underline-offset-4">
            convener@iitg.ac.in
          </a>
        </p>
      </Modal>
    </form>
  );
}
