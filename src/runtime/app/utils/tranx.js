export default function (arrg,fallback = "") {
    const { t, te } = useI18n()
    const tx = (arrg, fallback) => (te(arrg) ? t(arrg) : fallback)
    return tx;
}
