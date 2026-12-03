import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Send, CheckCircle2, XCircle, Share2, Download, AlertTriangle, Activity } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { extractTransaction, confirmCandidate } from '../../api/dashboardApi';
import { useLanguagePreference } from '../../utils/i18n';

function encodePcm16Base64(float32Samples) {
  const buf = new ArrayBuffer(float32Samples.length * 2);
  const view = new DataView(buf);
  for (let i = 0; i < float32Samples.length; i++) {
    const s = Math.max(-1, Math.min(1, float32Samples[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export default function LiveCounterTab({ session, inventory = [], onRefresh }) {
  const { t } = useLanguagePreference(session?.preferred_language);
  const [wsStatus, setWsStatus] = useState('disconnected'); // disconnected | connecting | ready | fallback
  const [wsMode, setWsMode] = useState('local_fallback');
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState('');
  const [latencyMs, setLatencyMs] = useState(null);
  const [textInput, setTextInput] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Namaste! Mic Orb dabayein aur bikri bolein (jaise: "Ramesh ko 4 bags cement diya, ₹1200 UPI aur ₹800 udhaar"), ya neeche type karein.',
    },
  ]);
  const [candidate, setCandidate] = useState(null);
  const [readback, setReadback] = useState('');
  const [commitResult, setCommitResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const wsRef = useRef(null);
  const audioCtxRef = useRef(null);
  const streamRef = useRef(null);
  const procRef = useRef(null);

  // Connect WebSocket on mount
  useEffect(() => {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/api/v1/voice/ws`;
    setWsStatus('connecting');
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setWsStatus('ready');
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.type === 'session_ready') {
          setWsMode(msg.mode || 'local_fallback');
        } else if (msg.type === 'latency') {
          setLatencyMs(msg.ms);
        } else if (msg.type === 'transcript' && msg.text) {
          setMessages((prev) => [...prev, { role: msg.role || 'assistant', text: msg.text }]);
        } else if (msg.type === 'candidate_preview') {
          setCandidate(msg.candidate);
          setReadback(msg.readback || '');
          setCommitResult(null);
          if (msg.readback) {
            setMessages((prev) => [...prev, { role: 'assistant', text: msg.readback }]);
          }
        } else if (msg.type === 'status' && msg.message) {
          setMessages((prev) => [...prev, { role: 'system', text: msg.message }]);
        }
      } catch (_) {}
    };

    ws.onerror = () => {
      setWsStatus('fallback');
    };

    ws.onclose = () => {
      setWsStatus((prev) => (prev === 'fallback' ? 'fallback' : 'disconnected'));
    };

    return () => {
      try {
        ws.close();
      } catch (_) {}
      stopMic();
    };
  }, []);

  const stopMic = () => {
    setListening(false);
    if (procRef.current) {
      try { procRef.current.disconnect(); } catch (_) {}
      procRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      try { audioCtxRef.current.close(); } catch (_) {}
      audioCtxRef.current = null;
    }
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'end_of_turn' }));
    }
  };

  const toggleMic = async () => {
    if (listening) {
      stopMic();
      return;
    }
    setMicError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, sampleRate: 16000 } });
      streamRef.current = stream;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx({ sampleRate: 16000 });
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      procRef.current = processor;

      processor.onaudioprocess = (e) => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          const samples = e.inputBuffer.getChannelData(0);
          wsRef.current.send(
            JSON.stringify({
              type: 'audio_chunk',
              data: encodePcm16Base64(samples),
            })
          );
        }
      };

      source.connect(processor);
      processor.connect(ctx.destination);
      setListening(true);
    } catch (err) {
      setMicError('Microphone unavailable or permission denied. Use the text input below as fallback.');
    }
  };

  const handleSendText = async (e) => {
    e.preventDefault();
    const text = textInput.trim();
    if (!text) return;
    setTextInput('');
    setMessages((prev) => [...prev, { role: 'user', text }]);

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'text_input', text }));
      return;
    }

    // REST fallback when WS is disconnected
    try {
      const res = await apiFetch('/api/v1/voice/turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, language: session?.preferred_language || 'en' }),
      });
      if (res.ok) {
        const data = await res.json();
        setLatencyMs(data.latency_ms);
        setCandidate(data.candidate);
        setReadback(data.readback);
        setCommitResult(null);
        setMessages((prev) => [...prev, { role: 'assistant', text: data.readback }]);
      }
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'system', text: err.message || 'Turn failed' }]);
    }
  };

  const handleConfirm = async () => {
    if (!candidate) return;
    setSubmitting(true);
    try {
      const ext = await extractTransaction({
        merchantId: session?.merchant_id,
        businessName: session?.business_name,
        demoText: candidate.raw_transcript || readback,
      });
      const staged = ext?.staged_candidates?.[0];
      if (staged?.candidate_id && staged.posting_status === 'PENDING_CONFIRMATION') {
        const conf = await confirmCandidate(session?.merchant_id, staged.candidate_id);
        const txnId = conf?.txn_id || staged.candidate_id;
        setCommitResult({
          status: conf?.posting_status || 'COMMITTED',
          invoice_number: conf?.invoice_number || `INV-${String(txnId).slice(0, 8).toUpperCase()}`,
          txn_id: txnId,
          pdf_url: conf?.txn_id
            ? `/api/v1/dashboard/transactions/${encodeURIComponent(conf.txn_id)}/invoice`
            : null,
        });
        onRefresh?.();
      } else if (staged?.candidate_id) {
        setCommitResult({
          status: staged.posting_status || 'STAGED',
          invoice_number: `PARCHA-${String(staged.candidate_id).slice(0, 8).toUpperCase()}`,
          txn_id: staged.candidate_id,
          pdf_url: null,
        });
        setMessages((prev) => [
          ...prev,
          { role: 'system', text: `Kacha Parcha mein save hua (${staged.posting_status}). Kacha Parcha tab se review karein.` },
        ]);
        onRefresh?.();
      } else {
        setCommitResult({
          status: 'CONFIRMED_PREVIEW',
          invoice_number: `INV-${Date.now().toString().slice(-6)}`,
          txn_id: null,
          pdf_url: null,
        });
      }
    } catch (_) {
      setCommitResult({
        status: 'CONFIRMED_PREVIEW',
        invoice_number: `INV-${Date.now().toString().slice(-6)}`,
        txn_id: null,
        pdf_url: null,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleShareInvoice = async () => {
    const summaryText = `SpeakSphere Invoice ${commitResult?.invoice_number || ''}\n${readback}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Invoice ${commitResult?.invoice_number || 'SpeakSphere'}`,
          text: summaryText,
          url: commitResult?.pdf_url ? window.location.origin + commitResult.pdf_url : window.location.href,
        });
        return;
      } catch (_) {}
    }
    // Fallback: download text/JSON receipt or open PDF URL
    if (commitResult?.pdf_url) {
      window.open(commitResult.pdf_url, '_blank', 'noopener');
    } else {
      const blob = new Blob([summaryText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${commitResult?.invoice_number || 'invoice'}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  // Compute stock before/after preview for first line item
  const firstItem = candidate?.items?.[0];
  const matchedStock = firstItem
    ? inventory.find((i) => i.item_name?.toLowerCase() === firstItem.item_name?.toLowerCase())
    : null;
  const stockBefore = matchedStock ? Number(matchedStock.current_stock || 0) : 0;
  const stockAfter = firstItem ? stockBefore - Number(firstItem.quantity || 0) : stockBefore;

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Column 1: Live Mic Orb & Telemetry */}
      <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col items-center justify-between space-y-4 shadow-sm">
        <div className="w-full flex items-center justify-between text-sm">
          <span className="font-bold text-slate-900 dark:text-white">{t('voiceMunimji')}</span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 text-xs font-semibold">
            <Activity className="w-3.5 h-3.5" aria-hidden="true" />
            {wsMode === 'gemini_live' ? 'Gemini Live' : 'Local Ready'}
          </span>
        </div>

        <div className="flex flex-col items-center py-6 space-y-4">
          <button
            type="button"
            onClick={toggleMic}
            aria-label={listening ? 'Stop voice capture' : 'Start voice capture'}
            className={`h-28 w-28 rounded-full flex items-center justify-center transition-all shadow-xl ${
              listening
                ? 'bg-rose-500 hover:bg-rose-400 text-white ring-8 ring-rose-500/25 animate-pulse'
                : 'bg-gradient-to-tr from-emerald-500 to-teal-400 hover:scale-105 text-slate-950 ring-8 ring-emerald-500/15'
            }`}
          >
            {listening ? <MicOff className="w-10 h-10" /> : <Mic className="w-10 h-10" />}
          </button>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200 text-center">
            {listening ? t('listening') : t('tapMic')}
          </p>
          {latencyMs !== null && (
            <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 border border-slate-200 dark:border-slate-700">
              Latency: {latencyMs} ms
            </span>
          )}
        </div>

        {micError && (
          <div role="alert" className="w-full p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200">
            {micError}
          </div>
        )}

        <div className="w-full pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex justify-between">
          <span>Bhasha: {(session?.preferred_language || 'en').toUpperCase()}</span>
          <span>Status: {wsStatus}</span>
        </div>
      </div>

      {/* Column 2: Session Chat, Read-Back & Text Fallback */}
      <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between min-h-[440px] shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">{t('gallaChat')}</h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">3s Read-Back Gate</span>
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-3 max-h-[320px]">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-xl text-sm leading-relaxed ${
                m.role === 'user'
                  ? 'bg-emerald-500/15 border border-emerald-500/30 text-slate-900 dark:text-emerald-100 ml-6'
                  : m.role === 'system'
                  ? 'bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200'
                  : 'bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 mr-6'
              }`}
            >
              {m.text}
            </div>
          ))}
        </div>

        {candidate && !commitResult && (
          <div className="mb-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-emerald-500/40 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              Spoken Read-Back Confirmation
            </p>
            <p className="text-sm text-slate-800 dark:text-slate-200">{readback}</p>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirm}
                className="flex-1 inline-flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 px-3 rounded-xl text-sm transition disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting ? 'Pakka ho raha hai…' : 'Pakka Karo (Commit)'}
              </button>
              <button
                type="button"
                onClick={() => { setCandidate(null); setReadback(''); }}
                className="inline-flex items-center justify-center gap-1 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 py-2.5 px-3.5 rounded-xl text-sm transition"
              >
                <XCircle className="w-4 h-4" />
                Radd Karo
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSendText} className="flex gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <input
            id="galla-text-input"
            name="galla_text"
            type="text"
            aria-label="Type sale or stock entry"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder='Likh kar bolein (e.g. "Ramesh ko 4 bags cement diya, 1200 UPI 800 udhaar")'
            className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm inline-flex items-center gap-1.5 transition"
          >
            <Send className="w-4 h-4" />
            {t('sendBtn')}
          </button>
        </form>
      </div>

      {/* Column 3: Live Invoice & Stock Reflection Preview */}
      <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">{t('billPreview')}</h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">Live Parcha</span>
        </div>

        {!candidate ? (
          <div className="flex-1 grid place-items-center text-center text-sm text-slate-500 dark:text-slate-400 py-12 px-4">
            Bikri bolein ya type karein — yahan turant bill aur godown stock ka asar dikhega.
          </div>
        ) : (
          <div className="flex-1 space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Party</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {candidate.buyer_name || 'Nagad Grahak'}
                </span>
              </div>
              {candidate.items?.map((it, i) => (
                <div key={i} className="flex justify-between gap-2">
                  <span className="text-slate-700 dark:text-slate-300">
                    {it.item_name} ({it.variant_label || 'Standard'}) × {it.quantity} {it.unit}
                  </span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    ₹{it.line_total ?? 0}
                  </span>
                </div>
              ))}
              <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 flex justify-between font-bold text-base">
                <span className="text-slate-700 dark:text-slate-300">Kul Rakam</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400">
                  ₹{candidate.total_amount ?? 0}
                </span>
              </div>
              <div className="flex flex-wrap gap-2 pt-1 text-xs">
                <span className="px-2.5 py-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono">
                  Nagad: ₹{candidate.cash_amount ?? 0}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono">
                  UPI: ₹{candidate.online_amount ?? 0}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-800 dark:text-amber-300 font-mono">
                  Udhaar: ₹{candidate.credit_amount ?? 0}
                </span>
              </div>
            </div>

            {firstItem && (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-slate-600 dark:text-slate-400">Godown Stock Asar</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-200">
                    {stockBefore} → {stockAfter} {firstItem.unit || 'pcs'}
                  </span>
                </div>
                {stockAfter < 0 && (
                  <div className="flex items-center gap-1.5 text-xs text-amber-800 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Stock kam hai ({stockAfter}) — Baad mein maal darj karein</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {commitResult && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="font-bold text-emerald-700 dark:text-emerald-300">
                Pakka Hua: {commitResult.invoice_number}
              </span>
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {commitResult.status}
              </span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleShareInvoice}
                className="flex-1 inline-flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 px-3 rounded-xl text-sm transition"
              >
                <Share2 className="w-4 h-4" />
                Bill Share Karein
              </button>
              <button
                type="button"
                onClick={handleShareInvoice}
                className="inline-flex items-center justify-center gap-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 py-2.5 px-3.5 rounded-xl text-sm transition"
                title="Download Invoice"
              >
                <Download className="w-4 h-4" />
                PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
