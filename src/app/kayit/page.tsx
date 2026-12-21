import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-ui";
import { SignupForm } from "@/components/signup-form";

export const metadata: Metadata = { title: "Kayıt ol | Focus Planet" };

export default function SignupPage() {
  return (
    <AuthShell
      title="Hesap oluştur"
      subtitle="Gezegenini kurmak için birkaç bilgi yeterli."
      footer={
        <>
          Zaten hesabın var mı?
          <Link href="/giris" className="inline-flex min-h-11 items-center px-1 font-bold text-amber-300 hover:text-amber-200">
            Giriş yap
          </Link>
        </>
      }
    >
      <SignupForm />
    </AuthShell>
  );
}
