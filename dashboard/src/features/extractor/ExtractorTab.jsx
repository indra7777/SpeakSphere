import React, { useRef, useState } from 'react';
import { FileText, RefreshCw, Upload, CheckCircle2, AlertTriangle, Package, ChevronDown, ChevronUp, ArrowRight, FileAudio, X } from 'lucide-react';
import { extractTransaction } from '../../api/dashboardApi';
import Badge from '../../components/common/Badge';
import { useLanguagePreference } from '../../utils/i18n';

export default function ExtractorTab({
  session,
  merchantId,
  onExtractionSuccess,
  onNavigateTab,
}) {
  const { t } = useLanguagePreference(session?.preferred_language);
  const [demoText, setDemoText] = useState('');
  const [audioFile, setAudioFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState('');
  const fileInputRef = useRef(null);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoResult, setDemoResult] = useState(null);
  const [showRawJson, setShowRawJson] = useState(false);

  const isAudioFile = (file) => {
    if (!file) return false;
    if (file.type && file.type.startsWith('audio/')) return true;
    return /\.(mp3|wav|m4a|ogg|webm|aac|flac|opus)$/i.test(file.name || '');
  };

  const handleSelectAudio = (file) => {
    setFileError('');
    if (!file) {
      setAudioFile(null);
      return;
    }
    if (!isAudioFile(file)) {
      setFileError(t('dropAudioInvalid'));
      return;
    }
    setAudioFile(file);
  };

  const handleClearAudio = (e) => {
    e.stopPropagation();
    setAudioFile(null);
    setFileError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) {
      handleSelectAudio(droppedFile);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleDemoExtract = async (e) => {
    e.preventDefault();
    setDemoLoading(true);
    setDemoResult(null);

    try {
      const data = await extractTransaction({
        merchantId,
        businessName: session?.business_name,
        audioFile,
        demoText,
      });
      setDemoResult(data);
      if (onExtractionSuccess) onExtractionSuccess();
    } catch (err) {
      setDemoResult({ error: err.message });
    } finally {
      setDemoLoading(false);
    }
  };

  const extractedTransactions = demoResult?.extraction?.transactions || [];

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 bg-white dark:bg-slate-900 space-y-5 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span>{t('scanTitle')}</span>
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {t('scanSub')}
          </p>
        </div>

        <form onSubmit={handleDemoExtract} className="space-y-4">
          {/* Audio File Input (Drag & Drop + Choose File) */}
          <div>
            <label
              htmlFor="extractor-audio"
              className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5 flex items-center gap-1.5"
            >
              <Upload className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{t('dropAudioLabel')}</span>
            </label>
            <input
              ref={fileInputRef}
              id="extractor-audio"
              name="audio_file"
              type="file"
              accept="audio/*"
              onChange={(e) => handleSelectAudio(e.target.files ? e.target.files[0] : null)}
              className="sr-only"
            />
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragEnter={handleDragOver}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              aria-label={t('dropAudioLabel')}
              className={`rounded-xl border-2 border-dashed p-4 sm:p-5 text-center transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500/40 ${
                isDragging
                  ? 'border-emerald-500 bg-emerald-500/10 dark:bg-emerald-500/15'
                  : audioFile
                    ? 'border-emerald-500/50 bg-emerald-50/70 dark:bg-emerald-500/5 hover:border-emerald-500'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/50 hover:border-emerald-500/60 hover:bg-slate-100/70 dark:hover:bg-slate-900/70'
              }`}
            >
              {audioFile ? (
                <div className="flex items-center justify-between gap-3 text-left">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <FileAudio className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {audioFile.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatFileSize(audioFile.size)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearAudio}
                    aria-label="Remove selected audio file"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-500/10 transition shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1.5">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition ${
                    isDragging
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  }`}>
                    <Upload className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 font-medium">
                    {isDragging ? (
                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{t('dropAudioActive')}</span>
                    ) : (
                      <>
                        {t('dropAudioHint')}{' '}
                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold underline underline-offset-2">
                          {t('dropAudioBrowse')}
                        </span>
                      </>
                    )}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t('dropAudioFormats')}
                  </p>
                </div>
              )}
            </div>
            {fileError && (
              <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400 font-medium">
                {fileError}
              </p>
            )}
          </div>

          {/* Vernacular Raw Text Input */}
          <div>
            <label
              htmlFor="extractor-text"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
            >
              Dukaan ka Hisaab (Hinglish, Hindi, Telugu, English):
            </label>
            <textarea
              id="extractor-text"
              name="raw_text"
              rows={4}
              value={demoText}
              onChange={(e) => setDemoText(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl p-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500 transition"
              placeholder="e.g. Ramesh ki 50 shirts 200 each ki ammamu. 5000 cash, 5000 udhaar."
            />
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span className="bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg">Gemini Multimodal</span>
              <span className="bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg">Stage 4 Validator</span>
              <span className="bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg">Exact Decimal Math</span>
            </div>
            <button
              type="submit"
              disabled={demoLoading}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
            >
              {demoLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : t('scanBtn')}
            </button>
          </div>
        </form>

        {/* Extractor Result Display: Card Formats */}
        {demoResult && (
          <div className="mt-4 pt-4 border-t border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Extracted Transaction Cards
              </h3>
              {demoResult.staged_candidates && (
                <span className="text-xs text-slate-400">
                  {demoResult.staged_candidates.length} candidate(s) created
                </span>
              )}
            </div>

            {demoResult.error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-xl text-xs">
                Extraction Error: {demoResult.error}
              </div>
            )}

            {/* Structured Transaction Cards */}
            {demoResult.staged_candidates && demoResult.staged_candidates.length > 0 ? (
              <div className="space-y-3">
                {demoResult.staged_candidates.map((cand, idx) => {
                  const txnData = extractedTransactions[cand.candidate_index ?? idx] || {};
                  return (
                    <div
                      key={cand.candidate_id || idx}
                      className="p-4 bg-slate-950/70 border border-slate-800 rounded-xl space-y-3 relative hover:border-slate-700 transition"
                    >
                      {/* Top Bar of Card */}
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-white">
                              {txnData.party_name || txnData.buyer_name || 'Customer'}
                            </span>
                            <Badge
                              variant={
                                cand.posting_status === 'POSTED'
                                  ? 'emerald'
                                  : cand.posting_status === 'NEEDS_REVIEW'
                                  ? 'amber'
                                  : 'sky'
                              }
                            >
                              {cand.posting_status}
                            </Badge>
                            {cand.validation_status && (
                              <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded font-mono">
                                {cand.validation_status}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Intent: <span className="text-slate-200 font-medium">{txnData.intent || 'SALE'}</span> • Candidate ID: <code className="text-emerald-400">{cand.candidate_id}</code>
                          </div>
                        </div>

                        <div className="sm:text-right">
                          <div className="text-base font-bold text-white">
                            ₹{txnData.total_amount != null ? Number(txnData.total_amount).toFixed(2) : '0.00'}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Cash: ₹{txnData.cash_amount ?? txnData.amount_paid ?? 0} • Udhaar: ₹{txnData.credit_amount ?? 0}
                          </div>
                        </div>
                      </div>

                      {/* Items Details Card */}
                      {txnData.items && txnData.items.length > 0 && (
                        <div className="bg-slate-900/80 rounded-lg p-2.5 text-xs text-slate-300 border border-slate-800">
                          <div className="font-medium text-slate-400 text-[11px] mb-1 flex items-center gap-1">
                            <Package className="w-3.5 h-3.5 text-teal-400" />
                            <span>Extracted Products ({txnData.items.length}):</span>
                          </div>
                          <div className="divide-y divide-slate-800">
                            {txnData.items.map((item, itemIdx) => (
                              <div key={itemIdx} className="flex justify-between items-center py-1 text-xs">
                                <span>
                                  <strong className="text-white">{item.quantity}</strong> {item.unit || ''} {item.item_name}
                                  {item.unit_price ? <span className="text-slate-400 text-[11px] ml-1">@ ₹{item.unit_price}</span> : null}
                                </span>
                                <span className="font-mono text-emerald-400">₹{item.line_total}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Clarification prompt if any */}
                      {txnData.clarification_question && (
                        <div className="text-xs text-sky-300 bg-sky-500/10 border border-sky-500/20 p-2.5 rounded-lg flex items-start justify-between gap-2">
                          <div>
                            <span className="font-semibold block text-sky-400">Clarification Question:</span>
                            <span>{txnData.clarification_question}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onNavigateTab && onNavigateTab('overview')}
                            className="shrink-0 px-2.5 py-1 bg-sky-500 text-slate-950 font-bold rounded text-[11px] transition"
                          >
                            Answer in Overview
                          </button>
                        </div>
                      )}

                      {/* Card Action Link */}
                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => onNavigateTab && onNavigateTab('candidates')}
                          className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold inline-flex items-center gap-1"
                        >
                          View in Candidates Queue <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}

            {/* Collapsible Developer JSON view */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowRawJson(!showRawJson)}
                className="text-xs text-slate-500 hover:text-slate-300 flex items-center gap-1 transition"
              >
                {showRawJson ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                {showRawJson ? 'Hide Technical JSON' : 'Show Technical JSON (Developer Mode)'}
              </button>
              {showRawJson && (
                <pre className="mt-2 p-3 bg-slate-950 rounded-lg border border-slate-800 text-[11px] text-emerald-400 overflow-x-auto font-mono max-h-80">
                  {JSON.stringify(demoResult, null, 2)}
                </pre>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
