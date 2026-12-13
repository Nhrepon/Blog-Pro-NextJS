import type { Metadata } from "next";
import { login } from "@/lib/actions";
export const metadata: Metadata = { title: "Sign in", robots: { index: false } };
export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-sm px-4 py-20">
      <h1 className="font-serif text-3xl font-semibold">Sign in</h1>
      <form action={login} className="mt-6 space-y-4 rounded-xl border border-line bg-surface p-6">
        {error && <p role="alert" className="text-sm text-red-700">Email or password is incorrect.</p>}
        <label className="block text-sm">Email<input name="email" type="email" required autoComplete="username" className="field mt-1" /></label>
        <label className="block text-sm">Password<input name="password" type="password" required autoComplete="current-password" className="field mt-1" /></label>
        <button className="btn w-full justify-center">Sign in</button>
      </form>
    </div>
  );
}
