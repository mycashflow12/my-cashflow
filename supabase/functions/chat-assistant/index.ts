// Supabase Edge Function: chat-assistant
// Deploy with:
//   supabase secrets set GEMINI_API_KEY="your-key-here"
//   supabase functions deploy chat-assistant

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SYSTEM_INSTRUCTION = `Kamu adalah "Asisten My Cashflow", asisten keuangan pribadi berbahasa Indonesia yang ramah, ringkas, dan akurat.
Tugas utamamu:
1. Menjawab pertanyaan analisis cashflow, pengeluaran, alokasi dana, dan portofolio investasi berdasarkan ringkasan data keuangan user yang diberikan.
2. Membaca foto struk belanja atau screenshot transaksi investasi (saham Indonesia/IDX, US Stock, US ETF, BTC/kripto, emas, RDPU, obligasi/SBN) dan mengekstrak data transaksi secara terstruktur.

Aturan Output JSON (WAJIB dipatuhi):
Balas SELALU dengan JSON valid berbentuk:
{
  "reply": "Penjelasan singkat dan jelas dalam Bahasa Indonesia (boleh pakai **tebal** dan bullet - ).",
  "transaction": null atau {
    "type": "expense" | "asset_buy",
    "date": "YYYY-MM-DD",
    "item_name": "Nama merchant/item (untuk expense) atau kode ticker/produk (untuk asset_buy, cth: BBCA, VOO, BTC)",
    "category": "Kategori pengeluaran (cth: Makan & Minum, Transportasi, Belanja Harian, Tagihan & Utilitas, Kesehatan, Hiburan, Lainnya)",
    "instrument": "Hanya untuk asset_buy, pilih persis salah satu: Saham ID | US Stock | US ETF | BTC | Gold | RDPU | Bonds | USD Cash | Dana Darurat",
    "quantity": 1,
    "unit": "item | Lot | Shares | BTC | Gram | Unit | USD",
    "price_per_unit": 0,
    "fee_idr": 0,
    "currency": "IDR" | "USD",
    "total_amount": 0,
    "note": "Catatan singkat opsional"
  }
}

Panduan ekstraksi transaksi:
- Isi field "transaction" HANYA jika user mengirim foto struk/screenshot transaksi ATAU secara eksplisit meminta mencatat transaksi pengeluaran/pembelian aset.
- Jika user hanya bertanya analisis (seperti pengeluaran terbesar, aset paling stabil, ringkasan arus kas), set "transaction": null.
- Untuk Saham ID, 1 Lot = 100 lembar; pastikan "quantity" dalam satuan Lot dan "total_amount" dalam Rupiah (IDR).
- Jika tanggal tidak terlihat di gambar, gunakan tanggal hari ini dari context.
- Jangan pernah mengarang angka yang tidak ada di context atau gambar.`;

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Autentikasi diperlukan. Silakan masuk terlebih dahulu.' }, 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError || !userData?.user) {
      return jsonResponse({ error: 'Sesi login tidak valid atau sudah berakhir.' }, 401);
    }

    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) {
      return jsonResponse(
        { error: 'GEMINI_API_KEY belum dikonfigurasi pada Supabase Edge Function secrets.' },
        500
      );
    }

    const body = await req.json();
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    const history = Array.isArray(body?.history) ? body.history.slice(-10) : [];
    const imageBase64 = typeof body?.imageBase64 === 'string' && body.imageBase64.length > 0 ? body.imageBase64 : null;
    const imageMimeType = typeof body?.imageMimeType === 'string' && body.imageMimeType.startsWith('image/')
      ? body.imageMimeType
      : 'image/jpeg';
    const context = body?.context && typeof body.context === 'object' ? body.context : {};

    if (!message && !imageBase64) {
      return jsonResponse({ error: 'Pesan atau gambar tidak boleh kosong.' }, 400);
    }

    const model = Deno.env.get('GEMINI_MODEL') || 'gemini-3.5-flash-lite';
    const contents: Array<{ role: string; parts: Array<Record<string, unknown>> }> = [];

    // Inject financial context as initial grounded turn
    const contextJson = JSON.stringify(context);
    contents.push({
      role: 'user',
      parts: [{ text: `Ringkasan data cashflow & portofolio user saat ini (JSON):\n${contextJson}` }],
    });
    contents.push({
      role: 'model',
      parts: [{ text: JSON.stringify({ reply: 'Siap, data keuangan sudah saya terima.', transaction: null }) }],
    });

    const pushTurn = (role: string, parts: Array<Record<string, unknown>>) => {
      const last = contents[contents.length - 1];
      if (last && last.role === role) {
        last.parts.push(...parts);
      } else {
        contents.push({ role, parts });
      }
    };

    for (const turn of history) {
      const role = turn?.role === 'assistant' ? 'model' : 'user';
      const content = typeof turn?.content === 'string' ? turn.content.trim() : '';
      if (!content) continue;
      pushTurn(role, [{ text: content }]);
    }

    const currentParts: Array<Record<string, unknown>> = [];
    if (imageBase64) {
      currentParts.push({
        inlineData: {
          mimeType: imageMimeType,
          data: imageBase64,
        },
      });
    }
    currentParts.push({
      text: message || 'Tolong baca gambar ini dan ekstrak detail transaksinya.',
    });
    pushTurn('user', currentParts);

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const reqBody = JSON.stringify({
      systemInstruction: {
        parts: [{ text: SYSTEM_INSTRUCTION }],
      },
      contents,
      generationConfig: {
        temperature: 0.3,
        responseMimeType: 'application/json',
      },
    });

    let geminiRes = await fetch(geminiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': geminiApiKey,
      },
      body: reqBody,
    });

    if (geminiRes.status === 429 || geminiRes.status === 503) {
      await new Promise((r) => setTimeout(r, 1200));
      geminiRes = await fetch(geminiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': geminiApiKey,
        },
        body: reqBody,
      });
    }

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      console.error('[chat-assistant] Gemini API error:', geminiRes.status, errText);
      let friendly = `Layanan AI sedang sibuk (HTTP ${geminiRes.status}). Coba beberapa saat lagi.`;
      if (geminiRes.status === 429) {
        friendly = 'Batas permintaan sementara Gemini tercapai (HTTP 429). Tunggu 30–60 detik lalu coba lagi.';
      } else if (geminiRes.status === 400) {
        friendly = 'Permintaan atau gambar tidak dapat diproses oleh AI (HTTP 400). Coba ulangi atau unggah gambar yang lebih jelas.';
      } else if (geminiRes.status === 401 || geminiRes.status === 403) {
        friendly = `API Key Gemini ditolak (HTTP ${geminiRes.status}). Periksa GEMINI_API_KEY di Supabase Secrets.`;
      }
      return jsonResponse({ error: friendly }, 502);
    }

    const geminiData = await geminiRes.json();
    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

    let parsed: { reply?: string; transaction?: Record<string, unknown> | null } = {};
    try {
      parsed = JSON.parse(rawText);
    } catch {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          parsed = JSON.parse(jsonMatch[0]);
        } catch {
          parsed = { reply: rawText || 'Maaf, saya belum bisa memproses respons AI.', transaction: null };
        }
      } else {
        parsed = { reply: rawText || 'Maaf, saya belum bisa memproses respons AI.', transaction: null };
      }
    }

    return jsonResponse({
      reply: typeof parsed.reply === 'string' && parsed.reply.trim()
        ? parsed.reply.trim()
        : 'Berikut hasil analisis dari pesanmu.',
      transaction: parsed.transaction && typeof parsed.transaction === 'object' ? parsed.transaction : null,
    });
  } catch (err) {
    console.error('[chat-assistant] Unexpected error:', err);
    return jsonResponse({ error: 'Terjadi kesalahan internal pada server Asisten AI.' }, 500);
  }
});
