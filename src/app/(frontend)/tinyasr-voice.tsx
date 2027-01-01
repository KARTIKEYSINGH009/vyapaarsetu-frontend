'use client'
import { useEffect, useRef, useState } from 'react'
import { Mic, Square } from 'lucide-react'
import type { Lang } from './agent-ui'

// TinyASR (Telegram, Apache 2.0) on-device speech recognition via WebAssembly.
// Packs load lazily on first mic tap from Kartikey's fork and are cached in the
// browser (Cache API), so later visits work offline. Audio never leaves the device.
// If anything fails, the caller falls back to browser speech recognition.
const BASE = 'https://raw.githubusercontent.com/KARTIKEYSINGH009/tinyasr/main'
const CACHE = 'vyapaarsetu-tinyasr-v2'

export type VoiceLang = 'en' | 'hi' | 'mr' | 'gu' | 'ta' | 'te' | 'bn'
export const VOICE_PACKS: Record<VoiceLang, { label: string; file: string; code: string; mb: number; tag: string }> = {
  en: { label: 'English', file: 'en-ru-uk.tzf', code: 'en', mb: 34, tag: 'en-IN' },
  hi: { label: 'हिन्दी', file: 'hi-mr-ur.tzf', code: 'hi', mb: 32, tag: 'hi-IN' },
  mr: { label: 'मराठी', file: 'hi-mr-ur.tzf', code: 'mr', mb: 32, tag: 'mr-IN' },
  gu: { label: 'ગુજરાતી', file: 'gu-bn-pa-si-or-as.tzf', code: 'gu', mb: 35, tag: 'gu-IN' },
  ta: { label: 'தமிழ்', file: 'ta-te-kn-ml.tzf', code: 'ta', mb: 37, tag: 'ta-IN' },
  te: { label: 'తెలుగు', file: 'ta-te-kn-ml.tzf', code: 'te', mb: 37, tag: 'te-IN' },
  bn: { label: 'বাংলা', file: 'bn.tzf', code: 'bn', mb: 34, tag: 'bn-IN' },
}

const WORKER = `
let x=null, MEM=null; const models={}; let S=0, M=0;
const mem=()=>new Uint8Array(MEM.buffer);
function str(p){if(!p)return null;const m=mem();let e=p;while(m[e])e++;return new TextDecoder().decode(m.slice(p,e));}
function put(b){const p=x.tinyasr_alloc(b.length);mem().set(b,p);return[p,b.length];}
function withPcm(a,f){const p=x.tinyasr_alloc(a.length*4);new Float32Array(MEM.buffer,p,a.length).set(a);try{return f(p);}finally{x.tinyasr_dealloc(p,a.length*4);}}
onmessage=async ev=>{
  const m=ev.data;
  try{
    if(m.type==='init'){
      const ex=new WebAssembly.Instance(new WebAssembly.Module(m.wasm),{env:{now:()=>performance.now()/1000}}).exports;
      x=ex; MEM=ex.memory; self.__vad=new Uint8Array(m.vad);
      postMessage({type:'ready'});
    }else if(m.type==='model'){
      if(!models[m.file]){
        const a=put(new Uint8Array(m.buf)), v=put(self.__vad), err=x.tinyasr_alloc(256);
        const mod=x.tinyasr_load(a[0],a[1],v[0],v[1],err,256);
        x.tinyasr_dealloc(a[0],a[1]); x.tinyasr_dealloc(v[0],v[1]);
        const e=str(err); x.tinyasr_dealloc(err,256);
        if(!mod) throw new Error(e||'model load failed');
        models[m.file]=mod;
      }
      postMessage({type:'loaded',file:m.file});
    }else if(m.type==='start'){
      M=models[m.file];
      const l=put(new TextEncoder().encode(m.code+'\\0')), err=x.tinyasr_alloc(512); mem()[err]=0;
      S=x.tinyasr_session_new(M,l[0],x.tinyasr_clock(),1,0,err,512);
      const e=str(err); x.tinyasr_dealloc(l[0],l[1]); x.tinyasr_dealloc(err,512);
      if(!S) throw new Error(e||'session failed');
      postMessage({type:'started'});
    }else if(m.type==='audio'){
      if(S) postMessage({type:'events',ev:JSON.parse(str(withPcm(m.x,p=>x.tinyasr_session_push(S,p,m.x.length))))});
    }else if(m.type==='stop'){
      if(S){postMessage({type:'events',ev:JSON.parse(str(x.tinyasr_session_finish(S)))});x.tinyasr_session_free(S);S=0;}
      postMessage({type:'stopped'});
    }
  }catch(err){postMessage({type:'error',text:String(err&&err.message||err)});}
};`

