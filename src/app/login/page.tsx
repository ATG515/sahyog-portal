import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login";
import { PageTransition } from "@/components/motion/page-transition";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <PageTransition>
      <div className="flex min-h-dvh bg-page">
        <div data-reveal="fade" className="relative hidden w-1/2 max-w-[720px] shrink-0 lg:block">
          <Image src="/images/login.png" alt="" fill priority sizes="720px" className="object-cover" />
        </div>
        <main className="flex flex-1 items-start justify-center px-4 pt-6 pb-16 lg:items-center lg:py-12">
          <Suspense>
            <LoginForm />
          </Suspense>
        </main>
      </div>
    </PageTransition>
  );
}
