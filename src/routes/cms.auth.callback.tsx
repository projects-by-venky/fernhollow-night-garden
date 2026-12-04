import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useCmsAuth } from "@/lib/cms-auth";

export const Route = createFileRoute("/cms/auth/callback")({
  head: () => ({
    meta: [
      { title: "Finishing sign-in — CMS" },
      { name: "description", content: "Finish signing in to the CMS civic portal." },
      { property: "og:title", content: "Finishing sign-in — CMS" },
      { property: "og:description", content: "Securely returning to your CMS citizen workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthCallback,
});

function AuthCallback() {
  const { user, loading } = useCmsAuth();
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (user) {
      void navigate({ to: "/cms/dashboard", search: { submitted: undefined }, replace: true });
    } else {
      setFailed(true);
    }
  }, [loading, user, navigate]);

  if (!failed) return <div className="cms-state-panel"><LoaderCircle className="cms-spin" size={23} /><h1>Finishing sign-in…</h1><p>Taking you back to your private civic workspace.</p></div>;

  return <div className="cms-state-panel"><CheckCircle2 size={28} /><h1>Sign-in wasn’t completed.</h1><p>You can return to the CMS and try again.</p><Button asChild className="cms-primary-button"><Link to="/cms/auth">Back to sign in</Link></Button></div>;
}