import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, CheckCircle2, LockKeyhole } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCmsAuth } from "@/lib/cms-auth";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";

export const Route = createFileRoute("/cms/auth")({
  head: () => ({
    meta: [
      { title: "Sign in or create an account — CMS" },
      { name: "description", content: "Create a private CMS citizen account to submit reports and follow updates." },
      { property: "og:title", content: "Sign in or create an account — CMS" },
      { property: "og:description", content: "Secure access to your CMS civic reports." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CmsAuthPage,
});

function CmsAuthPage() {
  const { user, loading } = useCmsAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  if (!loading && user) {
    return <div className="cms-state-panel"><CheckCircle2 size={28} /><h1>You’re signed in.</h1><p>Your reports and private evidence are ready.</p><Button asChild className="cms-primary-button"><Link to="/cms/dashboard" search={{ submitted: undefined }}>Open my dashboard <ArrowRight size={16} /></Link></Button></div>;
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: `${window.location.origin}/cms/auth`,
          },
        });
        if (signUpError) throw signUpError;
        if (!data.session) setMessage("Check your email to confirm your account. Your reports will be ready after confirmation.");
        else await navigate({ to: "/cms/dashboard", search: { submitted: undefined } });
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (signInError) throw signInError;
        await navigate({ to: "/cms/dashboard", search: { submitted: undefined } });
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We couldn’t complete that request. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const socialSignIn = async (provider: "google" | "lovable") => {
    setError("");
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/cms/auth/callback` });
      if (result.error) throw result.error;
      if (!result.redirected) await navigate({ to: "/cms/dashboard", search: { submitted: undefined } });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We couldn’t complete that sign-in. Please try again.");
      setBusy(false);
    }
  };

  return (
    <div className="cms-auth-layout">
      <section className="cms-auth-aside">
        <Link to="/cms" className="cms-back-link"><ArrowLeft size={15} /> Back to overview</Link>
        <div className="cms-auth-aside-copy"><LockKeyhole size={21} /><p className="cms-eyebrow">YOUR CIVIC WORKSPACE</p><h1>Keep your report<br /><em>in your hands.</em></h1><p>Sign in to save a draft, add private evidence, and see each status update in one place.</p></div>
        <span className="cms-auth-aside-foot">Private by default · You control your evidence</span>
      </section>
      <section className="cms-auth-form-wrap">
        <div className="cms-auth-form">
          <p className="cms-eyebrow">{mode === "signup" ? "JOIN THE CIVIC PORTAL" : "WELCOME BACK"}</p>
          <h2>{mode === "signup" ? "Create your account" : "Sign in"}</h2>
          <p className="cms-auth-subtitle">Use one account to manage and track your reports.</p>
          <div className="cms-auth-mode" role="tablist" aria-label="Account access">
            <Button type="button" variant="ghost" role="tab" aria-selected={mode === "signup"} onClick={() => { setMode("signup"); setError(""); setMessage(""); }}>Create account</Button>
            <Button type="button" variant="ghost" role="tab" aria-selected={mode === "signin"} onClick={() => { setMode("signin"); setError(""); setMessage(""); }}>Sign in</Button>
          </div>
          <form onSubmit={submit} className="cms-form-stack">
            {mode === "signup" && <div className="cms-field"><Label htmlFor="cms-name">Display name</Label><Input id="cms-name" autoComplete="name" required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="How should we address you?" /></div>}
            <div className="cms-field"><Label htmlFor="cms-email">Email address</Label><Input id="cms-email" type="email" autoComplete="email" required maxLength={255} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></div>
            <div className="cms-field"><Label htmlFor="cms-password">Password</Label><Input id="cms-password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} maxLength={72} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></div>
            {error && <p className="cms-form-message cms-form-error" role="alert">{error}</p>}
            {message && <p className="cms-form-message cms-form-success" role="status">{message}</p>}
            <Button type="submit" disabled={busy} className="cms-primary-button cms-form-submit">{busy ? "Please wait…" : mode === "signup" ? "Create private account" : "Sign in securely"}<ArrowRight size={16} /></Button>
          </form>
          <div className="cms-auth-separator"><span />or continue with<span /></div>
          <div className="cms-social-buttons">
            <Button type="button" variant="outline" disabled={busy} className="cms-social-button" onClick={() => void socialSignIn("google")}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
              Continue with Google
            </Button>
            <Button type="button" variant="outline" disabled={busy} className="cms-social-button" onClick={() => void socialSignIn("lovable")}>Continue with Lovable</Button>
          </div>
          <p className="cms-auth-privacy"><LockKeyhole size={13} /> Your email and profile are not included in public report tracking.</p>
        </div>
      </section>
    </div>
  );
}