import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { ResetPasswordForm } from "@/components/reset-password-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Atur ulang kata sandi",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <div className="mx-auto w-full max-w-md">
      <div className="card p-5 sm:p-6">
        <Brand className="mb-5" />
        <h1 className="font-display text-2xl leading-tight text-forest-900">
          Atur kata sandi baru
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
          Masukkan kata sandi baru untuk akun ResepKan kamu.
        </p>
        <div className="mt-5">
          <ResetPasswordForm />
        </div>
        <p className="mt-4 text-center text-[11px] text-stone-400">
          Tautan kedaluwarsa?{" "}
          <Link href="/login" className="font-semibold text-forest-700 underline underline-offset-2">
            Minta tautan baru
          </Link>
        </p>
      </div>
    </div>
  );
}
