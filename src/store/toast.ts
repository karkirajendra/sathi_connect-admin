import { defineStore } from 'pinia'

export const useToastStore = defineStore('toast', {
  state: () => ({ show: false, text: '', color: 'success' as 'success' | 'error' | 'info' }),
  actions: {
    success(text: string) { Object.assign(this, { show: true, text, color: 'success' }) },
    error(text: string) { Object.assign(this, { show: true, text, color: 'error' }) },
  },
})
