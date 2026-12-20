import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-ui";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Giriş yap | Focus Planet" };

export default function LoginPage() {
  return (
    <AuthShell
      title="Tekrar hoş geldin"
      subtitle="Gezegenine dönmek için giriş yap."
      footer={
        <>
          Hesabın yok mu?
          <Link href="/kayit" className="inline-flex min-h-11 items-center px-1 font-bold text-amber-300 hover:text-amber-200">
            Kayıt ol
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
