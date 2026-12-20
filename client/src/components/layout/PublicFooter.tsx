import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Tractor } from 'lucide-react';

export function PublicFooter() {
  const { t } = useTranslation();
  const year = new Date().getFullYear();

  return (
    <footer className="bg-gray-900 text-gray-300 mt-16">
      <div className="page-container py-12">
        <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-3">
              <div className="h-8 w-8 bg-brand-500 rounded-lg flex items-center justify-center">
                <Tractor size={18} className="text-white" />
              </div>
              <span className="font-bold text-white text-lg">{t('app_name')}</span>
            </div>
            <p className="text-sm text-gray-400 max-w-xs leading-relaxed">
              {t('tagline')}. {t('district_badge')}.
            </p>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="text-white font-semibold mb-3 text-sm uppercase tracking-wider">
              {t('nav.home')} & {t('nav.search')}
            </h4>
            <ul className="space-y-2 text-sm">
              {[
                { to: '/', label: t('nav.home') },
                { to: '/search', label: t('nav.search') },
                { to: '/my-rentals', label: t('nav.my_rentals', 'माझे भाडे करार') },
                { to: '/supplier/login', label: t('nav.supplier_portal', 'उपकरण मालक पोर्टल') },
                { to: '/how-it-works', label: t('nav.how_it_works') },
                { to: '/about', label: t('nav.about') },
                { to: '/request-equipment', label: t('nav.request_equipment') },
              ].map(({ to, label }) => (
                <li key={to}>
                  <Link to={to} className="hover:text-white transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* District Coverage */}
          <div>
            <h4 className="text-white font-semibold mb-3 text-sm uppercase tracking-wider">
              {t('location.satara_district')}
            </h4>
            <p className="text-sm text-gray-400">
              सातारा, कराड, पाटण, कोरेगाव, वाई, फलटण, खंडाळा, माण, खटाव, जावळी, महाबळेश्वर
            </p>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500">
          <p>© {year} KrushiRent. {t('common.all_rights_reserved')}</p>
          <p>{t('common.made_for_satara')}</p>
        </div>
      </div>
    </footer>
  );
}
