export default function Brand({ light = false }) {
  return (
    <a className={`brand ${light ? 'brand-light' : ''}`} href="/" aria-label="SmartCare home">
      <span className="brand-mark"><span /></span>
      <span>Smart<span className="brand-accent">Care</span></span>
    </a>
  )
}
