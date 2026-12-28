import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  CalendarDays,
  Check,
  FileText,
  HeartPulse,
  LockKeyhole,
  MapPin,
  PhoneCall,
  ShieldCheck,
  Siren,
  Sparkles,
  Stethoscope,
} from 'lucide-react'

const careLevels = [
  { title: 'Home Self-Care', copy: 'Simple, safe home-care tips for mild symptoms.', Icon: HeartPulse, tint: 'bg-[#e8f7f2] text-[#138d85]' },
  { title: 'Nearby Pharmacy Visit', copy: 'Map directions to pharmacies near your location.', Icon: MapPin, tint: 'bg-[#eaf2fa] text-[#6288b2]' },
  { title: 'Doctor Consultation', copy: 'Shows hospital doctors created by your administrator, or “Doctor Not Found” when none are available.', Icon: Stethoscope, tint: 'bg-[#f1edfa] text-[#8873b3]' },
  { title: 'Immediate Hospital Care', copy: 'Open emergency support and nearby hospital maps.', Icon: Siren, tint: 'bg-[#fbf1e7] text-[#cb8d55]' },
]

const featureCards = [
  { title: 'Health Record Vault', copy: 'Upload and organize PDFs and images, including lab reports, prescriptions, and X-rays, for later viewing.', note: 'Uploaded documents are stored for viewing and sharing only. They are never automatically analyzed by AI.', Icon: FileText, tint: 'bg-[#e8f7f2] text-[#138d85]' },
  { title: 'Patient-Controlled Sharing', copy: 'Choose specific records to share with doctors at your hospital, or create a secure link when you decide.', note: 'You control which records are shared and can revoke access.', Icon: LockKeyhole, tint: 'bg-[#eaf2fa] text-[#6288b2]' },
  { title: 'Appointments & Clinical Updates', copy: 'Request visits with a preferred date, time, and notes. Follow responses and review updates from your care team.', note: 'See appointment decisions and shared consultation notes in one place.', Icon: CalendarDays, tint: 'bg-[#f1edfa] text-[#8873b3]' },
  { title: 'Emergency Map & SOS', copy: 'Find nearby pharmacies and hospitals, with one-tap access to emergency numbers configured by your hospital.', note: 'Map and hospital contact tools are available in the patient portal.', Icon: PhoneCall, tint: 'bg-[#fbf1e7] text-[#cb8d55]' },
]

const portalDetails = [
  {
    name: 'Patient', path: '/patient/sign-in', Icon: HeartPulse, tint: 'bg-[#e8f7f2] text-[#138d85]',
    items: ['Health Record Vault for PDFs and images', 'AI symptom guidance across four care levels', 'Profile, allergies, and medications management', 'Appointments, record sharing, and Emergency SOS'],
  },
  {
    name: 'Doctor', path: '/doctor/sign-in', Icon: Stethoscope, tint: 'bg-[#eaf2fa] text-[#6288b2]',
    items: ['Protected access to explicitly shared records', 'Review authorized history, allergies, and medications', 'Accept or decline appointments with notes', 'Share clinical updates and consultation notes'],
  },
  {
    name: 'Admin', path: '/admin/sign-in', Icon: ShieldCheck, tint: 'bg-[#f1edfa] text-[#8873b3]',
    items: ['Add, edit, and remove doctor accounts', 'Set up patient accounts', 'Manage hospital departments', 'Configure verified emergency contacts'],
  },
]

const steps = [
  { number: '01', title: 'Share Your Context', copy: 'Enter current symptoms alongside saved profile information, allergies, and medications.' },
  { number: '02', title: 'AI Triage Evaluation', copy: 'Groq-assisted logic suggests a next step without diagnosing conditions or prescribing medication.' },
  { number: '03', title: 'Clear Next Action', copy: 'Get a recommendation, local map options, hospital doctors, or access to SOS support.' },
]

function Wordmark({ light = false }) {
  return (
    <Link className={`inline-flex items-center gap-2.5 font-semibold tracking-tight ${light ? 'text-white' : 'text-[#18343e]'}`} to="/" aria-label="SmartCare home">
      <span className={`grid size-9 place-items-center rounded-xl ${light ? 'bg-white/10 text-[#8de0d4]' : 'bg-[#e8f7f2] text-[#138d85]'}`}><HeartPulse size={21} strokeWidth={2.1} /></span>
      <span className="text-[21px]">Smart<span className={light ? 'text-[#8de0d4]' : 'text-[#138d85]'}>Care</span></span>
    </Link>
  )
}

