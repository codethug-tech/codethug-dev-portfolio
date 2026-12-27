import { useLang } from '../i18n'

// Razor-minimal monochrome EN / ES switch for the top-right header corner.
export default function LanguageToggle() {
  const { lang, setLang } = useLang()

  return (
    <div className="lang-switch" role="group" aria-label="Language / Idioma">
      <button
        type="button"
        lang="en"
        className={`lang-btn${lang === 'en' ? ' is-active' : ''}`}
        aria-pressed={lang === 'en'}
        onClick={() => setLang('en')}
      >
        EN
      </button>
      <span className="lang-sep" aria-hidden="true">
        /
      </span>
      <button
        type="button"
        lang="es"
        className={`lang-btn${lang === 'es' ? ' is-active' : ''}`}
        aria-pressed={lang === 'es'}
        onClick={() => setLang('es')}
      >
        ES
      </button>
    </div>
  )
}
