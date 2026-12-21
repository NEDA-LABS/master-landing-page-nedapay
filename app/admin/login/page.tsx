import type { Metadata } from 'next';
import LoginForm from '@/components/admin/login-form';

export const metadata: Metadata = { title: 'Admin · Sign in' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; denied?: string }>;
}) {
  const { next, denied } = await searchParams;
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#f4eede] dark:bg-black px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="font-display text-4xl text-slate-900 dark:text-white">NEDApay</h1>
          <p className="text-[11px] font-mono tracking-[0.2em] text-slate-400 dark:text-slate-600 uppercase mt-1">
            Newsroom Admin
          </p>
        </div>
        {denied ? (
          <p className="mb-4 text-center text-sm text-red-600 dark:text-red-400">
            This account cannot use the newsroom admin.
          </p>
        ) : null}
        <LoginForm next={next ?? '/admin'} />
      </div>
    </main>
  );
}
