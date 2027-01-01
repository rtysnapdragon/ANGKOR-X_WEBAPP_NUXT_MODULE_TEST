// composables/useToast.ts
export const useAppToast = () => {
  const toast = useToast()

  /**
   * Show a custom toast with full control
   */
  const show = (title: string, options: {
    description?: string
    icon?: string
    color?: 'blue' | 'green' | 'red' | 'amber' | 'gray' | 'purple'
    timeout?: number
  } = {}) => {
    toast.add({
      component: 'AppToast',
      props: {
        title,
        description: options.description || '',
        icon: options.icon || 'ri-information-line',
        color: options.color || 'blue',
        timeout: options.timeout || 4500
      }
    })
  }

  /**
   * Quick helper methods
   */
  const success = (title = 'Success', options: any = {}) => {
    show(title, { ...options, color: 'green', icon: 'ri-check-line' })
  }

  const error = (title = 'Error', options: any = {}) => {
    show(title, { ...options, color: 'red', icon: 'ri-error-warning-line' })
  }

  const info = (title = 'Information', options: any = {}) => {
    show(title, { ...options, color: 'blue', icon: 'ri-information-line' })
  }

  const warning = (title = 'Warning', options: any = {}) => {
    show(title, { ...options, color: 'amber', icon: 'ri-alert-line' })
  }

  return {
    show,
    success,
    error,
    info,
    warning
  }
}
