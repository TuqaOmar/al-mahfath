import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

// Catch-all route: any unknown URL used to render a blank page. (QA 2026-11-29 F1)
export default function NotFound() {
  const { isRTL } = useLanguage();
  const { user } = useAuth();
  const home = user ? '/dashboard' : '/';

  useEffect(() => {
    const previous = document.title;
    document.title = isRTL ? 'الصفحة غير موجودة | المحفظ الإلكتروني' : 'Page not found | Ma7fath';
    return () => { document.title = previous; };
  }, [isRTL]);

  return (
    <main
      dir={isRTL ? 'rtl' : 'ltr'}
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        background: 'var(--bg-color)',
        color: 'var(--text-primary)',
        textAlign: 'center'
      }}
    >
      <div style={{ maxWidth: '440px' }}>
        <div aria-hidden="true" style={{ fontSize: '56px', marginBottom: '12px' }}>📖</div>
        <h1 style={{ fontSize: '24px', margin: '0 0 10px' }}>
          {isRTL ? 'الصفحة غير موجودة' : 'Page not found'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', margin: '0 0 24px', lineHeight: 1.7 }}>
          {isRTL
            ? 'الرابط الذي فتحته غير صحيح أو لم يعد موجودًا.'
            : 'The link you opened is wrong or no longer exists.'}
        </p>
        <Link
          to={home}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            minHeight: '44px',
            padding: '10px 24px',
            borderRadius: '12px',
            background: 'var(--primary-strong)',
            color: '#fff',
            fontWeight: 700,
            textDecoration: 'none'
          }}
        >
          {isRTL ? 'العودة إلى الرئيسية' : 'Back to Home'}
        </Link>
      </div>
    </main>
  );
}
