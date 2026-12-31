import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <Suspense fallback={null}>
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
        <SignUp />
      </div>
    </Suspense>
  );
}
