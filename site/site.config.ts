import type { SiteConfigInput } from '@/lib/siteConfig';

const year = new Date().getFullYear();

/**
 * This site's name, logo, links and copy. The values below are the Optimizely sample: replace them
 * for a new demo. Anything you leave out falls back to a neutral default (see lib/siteConfig.ts for
 * every setting and what it does), so you only list what differs.
 *
 * Text and link labels can be written per language: use a map from CMS language code to text
 * instead of a string, as the sample does below. A plain string is the same in every language, and
 * a language the map does not list shows the default language's text. `yarn messages:check` lists
 * what is missing. The name is always a plain string.
 *
 * Plain data only (no components, no imports except types): client components read this too.
 * Next to this file: theme.css (colours), fonts.ts (typefaces), messages/ (UI text per language),
 * overrides.ts (replace the header, footer or 404 page), blocks/ (this demo's own content types).
 * Images go in /public.
 */
const config = {
  name: 'Optimizely',
  title: {
    en: 'Optimizely | Digital Experience Platform',
    es: 'Optimizely | Plataforma de experiencia digital',
    sv: 'Optimizely | Plattform för digitala upplevelser',
  },
  description: {
    en: 'Optimizely \u2014 the digital experience platform that helps teams create, test, and optimize digital experiences at scale.',
    es: 'Optimizely: la plataforma de experiencia digital que ayuda a los equipos a crear, probar y optimizar experiencias digitales a gran escala.',
    sv: 'Optimizely \u2013 plattformen för digitala upplevelser som hjälper team att skapa, testa och optimera digitala upplevelser i stor skala.',
  },

  ogImage: { url: '/og-default.jpg', width: 1200, height: 630, alt: 'Optimizely' },
  twitterSite: '@optimizely',
  brandColor: '#197050',

  logoSrc: '/Optimizely_Primary-Logo_Medium_Green_RGB.png',
  logoAlt: 'Optimizely',

  topNavLinks: [
    { label: { en: 'Partners', es: 'Socios', sv: 'Partners' }, href: '#' },
    { label: { en: 'Support', es: 'Soporte', sv: 'Support' }, href: '#' },
  ],
  mainNavExtraLinks: [],
  primaryCta: { label: { en: 'Get started free', es: 'Empieza gratis', sv: 'Kom igång gratis' }, href: '#' },
  accountLabel: { en: 'Log in', es: 'Iniciar sesión', sv: 'Logga in' },

  footerTagline: {
    en: 'Create, test, and optimize digital experiences that turn visitors into loyal customers.',
    es: 'Crea, prueba y optimiza experiencias digitales que convierten a los visitantes en clientes fieles.',
    sv: 'Skapa, testa och optimera digitala upplevelser som förvandlar besökare till lojala kunder.',
  },
  footerColumns: [
    {
      heading: { en: 'Products', es: 'Productos', sv: 'Produkter' },
      links: [
        { label: { en: 'Content Management', es: 'Gestión de contenido', sv: 'Innehållshantering' }, href: '#' },
        { label: { en: 'Experimentation', es: 'Experimentación', sv: 'Experimentering' }, href: '#' },
        { label: { en: 'Commerce', es: 'Comercio', sv: 'E-handel' }, href: '#' },
        { label: { en: 'Personalization', es: 'Personalización', sv: 'Personalisering' }, href: '#' },
      ],
    },
    {
      heading: { en: 'Solutions', es: 'Soluciones', sv: 'Lösningar' },
      links: [
        { label: { en: 'B2B Commerce', es: 'Comercio B2B', sv: 'B2B-handel' }, href: '#' },
        { label: { en: 'B2C Commerce', es: 'Comercio B2C', sv: 'B2C-handel' }, href: '#' },
        { label: { en: 'Digital Marketing', es: 'Marketing digital', sv: 'Digital marknadsföring' }, href: '#' },
        { label: { en: 'Customer Journeys', es: 'Recorridos del cliente', sv: 'Kundresor' }, href: '#' },
      ],
    },
    {
      heading: { en: 'Resources', es: 'Recursos', sv: 'Resurser' },
      links: [
        { label: { en: 'Blog', es: 'Blog', sv: 'Blogg' }, href: '#' },
        { label: { en: 'Documentation', es: 'Documentación', sv: 'Dokumentation' }, href: '#' },
        { label: { en: 'Community', es: 'Comunidad', sv: 'Community' }, href: '#' },
        { label: { en: 'Webinars', es: 'Seminarios web', sv: 'Webbinarier' }, href: '#' },
      ],
    },
  ],
  footerLegal: {
    en: `\u00A9 ${year} Optimizely. All rights reserved.`,
    es: `\u00A9 ${year} Optimizely. Todos los derechos reservados.`,
    sv: `\u00A9 ${year} Optimizely. Alla rättigheter förbehållna.`,
  },
  footerLegalLinks: [
    { label: { en: 'Privacy Policy', es: 'Política de privacidad', sv: 'Integritetspolicy' }, href: '#' },
    { label: { en: 'Terms of Service', es: 'Términos del servicio', sv: 'Användarvillkor' }, href: '#' },
    { label: { en: 'Cookie Settings', es: 'Configuración de cookies', sv: 'Cookie-inställningar' }, href: '#' },
  ],

  // The words on the 404, error and "coming soon" pages, and the menu labels, are UI text, not brand
  // text: change them in messages/ (see messages/index.ts).
} satisfies SiteConfigInput;

export default config;
