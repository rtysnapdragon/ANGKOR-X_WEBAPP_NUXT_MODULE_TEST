
export const useSidebar = () => {
  const isCollapsed = useState('sidebar-collapsed', () => false)
  const isMobileOpen = useState('sidebar-mobile-open', () => false)
  const isSidebarOpen = useState('sidebar-open', () => false)

  const sidebarExpanded = useCookie('is_sidebar', {
    default: () => true
  })

  return {
    isCollapsed,
    isMobileOpen: readonly(isMobileOpen),
    isSidebarOpen,
    sidebarExpanded,

    toggle: () => isCollapsed.value = !isCollapsed.value,
    collapse: () => isCollapsed.value = true,
    expand: () => isCollapsed.value = false,

    openMobile: () => isMobileOpen.value = true,
    closeMobile: () => isMobileOpen.value = false,
    toggleMobile: () => isMobileOpen.value = !isMobileOpen.value,

    toggleSidebar: () => isSidebarOpen.value = !isSidebarOpen.value,
    closeSidebar: () => isSidebarOpen.value = false
  }
}
