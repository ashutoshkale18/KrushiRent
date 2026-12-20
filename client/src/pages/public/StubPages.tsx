import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Heart, Search, FileQuestion, ArrowLeft } from 'lucide-react';

export function SupplierDetailPage() {
  const { t } = useTranslation();
  return (
    <div className="page-container py-12 text-center text-gray-500">
      <h1 className="section-title mb-2">{t('supplier.title')}</h1>
      <p className="text-sm">{t('common.loading')}</p>
    </div>
  );
}

export function CategoryPage() {
  const { t } = useTranslation();
  return (
    <div className="page-container py-12 text-center text-gray-500">
      <h1 className="section-title mb-2">{t('categories.title')}</h1>
      <p className="text-sm">{t('common.loading')}</p>
    </div>
  );
}

export function FavoritesPage() {
  const { t } = useTranslation();
  return (
    <div className="page-container py-16 text-center">
      <div className="max-w-md mx-auto space-y-4">
        <div className="h-16 w-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto">
          <Heart size={32} />
        </div>
        <h1 className="text-2xl font-bold text-gray-900">{t('nav.favorites')}</h1>
        <p className="text-sm text-gray-500">{t('empty.no_favorites_desc')}</p>
        <Link to="/search" className="btn-primary inline-flex items-center gap-2 mt-4">
          <Search size={16} />
          {t('hero.find_nearby')}
        </Link>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { t } = useTranslation();
  return (
    <div className="page-container py-12 text-center text-gray-500">
      <h1 className="section-title mb-2">{t('app_name')}</h1>
      <p className="text-sm">{t('common.made_for_satara')}</p>
    </div>
  );
}

export function RequestEquipmentPage() {
  const { t } = useTranslation();
  return (
    <div className="page-container py-12 max-w-xl mx-auto px-4">
      <div className="card p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-gray-900">{t('request.title')}</h1>
          <p className="text-sm text-gray-500">{t('request.subtitle')}</p>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); alert(t('request.success')); }} className="space-y-4">
          <div>
            <label className="label">{t('request.equipment_name')} *</label>
            <input required type="text" className="input" placeholder={t('request.equipment_name_placeholder')} />
          </div>

          <div>
            <label className="label">{t('request.description')}</label>
            <textarea rows={3} className="input" placeholder={t('request.description_placeholder')} />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">{t('request.your_name')}</label>
              <input type="text" className="input" placeholder={t('request.your_name_placeholder')} />
            </div>
            <div>
              <label className="label">{t('request.your_phone')}</label>
              <input type="tel" className="input" placeholder={t('request.your_phone_placeholder')} />
            </div>
          </div>

          <button type="submit" className="btn-primary w-full justify-center py-3 text-base font-bold">
            {t('request.submit')}
          </button>
        </form>
      </div>
    </div>
  );
}

export function AboutPage() {
  const { t } = useTranslation();
  return (
    <div className="page-container py-12 max-w-2xl mx-auto px-4 space-y-6">
      <h1 className="text-3xl font-black text-gray-900">{t('nav.about')}</h1>
      <div className="card p-6 space-y-4 text-gray-700 leading-relaxed text-sm sm:text-base">
        <p>
          <strong className="text-gray-900">{t('app_name')}</strong> — {t('tagline')} ({t('district_badge')}).
        </p>
        <p>
          {t('hero.subtitle')}. {t('how_steps.step4_desc')}
        </p>
        <p className="text-soil-800 font-semibold">
          {t('common.made_for_satara')}
        </p>
      </div>
    </div>
  );
}

export function HowItWorksPage() {
  const { t } = useTranslation();
  return (
    <div className="page-container py-12 max-w-3xl mx-auto px-4 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-black text-gray-900">{t('sections.how_it_works')}</h1>
        <p className="text-gray-600">{t('sections.how_it_works_sub')}</p>
      </div>

      <div className="space-y-4">
        {[
          { num: '१', title: t('how_steps.step1_title'), desc: t('how_steps.step1_desc') },
          { num: '२', title: t('how_steps.step2_title'), desc: t('how_steps.step2_desc') },
          { num: '३', title: t('how_steps.step3_title'), desc: t('how_steps.step3_desc') },
          { num: '४', title: t('how_steps.step4_title'), desc: t('how_steps.step4_desc') },
        ].map((step) => (
          <div key={step.num} className="card p-5 flex items-start gap-4">
            <span className="h-10 w-10 rounded-xl bg-brand-600 text-white font-black text-base flex items-center justify-center shrink-0">
              {step.num}
            </span>
            <div>
              <h3 className="font-bold text-gray-900 text-lg mb-1">{step.title}</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{step.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <div className="page-container py-24 text-center space-y-4">
      <div className="h-16 w-16 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mx-auto">
        <FileQuestion size={36} />
      </div>
      <h1 className="text-6xl font-bold text-gray-200 mb-2">404</h1>
      <p className="text-gray-500 font-medium">{t('errors.not_found')}</p>
      <Link to="/" className="btn-primary inline-flex items-center gap-2 mt-4">
        <ArrowLeft size={16} />
        {t('common.back')}
      </Link>
    </div>
  );
}
