
type ToastOptions = {
  title?: string
  description?: string
  duration?: number
  id?: string
}

export function useRToast() {
  const toast = useToast()

  const defaults = {
    duration: 3500,
    success: 'i-lucide-check-circle',
    error: 'i-lucide-circle-x',
    warning: 'i-lucide-triangle-alert',
    info: 'i-lucide-info',
  }

  function show(
    type: keyof typeof defaults,
    options: ToastOptions
  ) {
    return toast.add({
      ...options,
      color: type,
      icon: defaults[type],
      duration: options.duration ?? defaults.duration,
      ui: {
        root: 'rounded-xl shadow-lg border border-default',
        title: 'font-semibold',
        description: 'text-sm text-muted',
      },
    })
  }

  return {
    success: (options: ToastOptions) => show('success', options),
    error: (options: ToastOptions) => show('error', options),
    warning: (options: ToastOptions) => show('warning', options),
    info: (options: ToastOptions) => show('info', options),

    add: toast.add,
    update: toast.update,
    remove: toast.remove,
    clear: toast.clear,
  }
}
