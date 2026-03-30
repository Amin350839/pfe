import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle, XCircle, Clock, Loader2 } from 'lucide-react';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'expired' | 'invalid' | 'missing'>('loading');
  const expiredEmail = searchParams.get('email');

  useEffect(() => {
    const success = searchParams.get('success');
    const error = searchParams.get('error');

    if (success === 'true') {
      setStatus('success');
    } else if (error === 'token_expired') {
      setStatus('expired');
    } else if (error === 'invalid_token') {
      setStatus('invalid');
    } else if (error === 'token_missing') {
      setStatus('missing');
    } else {
      setStatus('missing');
    }
  }, [searchParams]);

  const configs = {
    loading: {
      icon: <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />,
      bg: 'from-blue-100 to-blue-50',
      title: 'Vérification en cours...',
      text: 'Veuillez patienter.',
      action: null,
    },
    success: {
      icon: <CheckCircle className="w-12 h-12 text-emerald-500" />,
      bg: 'from-emerald-100 to-emerald-50',
      title: 'Email vérifié !',
      text: 'Votre compte est maintenant actif. Vous pouvez vous connecter.',
      action: (
        <Link to="/login"
          className="inline-block mt-5 px-8 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all shadow-lg">
          Se connecter
        </Link>
      ),
    },
    expired: {
      icon: <Clock className="w-12 h-12 text-amber-500" />,
      bg: 'from-amber-100 to-amber-50',
      title: 'Lien expiré',
      text: expiredEmail
        ? `Le lien pour ${expiredEmail} a expiré (24h). Connectez-vous et demandez un nouveau lien.`
        : 'Le lien de vérification a expiré. Connectez-vous et demandez un nouveau lien.',
      action: (
        <Link to="/login"
          className="inline-block mt-5 px-8 py-3 bg-amber-600 text-white rounded-xl font-semibold hover:bg-amber-700 transition-all shadow-lg">
          Retour à la connexion
        </Link>
      ),
    },
    invalid: {
      icon: <XCircle className="w-12 h-12 text-red-500" />,
      bg: 'from-red-100 to-red-50',
      title: 'Lien invalide',
      text: 'Ce lien de vérification est invalide ou a déjà été utilisé.',
      action: (
        <Link to="/login"
          className="inline-block mt-5 px-8 py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition-all shadow-lg">
          Retour à la connexion
        </Link>
      ),
    },
    missing: {
      icon: <XCircle className="w-12 h-12 text-red-500" />,
      bg: 'from-red-100 to-red-50',
      title: 'Lien invalide',
      text: 'Aucun token de vérification fourni.',
      action: (
        <Link to="/login"
          className="inline-block mt-5 px-8 py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition-all shadow-lg">
          Retour à la connexion
        </Link>
      ),
    },
  };

  const cfg = configs[status];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-600 flex items-center justify-center p-4">
      {/* Background blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-400 rounded-full opacity-10 animate-pulse" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-blue-300 rounded-full opacity-10 animate-pulse" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white rounded-2xl mb-4 shadow-xl">
            <svg width="48" height="48" viewBox="0 0 100 100" fill="none">
              <rect x="10" y="15" width="22" height="70" rx="4" fill="#0056A6"/>
              <rect x="10" y="15" width="55" height="18" rx="4" fill="#0056A6"/>
              <rect x="42" y="15" width="22" height="70" rx="4" fill="#0056A6"/>
              <rect x="42" y="15" width="50" height="18" rx="4" fill="#0056A6"/>
              <circle cx="82" cy="72" r="14" fill="#E31E24"/>
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-white">TT Sales Monitor</h1>
          <p className="text-blue-200 mt-1">Tunisie Telecom</p>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl p-10 text-center">
          <div className={`w-20 h-20 bg-gradient-to-br ${cfg.bg} rounded-full flex items-center justify-center mx-auto mb-6 shadow-md`}>
            {cfg.icon}
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-3">{cfg.title}</h2>
          <p className="text-slate-500 text-sm leading-relaxed">{cfg.text}</p>
          {cfg.action}
        </div>

        <p className="text-center text-blue-200 text-xs mt-6">© 2026 TT Sales Monitor — Tunisie Telecom</p>
      </div>
    </div>
  );
}