function SectionHeading({ eyebrow, title, accent, copy, centered = false }) {
  return (
    <div className={`max-w-3xl ${centered ? 'mx-auto text-center' : ''}`}>
      <p className="mb-3 text-xs font-bold uppercase tracking-[.18em] text-[#138d85]">{eyebrow}</p>
      <h2 className="font-[Georgia] text-3xl font-semibold leading-tight tracking-[-.04em] text-[#18343e] sm:text-4xl lg:text-[48px]">{title} <span className="text-[#138d85]">{accent}</span></h2>
      {copy && <p className="mt-4 max-w-2xl text-base leading-7 text-[#63787a] sm:text-lg">{copy}</p>}
    </div>
  )
}

export default function LandingPage() {
  function openPortals(event) {
    event.preventDefault()
    document.getElementById('portals')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <main className="min-h-screen bg-[#f6f9fc] text-[#18343e]">
      <header className="sticky top-0 z-30 border-b border-[#dfe7ef]/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Wordmark />
          <nav className="hidden items-center gap-8 text-sm font-medium text-[#345258] lg:flex" aria-label="Main navigation">
            <Link className="transition hover:text-[#138d85]" to="/#how-it-works">How It Works</Link>
            <Link className="transition hover:text-[#138d85]" to="/#triage-levels">Triage Levels</Link>
            <Link className="transition hover:text-[#138d85]" to="/#features">Features</Link>
            <Link className="transition hover:text-[#138d85]" to="/#portals">Portals</Link>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link className="inline-flex size-10 items-center justify-center gap-2 rounded-xl border border-[#dfe7ef] text-sm font-semibold text-[#345258] transition hover:border-[#138d85] hover:text-[#138d85] sm:h-auto sm:w-auto sm:px-3 sm:py-2" to="/emergency" aria-label="Emergency"><PhoneCall size={16} /><span className="hidden sm:inline">Emergency</span></Link>
            <Link className="inline-flex items-center gap-2 rounded-xl bg-[#138d85] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_7px_18px_rgba(19,141,133,.15)] transition hover:bg-[#087c75]" to="/#portals" onClick={openPortals}>Sign In <ArrowRight size={16} /></Link>
          </div>
        </div>
      </header>

      <section className="relative isolate overflow-hidden border-b border-[#dfe7ef] bg-white">
        <div className="pointer-events-none absolute -right-36 top-12 -z-10 size-[520px] rounded-full border border-[#138d85]/10 bg-[#dff4ee]/40 blur-3xl" />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 pt-8 pb-12 sm:px-8 sm:pt-10 sm:pb-16 lg:grid-cols-2 lg:gap-12 lg:pt-14 lg:pb-20">
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#bfe5dc] bg-[#e8f7f2] px-3.5 py-2 text-xs font-bold tracking-wide text-[#126e68]"><span className="size-2 rounded-full bg-[#138d85]" />Admin-Verified Healthcare Platform</div>
            <h1 className="font-[Georgia] text-[42px] font-semibold leading-[1.08] tracking-[-.045em] text-[#18343e] sm:text-6xl lg:text-[68px]">Your health journey,<br className="hidden sm:block" /> safely <span className="text-[#138d85]">connected.</span></h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-[#63787a] sm:text-lg sm:leading-8">Organize medical records, get non-diagnostic AI symptom guidance, manage appointments, and access emergency care in one private workspace.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#138d85] px-5 py-3 font-semibold text-white shadow-[0_7px_18px_rgba(19,141,133,.15)] transition hover:bg-[#087c75]" to="/#portals" onClick={openPortals}>Access Your Portal <ArrowRight size={18} /></Link>
              <Link className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#dfe7ef] bg-white px-5 py-3 font-semibold text-[#18343e] transition hover:border-[#138d85] hover:text-[#138d85]" to="/emergency"><MapPin size={17} />Emergency Map &amp; SOS</Link>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-sm text-[#345258]">
              <span className="inline-flex items-center gap-2"><ShieldCheck size={17} className="text-[#138d85]" />No diagnosis or prescriptions</span>
              <span className="inline-flex items-center gap-2"><LockKeyhole size={16} className="text-[#138d85]" />Patient-controlled sharing</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[570px] py-5 sm:py-8">
            <div className="absolute inset-2 rounded-[36px] bg-[#dff4ee]/70 blur-2xl" />
            <div className="absolute -right-1 top-3 size-20 rounded-full border border-[#138d85]/15 sm:right-1 sm:size-28" />
            <div className="relative rounded-[28px] border border-[#dfe7ef] bg-white p-5 shadow-[0_24px_64px_rgba(26,80,83,.12)] sm:p-7">
              <div className="flex items-start justify-between gap-3">
                <div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#63787a]">Patient workspace</p><h2 className="mt-1 font-[Georgia] text-2xl font-semibold text-[#18343e]">Care at a glance</h2></div>
                <div className="grid size-11 place-items-center rounded-2xl bg-[#e8f7f2] text-[#138d85]"><Activity size={22} /></div>
              </div>
              <div className="mt-6 rounded-2xl border border-[#dfe7ef] bg-[#f6f9fc] p-4 sm:p-5">
                <div className="flex items-center justify-between gap-4"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-white text-[#138d85] shadow-sm"><Sparkles size={19} /></span><div><p className="text-xs font-semibold text-[#63787a]">SYMPTOM TRIAGE RESULT</p><p className="mt-1 font-semibold text-[#18343e]">Clear next steps</p></div></div><span className="rounded-full bg-[#e8f7f2] px-3 py-1 text-xs font-semibold text-[#126e68]">Guidance</span></div>
                <div className="mt-5 flex items-center gap-2" aria-label="Four care guidance levels"><span className="h-2 flex-1 rounded-full bg-[#138d85]" /><span className="h-2 flex-1 rounded-full bg-[#80c4bd]" /><span className="h-2 flex-1 rounded-full bg-[#b6ded5]" /><span className="h-2 flex-1 rounded-full bg-[#dfe7ef]" /></div>
                <p className="mt-2 text-xs text-[#63787a]">Four possible care recommendations</p>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#dfe7ef] p-4"><span className="grid size-9 place-items-center rounded-xl bg-[#e8f7f2] text-[#138d85]"><FileText size={18} /></span><p className="mt-3 text-sm font-semibold">Health Record Vault</p><p className="mt-1 text-xs leading-5 text-[#63787a]">PDFs &amp; images · Viewing only</p></div>
                <div className="rounded-2xl border border-[#dfe7ef] p-4"><span className="grid size-9 place-items-center rounded-xl bg-[#eaf2fa] text-[#54799f]"><CalendarDays size={18} /></span><p className="mt-3 text-sm font-semibold">Next Appointment</p><p className="mt-1 text-xs leading-5 text-[#63787a]">Accepted / Pending</p></div>
              </div>
              <div className="mt-4 flex items-center gap-2 border-t border-[#dfe7ef] pt-4 text-xs text-[#63787a]"><LockKeyhole size={14} className="text-[#138d85]" />Your information stays private and secure</div>
            </div>
          </div>
        </div>
      </section>

      <section className="scroll-mt-24 bg-[#f6f9fc] py-20 sm:py-24" id="how-it-works">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <SectionHeading eyebrow="HOW SYMPTOM GUIDANCE WORKS" title="A clear path to your" accent="next step." copy="Share what you are experiencing and get practical direction for where to go next. SmartCare does not diagnose or prescribe." />
          <div className="relative mt-12 grid gap-5 md:grid-cols-3">
            <div className="absolute left-[16%] right-[16%] top-7 hidden border-t border-dashed border-[#b7dcd4] md:block" />
            {steps.map((step) => <article className="relative rounded-2xl border border-[#dfe7ef] bg-white p-6 shadow-[0_8px_28px_rgba(27,69,64,.04)]" key={step.number}><span className="relative z-10 grid size-14 place-items-center rounded-2xl border border-[#bfe5dc] bg-[#e8f7f2] font-[Georgia] text-lg font-semibold text-[#138d85]">{step.number}</span><h3 className="mt-5 font-[Georgia] text-xl font-semibold">{step.title}</h3><p className="mt-2 text-sm leading-6 text-[#63787a]">{step.copy}</p></article>)}
          </div>
        </div>
      </section>

      <section className="scroll-mt-24 bg-white py-20 sm:py-24" id="triage-levels">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <SectionHeading eyebrow="FOUR TRIAGE OUTCOMES" title="Guidance that meets" accent="the moment." copy="Each result points toward an appropriate next action. It is informational and does not replace professional medical care." />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {careLevels.map(({ title, copy, Icon, tint }) => <article className="flex min-h-[218px] flex-col rounded-2xl border border-[#dfe7ef] bg-white p-6 shadow-[0_8px_28px_rgba(27,69,64,.04)]" key={title}><span className={`grid size-12 place-items-center rounded-2xl ${tint}`}><Icon size={22} /></span><h3 className="mt-5 font-[Georgia] text-lg font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-[#63787a]">{copy}</p></article>)}
          </div>
        </div>
      </section>

      <section className="scroll-mt-24 bg-[#f6f9fc] py-20 sm:py-24" id="features">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <SectionHeading eyebrow="ONE PRIVATE WORKSPACE" title="Support for your" accent="whole health." copy="Keep the practical parts of your care organized and within reach." />
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {featureCards.map(({ title, copy, note, Icon, tint }) => <article className="flex min-h-[268px] flex-col rounded-[24px] border border-[#dfe7ef] bg-white p-6 shadow-[0_8px_28px_rgba(27,69,64,.04)] transition hover:-translate-y-1 hover:shadow-[0_18px_44px_rgba(26,80,83,.1)] sm:p-8" key={title}><span className={`grid size-12 place-items-center rounded-2xl ${tint}`}><Icon size={22} /></span><h3 className="mt-5 font-[Georgia] text-xl font-semibold">{title}</h3><p className="mt-2 max-w-xl text-sm leading-6 text-[#63787a]">{copy}</p><p className="mt-auto pt-5 text-xs leading-5 text-[#63787a]">{note}</p></article>)}
          </div>
        </div>
      </section>

      <section className="scroll-mt-24 bg-white py-20 sm:py-24" id="portals">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <SectionHeading centered eyebrow="PORTAL ACCESS" title="How will you use" accent="SmartCare?" copy="All patient and doctor accounts are created and verified by hospital administrators." />
          <div className="mt-11 grid items-stretch gap-5 lg:grid-cols-3">
            {portalDetails.map(({ name, path, Icon, tint, items }, index) => <article className="flex h-full flex-col rounded-[24px] border border-[#dfe7ef] bg-white p-6 shadow-[0_8px_28px_rgba(27,69,64,.04)] sm:p-7" key={name}><div className="flex items-start justify-between"><span className={`grid size-12 place-items-center rounded-2xl ${tint}`}><Icon size={23} /></span><span className="font-[Georgia] text-2xl font-semibold text-[#a9cfc7]">0{index + 1}</span></div><h3 className="mt-5 font-[Georgia] text-2xl font-semibold">{name}</h3><ul className="mt-5 flex-1 space-y-3 text-sm leading-5 text-[#345258]">{items.map((item) => <li className="flex gap-2.5" key={item}><Check className="mt-0.5 shrink-0 text-[#138d85]" size={16} />{item}</li>)}</ul><Link className="mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#138d85] px-4 py-2.5 font-semibold text-white transition hover:bg-[#087c75]" to={path}>Sign in <ArrowRight size={17} /></Link></article>)}
          </div>
        </div>
      </section>

      <footer className="bg-[#163a40] text-white">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <div className="rounded-2xl border border-white/10 bg-white/5 px-6 py-5"><div className="flex items-start gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10 text-[#8de0d4]"><ShieldCheck size={22} /></span><div><h2 className="font-sans text-xl font-semibold">Medical &amp; Privacy Disclaimer</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-[#d0e0df]">SmartCare provides action-oriented healthcare navigation only. It does not diagnose medical conditions, prescribe medication, or automatically analyze uploaded documents. In a life-threatening emergency, call your local emergency number immediately.</p></div></div></div>
          <div className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row"><Wordmark light /><nav className="flex flex-wrap justify-center gap-6 text-sm text-white/70" aria-label="Footer navigation"><Link className="transition-colors hover:text-teal-300" to="/">Home</Link><Link className="transition-colors hover:text-teal-300" to="/#how-it-works">How It Works</Link><Link className="transition-colors hover:text-teal-300" to="/#features">Features</Link><Link className="transition-colors hover:text-teal-300" to="/emergency">Emergency</Link><Link className="transition-colors hover:text-teal-300" to="/#portals">Sign In</Link></nav></div>
          <div className="mt-5 flex flex-col items-center gap-2 border-t border-white/10 pt-5 text-center text-xs text-white/70 sm:flex-row sm:justify-between sm:text-left sm:text-sm"><span>© {new Date().getFullYear()} SmartCare</span><span>Informational guidance does not replace professional medical advice.</span></div>
        </div>
      </footer>
    </main>
  )
}
