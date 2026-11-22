import { useState } from 'react';
import type { FormEvent } from 'react';
import { ShieldCheck, Search, ArrowLeft } from 'lucide-react';

import {
  verifyArenaCertificate
} from '../services/arenaApi';

import type {
  CertificateVerification as VerificationResult
} from '../services/arenaApi';

export function CertificateVerification({
  onBack
}: {
  onBack: () => void;
}) {
  const [reference, setReference] = useState('');
  const [result, setResult] =
    useState<VerificationResult | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function verify(e: FormEvent) {
    e.preventDefault();

    if (busy) return;

    setResult(null);
    setError('');

    const id = reference.trim().toUpperCase();

    if (!/^BS-[A-F0-9]{32}$/.test(id)) {
      setError('Enter a valid server-issued BS certificate reference.');
      return;
    }

    setBusy(true);

    try {
      const response = await verifyArenaCertificate(id);

      if (!response.valid || !response.certificate) {
        throw new Error('Certificate record not found.');
      }

      setResult(response);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Verification unavailable.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto p-6 md:p-12 space-y-6">

      <button
        onClick={onBack}
        className="flex items-center gap-2 text-sm text-[#9CC8FF]"
      >
        <ArrowLeft size={16} />
        RETURN TO BLACKSITE
      </button>

      <section className="cyber-panel p-8 space-y-6"
        style={{ borderColor: '#46E6D4' }}>

        <ShieldCheck size={48} color="#46E6D4" />

        <p className="text-xs font-mono text-[#46E6D4]">
          BLACKSITE // RECORD AUTHENTICATION
        </p>

        <h1 className="text-3xl font-black text-[#D9E1EF]">
          Verify Credentials
        </h1>

        <p className="text-sm text-[#D9E1EF]/70">
          Validate a server-issued operative achievement record.
        </p>

        <form onSubmit={verify} className="space-y-4">
          <label htmlFor="certificate-reference"
            className="text-xs font-mono text-[#9CC8FF]">
            CERTIFICATE REFERENCE
          </label>

          <input
            id="certificate-reference"
            value={reference}
            onChange={e => {
              setReference(e.target.value.toUpperCase());
              setResult(null);
              setError('');
            }}
            placeholder="BS-..."
            maxLength={40}
            disabled={busy}
            autoComplete="off"
            className="w-full p-4 rounded border border-[#46E6D4]/30 bg-[#080B12] text-[#D9E1EF] font-mono"
          />

          <button
            type="submit"
            disabled={busy}
            className="cyber-btn w-full py-4 flex items-center justify-center gap-2"
          >
            <Search size={18} />
            {busy ? 'AUTHENTICATING...' : 'VERIFY CERTIFICATE'}
          </button>
        </form>

        {error && (
          <p role="alert" className="text-red-400 text-sm">
            {error}
          </p>
        )}

        {result?.valid && (
          <section
            className="cyber-panel p-6 space-y-5"
            style={{ borderColor: '#D4B978' }}
            aria-live="polite"
          >
            <div className="flex items-center gap-3 text-[#46E6D4]">
              <ShieldCheck size={28} />
              <strong>RECORD VERIFIED</strong>
            </div>

            <h2 className="text-3xl font-black text-[#D4B978]">
              {result.certificate.username}
            </h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-[#9CC8FF]">MISSION XP</p>
                <strong className="text-2xl text-[#D4B978]">
                  {result.certificate.score}
                </strong>
              </div>

              <div>
                <p className="text-xs text-[#9CC8FF]">
                  CHAMBERS CLEARED
                </p>
                <strong className="text-2xl">
                  {result.certificate.completedRooms.length}/3
                </strong>
              </div>

              <div>
                <p className="text-xs text-[#9CC8FF]">
                  COMPLETION DATE
                </p>
                <p>
                  {new Date(result.certificate.completedAt)
                    .toLocaleDateString('en-GB')}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#9CC8FF]">
                  MISSION TYPE
                </p>
                <p>BLACKSITE ARENA</p>
              </div>
            </div>

            <p className="text-xs font-mono break-all text-[#D9E1EF]/70">
              {result.certificate.id}
            </p>

            <p className="text-xs text-[#D9E1EF]/60">
              This reference matches a server-issued achievement
              record. Compare these details with the presented PDF.
              Faculty endorsement is not verified by this service.
            </p>
          </section>
        )}

        <p className="text-xs text-[#D9E1EF]/50">
          Local solo certificates are not eligible for server verification.
        </p>
      </section>
    </div>
  );
}