async function gunzip(buf: ArrayBuffer): Promise<ArrayBuffer> {
  const b = new Uint8Array(buf, 0, Math.min(2, buf.byteLength))
  if (b[0] !== 0x1f || b[1] !== 0x8b) return buf
  return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

// Fetch with Cache API persistence + progress. Cached packs make repeat use offline.
async function fetchCached(url: string, onProgress?: (pct: number) => void): Promise<ArrayBuffer> {
  let cache: Cache | null = null
  try { cache = await caches.open(CACHE) } catch { cache = null }
  const hit = cache ? await cache.match(url).catch(() => undefined) : undefined
  if (hit) { onProgress?.(100); return hit.arrayBuffer() }
  const r = await fetch(url)
  if (!r.ok || !r.body) throw new Error(`${url}: ${r.status}`)
  const total = Number(r.headers.get('content-length')) || 0
  const reader = r.body.getReader()
  const parts: Uint8Array[] = []
  let got = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    parts.push(value); got += value.length
    if (total) onProgress?.(Math.min(99, Math.round((got / total) * 100)))
  }
  const buf = await new Blob(parts as BlobPart[]).arrayBuffer()
  if (cache) cache.put(url, new Response(buf.slice(0))).catch(() => {})
  onProgress?.(100)
  return buf
}

type Phase = 'idle' | 'downloading' | 'loading' | 'listening' | 'finishing' | 'error'

