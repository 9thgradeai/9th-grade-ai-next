import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <Suspense fallback={null}>
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
        <SignIn />
      </div>
    </Suspense>
  );
}
