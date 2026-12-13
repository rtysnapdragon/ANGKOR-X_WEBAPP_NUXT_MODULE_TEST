let seq = 0;

/**
 * Registers the page header (RBtnBack) for the calling page and releases it
 * automatically.
 *
 * @param source header data: plain object, ref, or getter (reactive, re-registers on change)
 *
 * usePageHeader({ label: "Dashboard" });
 * usePageHeader(() => ({ hasBack: true, label: product.value?.name }));
 */
export function usePageHeader(source) {
  const store = useBreadCrumb();
  const owner = ++seq;

  const register = () => store.add(toValue(source), owner);
  const release = () => store.release(owner);

  register();
  watch(() => toValue(source), register, { deep: true });

  // <KeepAlive>: setup() doesn't re-run, so follow activation.
  onActivated(register);
  onDeactivated(release);
  onBeforeUnmount(release);
}