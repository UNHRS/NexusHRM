import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate } from 'react-router';
import { z } from 'zod';
import { Logo } from '@/components/layout/Logo';
import DotGrid from '@/components/react-bits/DotGrid';
import { Button, IconButton } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { FormError } from '@/components/ui/States';
import { homePath } from '@/lib/permissions';
import { useLogin, useSession } from './session';

const schema = z.object({
  username: z.string().trim().min(1, 'Enter your username'),
  password: z.string().min(1, 'Enter your password')
});

const demoUsers = ['admin', 'manager.recruitment', 'employee.aasha'];

export default function LoginPage() {
  const session = useSession();
  const login = useLogin();
  const [showPassword, setShowPassword] = useState(false);
  const { register, handleSubmit, setValue, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { username: '', password: '' }
  });

  if (session.data) return <Navigate to={homePath[session.data.role]} replace />;

  function fillDemoUser(username: string) {
    setValue('username', username, { shouldValidate: true });
    setValue('password', 'password123', { shouldValidate: true });
  }

  return (
    <main className="relative grid min-h-dvh place-items-center px-4 py-10">
      <div className="absolute inset-0" aria-hidden>
        <DotGrid dotSize={3} gap={26} baseColor="#c9d3df" activeColor="#1458cc" proximity={130} />
      </div>

      <div className="relative w-full max-w-[420px] rounded-card border bg-surface p-6 sm:p-8">
        <Logo className="size-10" />
        <h1 className="mt-5 text-[26px] font-bold tracking-[-0.02em]">Welcome back</h1>
        <p className="mt-1 text-muted">Sign in to manage your people, time, and payroll.</p>

        <form
          noValidate
          data-testid="login-form"
          onSubmit={handleSubmit((credentials) => login.mutate(credentials))}
          className="mt-7 space-y-5"
        >
          <TextField
            label="Username"
            autoComplete="username"
            autoCapitalize="none"
            autoFocus
            data-testid="username-input"
            error={formState.errors.username?.message}
            {...register('username')}
          />
          <div className="relative">
            <TextField
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className="pr-11"
              data-testid="password-input"
              error={formState.errors.password?.message}
              {...register('password')}
            />
            <IconButton
              icon={showPassword ? EyeOff : Eye}
              label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-1 top-[30px] size-8"
              onClick={() => setShowPassword((shown) => !shown)}
            />
          </div>
          <Button type="submit" loading={login.isPending} className="h-11 w-full" data-testid="login-button">
            {login.isPending ? 'Signing in…' : 'Sign in'}
          </Button>
          <FormError message={login.error?.message} testId="login-error" />
        </form>

        {import.meta.env.DEV && (
          <div className="mt-6 border-t pt-5">
            <p className="text-[13px] text-muted">Development only: fill in a seeded account</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {demoUsers.map((username) => (
                <Button key={username} variant="secondary" size="sm" onClick={() => fillDemoUser(username)}>
                  {username}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
