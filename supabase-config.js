// Shared Supabase client. Only the publishable (anon) key belongs here; it is safe in the browser
// because Row Level Security (see supabase-schema.sql) restricts every row to its owner.
// NEVER put the sb_secret_ key in any file that is served to a browser.
(function () {
  var URL = 'https://lspfdnnlabmbfrpudztp.supabase.co';
  var KEY = 'sb_publishable_Jln6xN6CB-nxuF1hEWK6PA_md9YCfau';
  if (!window.supabase) { console.error('supabase-js failed to load'); return; }
  window.apSb = window.supabase.createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
})();
