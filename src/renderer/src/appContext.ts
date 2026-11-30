import { createContext, useContext } from 'react'
import type { AppState } from '@core/index'

export type View =
  | { name: 'library' }
  | { name: 'pack'; packId: string }
  | { name: 'module'; key: string }
  | { name: 'settings' }
  | { name: 'guide' }

interface AppContextValue {
  state: AppState
  go: (view: View) => void
  report: (error: unknown) => void
  tr: (fr: string, en: string) => string
}

export const AppContext = createContext<AppContextValue | null>(null)

export function useApp(): AppContextValue {
  const value = useContext(AppContext)
  if (!value) throw new Error('useApp doit être utilisé sous <AppContext.Provider>')
  return value
}

export function useAction(): (action: Promise<unknown>) => void {
  const { report } = useApp()
  return (action) => {
    action.catch(report)
  }
}
