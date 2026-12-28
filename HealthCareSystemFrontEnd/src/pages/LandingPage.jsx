import Brand from '../components/Brand'
import Icon from '../components/Icon'
import { roles } from '../data/roles'

export default function LandingPage() {
  return (
    <main className="min-h-screen care-site">
      <header className="site-header care-site__header">
        <div className="page-wrap header-inner">
          <Brand />
          <nav className="desktop-nav" aria-label="Main navigation">
            <a href="#how-it-works">How it works</a>
            <a href="#features">Features</a>
            <a href="#roles">For your role</a>
          </nav>
          <a className="button button-outline header-cta" href="#roles">Get started <Icon name="arrow" size={16} /></a>
          <a className="mobile-menu" href="#roles" aria-label="Go to role selection"><Icon name="menu" /></a>
        </div>
      </header>

      <section className="hero-section care-site__hero">
        <div className="hero-blob hero-blob-one" />
        <div className="hero-blob hero-blob-two" />
        <div className="page-wrap hero-layout">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> BETTER CARE, TOGETHER</div>
            <h1>Your health journey,<br />all in <span>one place.</span></h1>
            <p className="hero-description">
              A more connected way to manage your health. Keep your records close,
              find guidance, and stay in touch with the people who care for you.
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#roles">Explore the platform <Icon name="arrow" size={18} /></a>
              <a className="text-link" href="#how-it-works">See how it works <span>↓</span></a>
            </div>
            <div className="hero-note">
              <span className="note-icon"><Icon name="lock" size={16} /></span>
              <span>Your health information stays yours.</span>
            </div>
          </div>

          <div className="hero-art" aria-label="Illustration of a connected care dashboard">
            <div className="art-orbit orbit-outer" />
            <div className="art-orbit orbit-inner" />
            <div className="float-icon float-heart"><Icon name="heart" size={21} /></div>
            <div className="float-icon float-plus"><Icon name="plus" size={18} /></div>
            <div className="dashboard-card">
              <div className="dashboard-top">
                <div>
                  <span className="card-overline">YOUR HEALTH SNAPSHOT</span>
                  <h3>Care workspace <span>✦</span></h3>
                </div>
                <div className="avatar">A</div>
              </div>
              <div className="wellness-panel">
                <div className="wellness-icon"><Icon name="heart" size={19} /></div>
                <div className="wellness-copy"><span>Symptom guidance</span><strong>Review your next steps</strong></div>
                <span className="panel-arrow"><Icon name="arrow" size={16} /></span>
              </div>
              <div className="dashboard-label">YOUR CARE, AT A GLANCE</div>
              <div className="mini-grid">
                <div className="mini-card"><span className="mini-icon records-mini"><Icon name="records" size={17} /></span><strong>Health records</strong><small>All in one place</small></div>
                <div className="mini-card"><span className="mini-icon calendar-mini"><Icon name="calendar" size={17} /></span><strong>Appointments</strong><small>Request a visit</small></div>
              </div>
              <div className="privacy-line"><span /> Your information is private &amp; secure</div>
            </div>
            <div className="art-caption"><span className="caption-pulse" /> Care that feels connected</div>
          </div>
        </div>
        <div className="hero-bottom page-wrap">
          <span>MADE FOR EVERY STEP OF YOUR CARE</span>
          <div className="hero-bottom-line" />
          <span>Thoughtful tools. Human care.</span>
        </div>
      </section>

      <section className="intro-section care-site__intro" id="how-it-works">
        <div className="page-wrap intro-layout">
          <div className="section-kicker">A HEALTHIER WAY FORWARD</div>
          <div className="intro-content">
            <h2>Care is better when<br />everything <span>connects.</span></h2>
            <div className="intro-text">
              <p>SmartCare brings your care essentials together, so you can spend less time tracking things down and more time focused on feeling your best.</p>
              <a className="inline-link" href="#features">Get to know the platform <Icon name="arrow" size={16} /></a>
            </div>
          </div>
          <div className="trust-strip">
            <div><span className="trust-icon"><Icon name="lock" size={18} /></span><strong>Private by design</strong><small>You choose what to share.</small></div>
            <div><span className="trust-icon"><Icon name="heart" size={18} /></span><strong>Care that connects</strong><small>Keep patients and providers in sync.</small></div>
            <div><span className="trust-icon"><Icon name="sparkles" size={18} /></span><strong>Guidance, not diagnosis</strong><small>Helpful information for next steps.</small></div>
          </div>
        </div>
      </section>

      <section className="features-section care-site__features" id="features">
        <div className="page-wrap">
          <div className="section-heading">
            <div>
              <div className="section-kicker">ONE PLATFORM, MORE POSSIBILITIES</div>
              <h2>Support for your <span>whole health.</span></h2>
            </div>
            <p>Simple, thoughtful tools to help make your healthcare experience a little easier.</p>
          </div>
          <div className="feature-grid">
            <article className="feature-card"><span className="feature-icon feature-teal"><Icon name="records" size={22} /></span><h3>Your records, organized</h3><p>Keep important health information together and share it with a doctor when you choose.</p><span className="feature-index">01</span></article>
            <article className="feature-card"><span className="feature-icon feature-lilac"><Icon name="sparkles" size={22} /></span><h3>Guidance that informs</h3><p>Get AI-powered health information to help you prepare questions and explore next steps—not a diagnosis.</p><span className="feature-index">02</span></article>
            <article className="feature-card"><span className="feature-icon feature-peach"><Icon name="calendar" size={22} /></span><h3>Care on your calendar</h3><p>Request appointments and keep track of the care conversations that matter.</p><span className="feature-index">03</span></article>
            <article className="feature-card"><span className="feature-icon feature-blue"><Icon name="shield" size={22} /></span><h3>There when it matters</h3><p>Find emergency support information quickly and keep your care team in reach.</p><span className="feature-index">04</span></article>
          </div>
        </div>
      </section>

      <section className="roles-section care-site__roles" id="roles">
        <div className="page-wrap">
          <div className="roles-heading">
            <div className="section-kicker">A PLACE FOR EVERYONE</div>
            <h2>How will you use <span>SmartCare?</span></h2>
            <p>Choose your role to get started with the experience made for you.</p>
          </div>
          <div className="role-grid">
            {roles.map((role) => (
              <article className={`role-card role-${role.tone}`} key={role.key}>
                <div className="role-card-top">
                  <span className="role-icon"><Icon name={role.icon} size={23} /></span>
                  <span className="role-number">0{roles.indexOf(role) + 1}</span>
                </div>
                <h3>{role.name}</h3>
                <p className="role-description">{role.description}</p>
                <ul>
                  {role.features.map((feature) => <li key={feature}><span><Icon name="check" size={13} /></span>{feature}</li>)}
                </ul>
                <div className="role-actions">
                  <a className="button button-primary" href={`/${role.key}/sign-in`}>Sign in <Icon name="arrow" size={16} /></a>
                </div>
              </article>
            ))}
          </div>
          <div className="role-help"><span>Not sure where to start?</span> <a href="#how-it-works">Learn how SmartCare works <Icon name="arrow" size={14} /></a></div>
        </div>
      </section>

      <footer className="site-footer care-site__footer">
        <div className="page-wrap footer-content">
          <div><Brand light /><p>Connected care, made a little simpler.</p></div>
          <div className="footer-links"><a href="#features">Features</a><a href="#roles">Get started</a><a href="#how-it-works">About the platform</a></div>
          <div className="footer-bottom"><span>© {new Date().getFullYear()} SmartCare</span><span>AI guidance is informational and is not a substitute for professional medical advice.</span></div>
        </div>
      </footer>
    </main>
  )
}
