export default function Brand({ light = false }) {
  return (
    <a className={`brand ${light ? 'brand-light' : ''}`} href="/" aria-label="Healthcare System home">
      <span className="brand-mark"><span /></span>
      <span>health<span className="brand-accent">care</span><small className="brand-system">system</small></span>
    </a>
  )
}
