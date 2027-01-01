'use client'
import { useEffect, useState } from 'react'

export type LanguageCode = 'en' | 'hi'

export function useLanguage() {
  const [language, setLanguage] = useState<LanguageCode>('en')
  useEffect(() => {
    const saved = localStorage.getItem('vs-language')
    if (saved === 'hi' || saved === 'en') {
      setLanguage(saved)
      document.documentElement.lang = saved === 'hi' ? 'hi-IN' : 'en-IN'
    }
  }, [])
  const choose = (next: LanguageCode) => {
    setLanguage(next)
    localStorage.setItem('vs-language', next)
    document.documentElement.lang = next === 'hi' ? 'hi-IN' : 'en-IN'
  }
  return { language, choose }
}

export default function LanguageToggle({
  language,
  choose,
}: {
  language: LanguageCode
  choose: (language: LanguageCode) => void
}) {
  return (
    <button
      type="button"
      className="font-semibold text-sm"
      aria-label={language === 'hi' ? 'Switch to English' : 'हिंदी में देखें'}
      onClick={() => choose(language === 'hi' ? 'en' : 'hi')}
    >
      {language === 'hi' ? 'EN' : 'हिंदी'}
    </button>
  )
}

export const speechLanguage = () =>
  typeof localStorage !== 'undefined' && localStorage.getItem('vs-language') === 'hi'
    ? 'hi-IN'
    : 'en-IN'
