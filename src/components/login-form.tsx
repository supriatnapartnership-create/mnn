"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, LogIn, LoaderCircle } from "lucide-react";
import { loginAction } from "@/app/admin/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, {});
  const [visible, setVisible] = useState(false);
  return <form action={action} className="login-form">
    <label className="field">Email<input name="email" type="email" autoComplete="username" placeholder="Email admin" required maxLength={254} /></label>
    <label className="field">Kata sandi<span className="password-field"><input name="password" type={visible ? "text" : "password"} autoComplete="current-password" placeholder="Masukkan kata sandi" required maxLength={200} /><button className="icon-button" type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>
    {state.error && <p className="form-error" role="alert">{state.error}</p>}
    <button className="button button-primary" type="submit" disabled={pending}>{pending ? <><LoaderCircle className="spin" size={18} />Memeriksa…</> : <>Masuk ke dashboard <LogIn size={18} /></>}</button>
  </form>;
}
