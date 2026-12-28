import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, MapPin, PhoneCall, ShieldAlert } from 'lucide-react'
import { useState } from 'react'

function Wordmark() {
  return <Link className="inline-flex items-center gap-2.5 font-semibold tracking-tight text-[#18343e]" to="/" aria-label="SmartCare home"><span className="grid size-9 place-items-center rounded-xl bg-[#e8f7f2] text-[#138d85]"><PhoneCall size={19} /></span><span className="text-[21px]">Smart<span className="text-[#138d85]">Care</span></span></Link>
}

export default function EmergencyPage() {
  const [locationHelp, setLocationHelp] = useState(false)
  return (
    <main className="min-h-screen bg-[#f6f9fc] text-[#18343e]">
      <header className="border-b border-[#dfe7ef] bg-white"><div className="mx-auto flex h-[72px] max-w-5xl items-center justify-between px-5 sm:px-8"><Wordmark /><Link className="inline-flex items-center gap-2 text-sm font-semibold text-[#345258] hover:text-[#138d85]" to="/"><ArrowLeft size={16} />Home</Link></div></header>
      <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-20">
        <div className="rounded-[28px] border border-[#dfe7ef] bg-white p-6 shadow-[0_24px_64px_rgba(26,80,83,.08)] sm:p-10">
          <span className="grid size-14 place-items-center rounded-2xl bg-[#e8f7f2] text-[#138d85]"><MapPin size={25} /></span>
          <p className="mt-6 text-xs font-bold uppercase tracking-[.18em] text-[#138d85]">Emergency Map &amp; SOS</p>
          <h1 className="mt-2 max-w-3xl font-[Georgia] text-4xl font-semibold leading-tight tracking-[-.04em] sm:text-5xl">Get to nearby help.</h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-[#63787a]">The patient portal can use your location to find nearby hospitals and pharmacies and show your hospital’s configured emergency contact. Sign in to open those tools.</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row"><Link className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#138d85] px-5 py-3 font-semibold text-white transition hover:bg-[#087c75]" to="/patient/sign-in">Open Patient Emergency Tools <ArrowRight size={18} /></Link><button className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#dfe7ef] px-5 py-3 font-semibold text-[#18343e] hover:border-[#138d85]" onClick={() => setLocationHelp(true)} type="button"><PhoneCall size={17} />What should I do?</button></div>
          {locationHelp && <p className="mt-4 rounded-xl bg-[#e8f7f2] p-4 text-sm leading-6 text-[#345258]" role="status">If you may be experiencing a life-threatening emergency, call your local emergency number now. SmartCare is not an emergency dispatch service.</p>}
          <div className="mt-10 grid gap-4 sm:grid-cols-2"><article className="rounded-2xl border border-[#dfe7ef] bg-[#f6f9fc] p-5"><MapPin className="text-[#138d85]" size={20} /><h2 className="mt-3 font-semibold">Nearby care</h2><p className="mt-1 text-sm leading-6 text-[#63787a]">Use the patient portal map to search nearby hospitals and pharmacies.</p></article><article className="rounded-2xl border border-[#dfe7ef] bg-[#f6f9fc] p-5"><ShieldAlert className="text-[#138d85]" size={20} /><h2 className="mt-3 font-semibold">Hospital contact</h2><p className="mt-1 text-sm leading-6 text-[#63787a]">Your portal shows the emergency contact configured by your hospital administrator.</p></article></div>
        </div>
      </div>
    </main>
  )
}
