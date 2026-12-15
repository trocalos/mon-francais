// cloud.js
// Cliente Supabase para Mon Français.
// La clave pública es segura para el navegador; las políticas RLS protegen los datos.

const Cloud = (() => {
  const SUPABASE_URL = 'https://maocnroahlhxutkjcnzc.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_cRb_4ajnTmdesntSEXcjyg_r3k-q1YO';

  // Cargamos el SDK desde CDN en index.html (window.supabase.createClient).
  const client = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  let session = null;

  // Recuperar sesión guardada (supabase-js ya la persiste, pero mantenemos compatibilidad).
  try {
    const saved = localStorage.getItem('mf_auth');
    if (saved) session = JSON.parse(saved);
  } catch (_) {}

  async function request(path, method = 'GET', body, token) {
    const headers = {
      apikey: SUPABASE_KEY,
      'Content-Type': 'application/json',
    };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(SUPABASE_URL + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(
        data?.msg ||
          data?.message ||
          data?.error_description ||
          'Connexion impossible. Réessaie plus tard.'
      );
    }
    return data;
  }

  function remember(data) {
    session = { ...data, expires_at: Date.now() + data.expires_in * 1000 };
    localStorage.setItem('mf_auth', JSON.stringify(session));
  }

  async function getAccessToken() {
    // Si hay sesión de Supabase Auth, la usamos.
    const { data: { session: authSession } } = await client.auth.getSession();
    if (authSession?.access_token) return authSession.access_token;

    // Fallback: sesión antigua guardada manualmente.
    if (session?.access_token) return session.access_token;

    throw new Error('Connecte-toi pour accéder à tes fiches.');
  }

  // ---------------------------------------------------------------------------
  // Autenticación OTP (código de un solo uso enviado por correo)
  // ---------------------------------------------------------------------------

  async function send(email) {
    const { error } = await client.auth.signInWithOtp({ email });
    if (error) throw new Error(error.message);
  }

  async function verify(email, token) {
    const { data, error } = await client.auth.verifyOtp({
      email,
      token,
      type: 'email', // OTP por correo
    });
    if (error) throw new Error(error.message);

    // Guardamos la sesión en nuestro formato por compatibilidad.
    if (data.session) {
      remember({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_in: data.session.expires_in,
      });
    }
    return data.session;
  }

  async function logout() {
    await client.auth.signOut();
    session = null;
    localStorage.removeItem('mf_auth');
  }

  // ---------------------------------------------------------------------------
  // Carga de datos (preguntas, fuentes, intentos)
  // ---------------------------------------------------------------------------

  async function load() {
    const token = await getAccessToken();
    const rows = await request(
      '/rest/v1/study_questions?select=id,prompt,options,answer,explanation,category&verified=eq.true',
      'GET',
      null,
      token
    );
    return rows || [];
  }

  async function sources() {
    const token = await getAccessToken();
    const rows = await request(
      '/rest/v1/user_materials?select=title,expected_pages,expected_questions',
      'GET',
      null,
      token
    );
    return rows || [];
  }

  // ---------------------------------------------------------------------------
  // Registro de intentos (acierto/error y tipología)
  // ---------------------------------------------------------------------------

  async function attempt(question, selectedAnswer) {
    const token = await getAccessToken();
    const isCorrect = selectedAnswer === question.answer;
    const category = question.category || 'test'; // tipología: test, translate, oral, etc.

    await request(
      '/rest/v1/study_attempts',
      'POST',
      {
        question_id: question.id,
        is_correct: isCorrect,
        selected_answer: selectedAnswer,
        category: category,
        attempted_at: new Date().toISOString(),
      },
      token
    );
  }

  // ---------------------------------------------------------------------------
  // Utilidades de sesión
  // ---------------------------------------------------------------------------

  function connected() {
    return !!session?.access_token || !!client.auth.currentSession;
  }

  async function getUserEmail() {
    const { data: { user } } = await client.auth.getUser();
    return user?.email || null;
  }

  // Callback que se ejecuta al cargar la página: restaura sesión si existe.
  async function callback() {
    const { data: { session: authSession } } = await client.auth.getSession();
    if (authSession) {
      remember({
        access_token: authSession.access_token,
        refresh_token: authSession.refresh_token,
        expires_in: authSession.expires_in,
      });
    }
  }

  return {
    send,
    verify,
    logout,
    load,
    sources,
    attempt,
    connected: connected(),
    getUserEmail,
    callback,
  };
})();