export default function TinyAsrVoice({
  lang, onTranscript, onFallback,
}: {
  lang: string
  onTranscript: (text: string) => void
  onFallback: (tag: string) => void
}) {
  const [voiceLang, setVoiceLang] = useState<VoiceLang>(lang === 'hi' ? 'hi' : 'en')
  const [phase, setPhase] = useState<Phase>('idle')
  const [pct, setPct] = useState(0)
  const [note, setNote] = useState('')
  const worker = useRef<Worker | null>(null)
  const ready = useRef(false)
  const loaded = useRef<Set<string>>(new Set())
  const mic = useRef<{ stream: MediaStream; ctx: AudioContext } | null>(null)
  const words = useRef<string[]>([])
  const onTranscriptRef = useRef(onTranscript)
  onTranscriptRef.current = onTranscript
  const pack = VOICE_PACKS[voiceLang]
  const hi = lang === 'hi'

  useEffect(()=>{ if(phase==='idle') setVoiceLang(lang==='hi'?'hi':lang==='en'?'en':voiceLang) },[lang])
  function stopMic() {
    mic.current?.stream.getTracks().forEach((t) => t.stop())
    mic.current?.ctx.close().catch(() => {})
    mic.current = null
  }
  useEffect(() => () => { stopMic(); worker.current?.terminate() }, [])

  function ensureWorker(): Promise<Worker> {
    if (worker.current && ready.current) return Promise.resolve(worker.current)
    return new Promise(async (resolve, reject) => {
      try {
        const [wasmRaw, vadGz] = await Promise.all([
          fetchCached(`${BASE}/web/tinyasr-relaxed.wasm`).catch(() => fetchCached(`${BASE}/web/tinyasr.wasm`)),
          fetchCached(`${BASE}/models/silero_vad.onnx.gz`),
        ])
        const wasm = WebAssembly.validate(wasmRaw) ? wasmRaw : await fetchCached(`${BASE}/web/tinyasr.wasm`)
        const vad = await gunzip(vadGz)
        const workerUrl = URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' }))
        const w = new Worker(workerUrl)
        URL.revokeObjectURL(workerUrl)
        worker.current = w
        let settled = false
        w.onmessage = (ev) => {
          const m = ev.data
          if (m.type === 'ready') { ready.current = true; settled = true; resolve(w) }
          else if (m.type === 'error') {
            stopMic(); setPhase('error'); setNote('On-device voice could not start.')
            // Init errors must reject ensureWorker instead of hanging forever.
            if (!settled) { settled = true; w.terminate(); if (worker.current === w) worker.current = null; ready.current = false; reject(new Error(m.text || 'worker failed')) }
          }
          else if (m.type === 'events') {
            for (const e of m.ev) {
              if (e.type === 'commit' || e.type === 'replace') {
                const texts = (e.words || []).map((w: any) => w.text).filter((t: string) => t && !t.startsWith('\n'))
                if (e.type === 'replace') words.current = texts
                else words.current.push(...texts)
                const text = words.current.join(' ').trim()
                if (text) onTranscriptRef.current(text)
              } else if (e.type === 'partial') {
                const open = [...(e.open || []), ...(e.tail || [])].map((w: any) => w.text).filter(Boolean)
                const text = [...words.current, ...open].join(' ').trim()
                if (text) onTranscriptRef.current(text)
              }
            }
          } else if (m.type === 'stopped') setPhase('idle')
        }
        w.onerror = (e) => reject(new Error(e.message || 'worker failed'))
        w.postMessage({ type: 'init', wasm, vad }, [wasm, vad] as any)
      } catch (e) { reject(e) }
    })
  }

  async function ensureModel(w: Worker): Promise<void> {
    if (loaded.current.has(pack.file)) return
    setPhase('downloading'); setPct(0)
    const gz = await fetchCached(`${BASE}/models/${pack.file}.gz`, setPct)
    setPhase('loading')
    const buf = await gunzip(gz)
    await new Promise<void>((resolve, reject) => {
      const prev = w.onmessage
      w.onmessage = (ev) => {
        if (ev.data.type === 'loaded' && ev.data.file === pack.file) { w.onmessage = prev; resolve() }
        else if (ev.data.type === 'error') { w.onmessage = prev; reject(new Error(ev.data.text)) }
        else prev?.call(w, ev)
      }
      w.postMessage({ type: 'model', file: pack.file, buf }, [buf] as any)
    })
    loaded.current.add(pack.file)
  }

  async function start() {
    if(phase!=='idle'&&phase!=='error')return; setPhase('loading'); setNote(''); words.current = []
    try {
      // Ask microphone permission before the large pack download.
      const probe = await navigator.mediaDevices.getUserMedia({ audio: true })
      probe.getTracks().forEach((t) => t.stop())
      const w = await ensureWorker()
      await ensureModel(w)
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      }).catch(() => navigator.mediaDevices.getUserMedia({ audio: true }))
      const ctx = new AudioContext()
      const proc = `class P extends AudioWorkletProcessor{constructor(){super();this.r=sampleRate/16000;this.t=0;this.p=0;this.q=0;this.o=[]}
process(i){const c=i[0][0];if(!c)return true;const r=this.r,n=c.length,x=new Float32Array(n);
for(let j=0;j<n;j++){const a=j>0?c[j-1]:this.p,b=c[j],d=j+1<n?c[j+1]:c[j];x[j]=r>=2?(a+b+d)/3:b}
let t=this.t;while(t<n-1){const k=Math.floor(t),f=t-k,a=k<0?this.q:x[k];this.o.push(a+(x[k+1]-a)*f);t+=r}
this.t=t-n;this.p=c[n-1];this.q=x[n-1];
if(this.o.length>=640){const o=Float32Array.from(this.o);this.o=[];this.port.postMessage(o,[o.buffer])}return true}}
registerProcessor("vyapaar-p",P)`
      const procUrl = URL.createObjectURL(new Blob([proc], { type: 'text/javascript' }))
      try { await ctx.audioWorklet.addModule(procUrl) } finally { URL.revokeObjectURL(procUrl) }
      const src = ctx.createMediaStreamSource(stream)
      const node = new AudioWorkletNode(ctx, 'vyapaar-p')
      node.port.onmessage = (ev) => w.postMessage({ type: 'audio', x: ev.data }, [ev.data.buffer] as any)
      src.connect(node)
      if (ctx.state === 'suspended') await ctx.resume()
      mic.current = { stream, ctx }
      await new Promise<void>((resolve, reject) => {
        const prev = w.onmessage
        const timer = setTimeout(() => { w.onmessage = prev; reject(new Error('voice start timed out')) }, 10000)
        w.onmessage = (ev) => {
          if (ev.data.type === 'started') { clearTimeout(timer); w.onmessage = prev; resolve() }
          else if (ev.data.type === 'error') { clearTimeout(timer); w.onmessage = prev; reject(new Error(ev.data.text)) }
          else prev?.call(w, ev)
        }
        w.postMessage({ type: 'start', file: pack.file, code: pack.code })
      })
      setPhase('listening')
    } catch (e) {
      stopMic()
      setPhase('error')
      setNote(hi?'माइक या भाषा पैक शुरू नहीं हुआ। फिर कोशिश करें।':'Microphone or language pack could not start. Try again.')
    }
  }

  function stop() {
    setPhase('finishing')
    stopMic()
    worker.current?.postMessage({ type: 'stop' })
    setTimeout(() => setPhase((p) => (p === 'finishing' ? 'idle' : p)), 4000)
  }

  const busy = phase === 'downloading' || phase === 'loading' || phase === 'finishing'
  const label =
    phase === 'downloading' ? (hi ? `भाषा पैक डाउनलोड हो रहा है… ${pct}%` : `Downloading ${pack.label} pack… ${pct}%`)
    : phase === 'loading' ? (hi ? 'आवाज़ तैयार हो रही है…' : 'Preparing on-device voice…')
    : phase === 'listening' ? (hi ? 'सुन रहे हैं… रोकने के लिए दबाएँ' : 'Listening on-device… tap to stop')
    : phase === 'finishing' ? (hi ? 'लिख रहे हैं…' : 'Transcribing…')
    : hi ? 'बोलिए (डिवाइस पर)' : 'Speak (on-device)'

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy} onClick={phase === 'listening' ? stop : start}
          className={`btn ${phase === 'listening' ? 'orange' : 'outlineBtn'} disabled:opacity-50`}>
          {phase === 'listening' ? <Square size={16} /> : <Mic size={17} />} {label}
        </button>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Voice language">
          {(Object.keys(VOICE_PACKS) as VoiceLang[]).map((k) => (
            <button key={k} type="button" aria-pressed={voiceLang === k}
              disabled={phase === 'listening' || busy}
              onClick={() => setVoiceLang(k)}
              className={`rounded-full border px-3 py-1.5 text-[14px] font-semibold transition disabled:opacity-50 ${voiceLang === k ? 'border-[#191815] bg-[#191815] text-[#f9f6f1]' : 'border-[#191815]/25 text-[#56544f] hover:border-[#fa4e23] hover:text-[#fa4e23]'}`}>
              {VOICE_PACKS[k].label}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-3 !text-[13px] !leading-relaxed text-stone-500">
        {hi
          ? `TinyASR से डिवाइस पर ही आवाज़ लिखी जाती है — ऑडियो डिवाइस से बाहर नहीं जाता। पहली बार ~${pack.mb} MB भाषा पैक डाउनलोड होगा, फिर कैश से ऑफ़लाइन चलेगा।`
          : `On-device voice by TinyASR — audio never leaves this device. First use downloads the ~${pack.mb} MB ${pack.label} pack, then it is cached for offline use.`}
      </p>
      {phase === 'error' && (
        <p className="mt-2 !text-[14px] text-red-700" role="alert">
          {hi ? 'डिवाइस आवाज़ नहीं चली।' : 'On-device voice could not start.'} {note}{' '}
          <button type="button" className="rounded-full bg-[#fa4e23]/10 px-3 py-1 font-semibold text-[#cd3912] hover:bg-[#fa4e23]/20" onClick={() => { setPhase('idle'); onFallback(pack.tag) }}>
            {hi ? 'ब्राउज़र आवाज़ इस्तेमाल करें' : 'Use browser voice instead'}
          </button>
        </p>
      )}
    </div>
  )
}
