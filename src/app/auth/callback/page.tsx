import type { Metadata } from "next";
import { AuthCallback } from "@/components/auth-callback";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Menyelesaikan masuk",
  robots: { index: false, follow: false },
};

export default async function AuthCallbackPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const rawNext = params.next;
  const next = rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/generate";
  return <AuthCallback next={next} />;
}
