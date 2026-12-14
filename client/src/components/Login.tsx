import { FormEvent, ReactNode, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Mail, Lock } from 'lucide-react';

export const Login = (): ReactNode => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-5 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-line/70 bg-white shadow-[0_18px_45px_rgba(58,39,74,0.10)]">
        <div className="h-1.5 bg-gradient-to-r from-lilac via-lavender to-mint" />
        <div className="flex flex-col items-center px-8 pt-8">
          <img src="/logo.svg" alt="Inquieta Dulzura" className="mx-auto mb-4 h-24 w-auto" />
          <h1 className="font-display text-center text-2xl font-medium tracking-tight text-ink">
            Iniciar Sesión
          </h1>
          <p className="mt-1 text-center text-sm text-ink-soft">
            Acceso al panel de administración
          </p>
        </div>
        <div className="px-8 pt-6 pb-8">
          {error && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-ink-soft">
                Email
              </Label>
              <div className="relative">
                <Mail
                  className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-lavender"
                  aria-hidden="true"
                />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="tu@email.com"
                  className="border-line bg-cream/50 pl-9 focus-visible:border-lavender"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-ink-soft">
                Contraseña
              </Label>
              <div className="relative">
                <Lock
                  className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-lavender"
                  aria-hidden="true"
                />
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  minLength={6}
                  className="border-line bg-cream/50 pl-9 focus-visible:border-lavender"
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full bg-plum text-cream hover:bg-plum/90"
              disabled={loading}
            >
              {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
