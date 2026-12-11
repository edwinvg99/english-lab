import type { ComponentType } from 'react'
import { IconBook, IconChart, IconChat, IconPen, IconGrammar, IconHeadphones, IconKeyboard, IconMic, IconRead, IconReview, IconTarget, IconToday } from './icons'

export interface NavItem {
  to: string
  label: string
  icon: ComponentType<{ size?: number }>
  description?: string
  end?: boolean
}

export const STUDY: NavItem[] = [
  { to: '/', label: 'Hoy', icon: IconToday, end: true },
  { to: '/repaso', label: 'Repaso', icon: IconReview },
  { to: '/gramatica', label: 'Gramática', icon: IconGrammar },
]

export const PRACTICE: NavItem[] = [
  { to: '/escritura', label: 'Escritura', icon: IconKeyboard, description: 'Palabras letra por letra en 5 modos.' },
  { to: '/dictado', label: 'Dictado', icon: IconHeadphones, description: 'Escucha frases y escríbelas.' },
  { to: '/lectura', label: 'Lectura', icon: IconRead, description: 'Textos de trabajo con traducción al tocar.' },
  { to: '/hablar', label: 'Shadowing', icon: IconMic, description: 'Repite en voz alta y la app te escucha.' },
  { to: '/conversar', label: 'Conversación', icon: IconChat, description: 'Habla de trabajo con la IA y recibe correcciones.' },
  { to: '/diario', label: 'Diario', icon: IconPen, description: 'Escribe unas frases y la IA las corrige.' },
]

export const YOU: NavItem[] = [
  { to: '/biblioteca', label: 'Biblioteca', icon: IconBook, description: 'Todas tus palabras y su dominio.' },
  { to: '/progreso', label: 'Progreso', icon: IconChart, description: 'Racha, tiempo y precisión.' },
  { to: '/nivel', label: 'Nivel', icon: IconTarget, description: 'Prueba mensual de nivel y vocabulario.' },
]

/** Rutas de sesión a pantalla completa, sin navegación que distraiga. */
export function isFocusRoute(pathname: string): boolean {
  return (
    pathname.endsWith('/sesion') ||
    pathname.endsWith('/practica') ||
    pathname === '/gramatica/repaso'
  )
}
