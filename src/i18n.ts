import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

const resources = {
  'pt-BR': {
    translation: {
      brand: 'Checklist Inteligente',
      access: 'Acesso',
      login: {
        title: 'Entrar',
        user: 'Usuário',
        password: 'Senha',
        submit: 'Entrar',
        submitting: 'Entrando...',
      },
      company: {
        title: 'Descrição do Estabelecimento',
        descriptionLabel: 'Descrição Geral',
        descriptionPlaceholder:
          'Ex: Empresa de construção civil focada em obras residenciais...',
        next: 'Próximo',
      },
    },
  },
  en: {
    translation: {
      brand: 'Smart Checklist',
      access: 'Access',
      login: {
        title: 'Sign in',
        user: 'Username',
        password: 'Password',
        submit: 'Sign in',
        submitting: 'Signing in...',
      },
      company: {
        title: 'Establishment Description',
        descriptionLabel: 'General Description',
        descriptionPlaceholder:
          'e.g., Construction company focused on residential projects...',
        next: 'Next',
      },
    },
  },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    lng: 'pt-BR',
    fallbackLng: 'pt-BR',
    initImmediate: false,
    supportedLngs: ['pt-BR', 'en'],
    nonExplicitSupportedLngs: true,
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
    detection: {
      order: ['querystring', 'localStorage', 'navigator'],
      caches: ['localStorage'],
    },
  });

export default i18n;
