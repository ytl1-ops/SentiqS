// Faux Firebase pour le banc : la session vient de localStorage.BANC_SESSION.
(function () {
  function lireSession() { try { return JSON.parse(localStorage.getItem('BANC_SESSION') || 'null'); } catch (_) { return null; } }
  function chaine(res) {
    const p = new Proxy(function () {}, {
      get(_, k) {
        if (k === 'then') return (ok, ko) => Promise.resolve(res).then(ok, ko);
        if (k === 'maybeSingle' || k === 'single') return () => Promise.resolve(res);
        return () => p;
      },
      apply() { return p; },
    });
    return p;
  }
  const client = {
    auth: {
      getSession: async () => { const u = lireSession(); return { data: { session: u ? { user: u } : null }, error: null }; },
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      resultatRedirection: async () => null,
      lienEnAttente: () => false,
      signOut: async () => { localStorage.removeItem('BANC_SESSION'); window.__bancSignOut = (window.__bancSignOut || 0) + 1; return { error: null }; },
      signInWithPassword: async ({ email }) => {
        const u = { id: 'u-banc', email, email_verified: true, last_sign_in_at: new Date().toISOString(), connexion_fraiche: true };
        localStorage.setItem('BANC_SESSION', JSON.stringify(u));
        return { data: { user: u, session: { user: u } }, error: null };
      },
    },
    from: (table) => {
      if (table === 'profiles') {
        const u = lireSession();
        return chaine({ data: u ? { id: u.id, email: u.email, role: 'user', status: 'active', data: { name: 'Banc', plan: 'pro' } } : null, error: null });
      }
      return chaine({ data: null, error: null });
    },
  };
  window.SentiqFirebase = { actif: () => true, charger: async () => {}, client: () => client, clientEphemere: () => client };
})();
