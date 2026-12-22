// La clau "publishable" és pública a propòsit: les taules estan tancades i només es poden cridar les funcions bingo_*.
const SUPABASE_URL = 'https://udcoucyhkagfseqhwnoq.supabase.co';
const SUPABASE_KEY = 'sb_publishable_TkqrXhnQeBnGu-o6ZTkxNA_-ShvDXd3';

async function rpc(fn, args) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error((data && data.message) || `Error del servidor (${res.status}).`);
  return data;
}
