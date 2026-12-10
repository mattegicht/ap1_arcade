// Supabase-Zugangsdaten für Logins und Bestenlisten.
// Zu finden in Supabase unter: Project Settings → API (bzw. "Data API" / "API Keys").
// Der "anon"/"publishable" Key ist öffentlich gedacht und darf hier stehen.
// Den "service_role"/"secret" Key NIEMALS hier eintragen!
// Bleiben beide Werte leer, laufen die Spiele ohne Login und Bestenliste.
window.ARCADE_CONFIG = {
  supabaseUrl: "https://qjoixzqhepyypaandhmq.supabase.co",      // z. B. "https://abcdefghijkl.supabase.co"
  supabaseAnonKey: "sb_publishable_uPheuFfk6d9_4s5_PAtIOQ_47UT3Iwt"   // langer Schlüssel, beginnt meist mit "eyJ" oder "sb_publishable_"
};
