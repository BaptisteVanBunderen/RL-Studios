import type { RlStudioApi } from '@core/index'

declare global {
  interface Window {
    rlstudio: RlStudioApi
  }
}
