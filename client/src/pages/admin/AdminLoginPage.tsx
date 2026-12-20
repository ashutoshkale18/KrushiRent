import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Tractor } from 'lucide-react';
import { authService } from '@/services/misc.service';
import toast from 'react-hot-toast';

const schema = z.object({
  email: z.string().email('forms.invalid_email'),
  password: z.string().min(1, 'forms.required'),
});

type FormData = z.infer<typeof schema>;

export function AdminLoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const result = await authService.login(data.email, data.password);
      localStorage.setItem('kr_access_token', result.accessToken);
      if (result.refreshToken) {
        localStorage.setItem('kr_refresh_token', result.refreshToken);
      }
      localStorage.setItem('kr_admin', JSON.stringify(result.admin));
      toast.success(t('auth.login_success'));
      navigate('/admin');
    } catch (err: any) {
      toast.error(err?.response?.data?.error?.message || t('auth.login_failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-14 w-14 bg-brand-600 rounded-2xl mb-3">
            <Tractor size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{t('auth.admin_login_title')}</h1>
          <p className="text-gray-500 text-sm mt-1">{t('auth.admin_login_subtitle')}</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="card p-6 space-y-4">
          <div>
            <label className="label">{t('auth.email_label')}</label>
            <input
              {...register('email')}
              type="email"
              className="input"
              placeholder={t('auth.email_placeholder')}
            />
            {errors.email && (
              <p className="text-xs text-red-500 mt-1">{t(errors.email.message as any)}</p>
            )}
          </div>

          <div>
            <label className="label">{t('auth.password_label')}</label>
            <input
              {...register('password')}
              type="password"
              className="input"
              placeholder={t('auth.password_placeholder')}
            />
            {errors.password && (
              <p className="text-xs text-red-500 mt-1">{t(errors.password.message as any)}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full justify-center py-3 mt-2"
          >
            {loading ? t('auth.signing_in') : t('auth.login_button')}
          </button>
        </form>
      </div>
    </div>
  );
}
