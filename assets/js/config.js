// =====================================================================
//  CONFIGURACIÓN DE FISIOMET WEB
//  1. En Supabase: Project Settings > API. Copie "Project URL" y la clave "anon public".
//  2. Péguelas abajo. Mientras estén vacías, el sistema funciona en MODO DEMO
//     (datos de prueba guardados solo en este navegador).
//  La clave "anon" es pública por diseño: la seguridad la dan las reglas RLS de schema.sql.
//  NUNCA ponga aquí la clave "service_role".
// =====================================================================
export const CONFIG = {
  supabaseUrl: 'https://hsgdsklirrbnoktbuczh.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhzZ2Rza2xpcnJibm9rdGJ1Y3poIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5MDY2MTcsImV4cCI6MjExMTQ4MjYxN30.HLRgXyOHUD8nXTPdFVmjR5KMDUuDvkuW6smKJrUpCvQ',
  dominioUsuarios: 'fisiomet.app', // quien no tiene correo inicia sesión con su usuario (usuario@fisiomet.app)
  vapidPublicKey: '',       // opcional: notificaciones push con la app cerrada (ver LEEME)
};

export const MODO_DEMO = !CONFIG.supabaseUrl || !CONFIG.supabaseAnonKey;
