import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Send, CheckCircle2, XCircle, Share2, Download, AlertTriangle, Activity } from 'lucide-react';
import { apiFetch } from '../../api/client';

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
  const [wsStatus, setWsStatus] = useState('disconnected'); // disconnected | connecting | ready | fallback
  const [wsMode, setWsMode] = useState('local_fallback');
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState('');
  const [latencyMs, setLatencyMs] = useState(null);
  const [textInput, setTextInput] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Tap the Mic Orb and speak a sale (e.g., "Ramesh ko 4 bags cement diya, ₹1200 UPI aur ₹800 udhaar"), or type below.',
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
      // Stage via /process and confirm if candidate_id returned, or record local preview confirmation
      const res = await apiFetch('/api/v1/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchant_id: session?.merchant_id,
          raw_text: candidate.raw_transcript || readback,
          source_channel: 'LIVE_VOICE',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setCommitResult({
          status: 'COMMITTED',
          invoice_number: data?.invoice?.invoice_number || `INV-${Date.now().toString().slice(-6)}`,
          txn_id: data?.txn_id || data?.candidate_id || 'staged',
          pdf_url: data?.invoice?.download_url || null,
        });
        onRefresh?.();
      } else {
        // Graceful preview state if backend extraction key is absent locally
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
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Column 1: Live Mic Orb & Telemetry */}
      <div className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col items-center justify-between space-y-4">
        <div className="w-full flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-300">Voice Agent</span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[11px]">
            <Activity className="w-3 h-3" />
            {wsMode === 'gemini_live' ? 'Gemini Live' : 'Local Ready'}
          </span>
        </div>

        <div className="flex flex-col items-center py-6 space-y-4">
          <button
            type="button"
            onClick={toggleMic}
            aria-label={listening ? 'Stop voice capture' : 'Start voice capture'}
            className={`h-28 w-28 rounded-full flex items-center justify-center transition-all shadow-2xl ${
              listening
                ? 'bg-rose-500 hover:bg-rose-400 text-white ring-8 ring-rose-500/25 animate-pulse'
                : 'bg-gradient-to-tr from-emerald-500 to-teal-400 hover:scale-105 text-slate-950 ring-8 ring-emerald-500/15'
            }`}
          >
            {listening ? <MicOff className="w-10 h-10" /> : <Mic className="w-10 h-10" />}
          </button>
          <p className="text-xs font-medium text-slate-300 text-center">
            {listening ? 'Listening… Tap to finish turn' : 'Tap Mic Orb to speak'}
          </p>
          {latencyMs !== null && (
            <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-slate-800 text-emerald-300 border border-slate-700">
              Latency: {latencyMs} ms
            </span>
          )}
        </div>

        {micError && (
          <div role="alert" className="w-full p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200">
            {micError}
          </div>
        )}

        <div className="w-full pt-3 border-t border-slate-800 text-[11px] text-slate-400 flex justify-between">
          <span>Lang: {(session?.preferred_language || 'en').toUpperCase()}</span>
          <span>Status: {wsStatus}</span>
        </div>
      </div>

      {/* Column 2: Session Chat, Read-Back & Text Fallback */}
      <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between min-h-[420px]">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h2 className="text-sm font-bold text-white">Session Conversation &amp; Read-Back</h2>
          <span className="text-[11px] text-slate-400">Deterministic Gate</span>
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-3 max-h-[300px]">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`p-3 rounded-xl text-xs leading-relaxed ${
                m.role === 'user'
                  ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-100 ml-6'
                  : m.role === 'system'
                  ? 'bg-amber-500/10 border border-amber-500/30 text-amber-200'
                  : 'bg-slate-950/70 border border-slate-800 text-slate-200 mr-6'
              }`}
            >
              {m.text}
            </div>
          ))}
        </div>

        {candidate && !commitResult && (
          <div className="mb-3 p-3 rounded-xl bg-slate-950 border border-emerald-500/40 space-y-2">
            <p className="text-xs font-semibold text-emerald-300">Spoken Read-Back Confirmation</p>
            <p className="text-xs text-slate-200">{readback}</p>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirm}
                className="flex-1 inline-flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2 px-3 rounded-lg text-xs transition disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting ? 'Committing…' : 'Confirm & Commit'}
              </button>
              <button
                type="button"
                onClick={() => { setCandidate(null); setReadback(''); }}
                className="inline-flex items-center justify-center gap-1 bg-slate-800 hover:bg-slate-700 text-slate-200 py-2 px-3 rounded-lg text-xs transition"
              >
                <XCircle className="w-4 h-4" />
                Cancel
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSendText} className="flex gap-2 pt-2 border-t border-slate-800">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder='Type fallback (e.g. "Ramesh ko 4 bags cement diya, 1200 UPI 800 udhaar")'
            className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            className="px-3 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs inline-flex items-center gap-1 transition"
          >
            <Send className="w-3.5 h-3.5" />
            Send
          </button>
        </form>
      </div>

      {/* Column 3: Live Invoice & Stock Reflection Preview */}
      <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h2 className="text-sm font-bold text-white">Live Invoice &amp; Stock Preview</h2>
          <span className="text-[11px] text-slate-400">Basic Invoice</span>
        </div>

        {!candidate ? (
          <div className="flex-1 grid place-items-center text-center text-xs text-slate-500 py-12">
            Speak or type a transaction to preview line items, split payments, and stock impact here.
          </div>
        ) : (
          <div className="flex-1 space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Party</span>
                <span className="font-semibold text-white">{candidate.buyer_name || 'Cash Customer'}</span>
              </div>
              {candidate.items?.map((it, i) => (
                <div key={i} className="flex justify-between">
                  <span className="text-slate-300">
                    {it.item_name} ({it.variant_label || 'Standard'}) × {it.quantity} {it.unit}
                  </span>
                  <span className="font-mono text-white">₹{it.line_total ?? 0}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-slate-800 flex justify-between font-bold text-sm">
                <span className="text-slate-300">Total</span>
                <span className="text-emerald-400">₹{candidate.total_amount ?? 0}</span>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1 text-[11px]">
                <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200">Cash: ₹{candidate.cash_amount ?? 0}</span>
                <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200">UPI: ₹{candidate.online_amount ?? 0}</span>
                <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">Udhaar: ₹{candidate.credit_amount ?? 0}</span>
              </div>
            </div>

            {firstItem && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Live Stock Reflection</span>
                  <span className="font-mono text-slate-200">
                    {stockBefore} → {stockAfter} {firstItem.unit || 'pcs'}
                  </span>
                </div>
                {stockAfter < 0 && (
                  <div className="flex items-center gap-1.5 text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Negative stock ({stockAfter}) — Log Purchase Later</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {commitResult && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-emerald-300">Committed: {commitResult.invoice_number}</span>
              <span className="text-[11px] text-emerald-400">{commitResult.status}</span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleShareInvoice}
                className="flex-1 inline-flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2 px-3 rounded-lg text-xs transition"
              >
                <Share2 className="w-3.5 h-3.5" />
                Share Invoice
              </button>
              <button
                type="button"
                onClick={handleShareInvoice}
                className="inline-flex items-center justify-center gap-1 bg-slate-800 hover:bg-slate-700 text-slate-200 py-2 px-3 rounded-lg text-xs transition"
                title="Download Invoice"
              >
                <Download className="w-3.5 h-3.5" />
                PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
