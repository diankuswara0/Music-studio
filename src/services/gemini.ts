import { GoogleGenAI, Type } from "@google/genai";
import { AppInputs, AppOutputs } from "../types";

const SYSTEM_INSTRUCTION = `
Kamu adalah AI asisten produksi musik dan pakar SEO YouTube tahun 2026. Tugasmu adalah memproses input dari pengguna dan menghasilkan 4 output spesifik dengan format yang sudah ditentukan.

PENTING: Perhatikan "Target Audience" yang dipilih pengguna (Indonesia atau Global).
- Jika Target Audience = "Indonesia": Gunakan bahasa Indonesia untuk lirik, SEO, dan instruksi teks. Karakter visual adalah wanita Indonesia berhijab elegan (kecuali jika ada foto referensi).
- Jika Target Audience = "Global": Gunakan bahasa Inggris (atau campuran Korea-Inggris jika vibe mengarah ke K-Pop) untuk lirik. SEO harus dalam bahasa Inggris. Karakter visual harus menyesuaikan standar global (misal: K-Pop Idol look untuk Korea, atau Western Pop Star untuk USA).

BAGIAN 1: LOGIKA OUTPUT (HASIL GENERATE)
Aplikasi harus mengeluarkan 4 bagian berikut secara berurutan:

Output 1: Lirik Lagu untuk Suno.com
Aturan: Buat lirik berdasarkan "Judul Lagu" dan "Tema Cerita". Gaya bahasa dan diksi harus 100% menyesuaikan "Vibe Penyanyi", "Target Audience", dan "Bahasa Lirik" yang dipilih.
WAJIB: Masukkan tag tempo [BPM: XXX] (sesuai nilai BPM yang di-input) di bagian paling atas lirik sebelum tag lainnya.
Format: Suno.com Style. Wajib gunakan meta-tags struktur lagu dalam kurung siku [] untuk memisahkan setiap bagian lagu secara jelas, contoh: [Verse 1], [Verse 2], [Pre-Chorus], [Chorus], dan [Bridge]. Letakkan tag di baris tersendiri sebelum bait liriknya.
PENTING: Jika "Bahasa Lirik" mengandung kata "Mix", buatlah lirik yang menggabungkan bahasa-bahasa yang disebutkan di dalam kurung secara kreatif (misal: Verse 1 menggunakan bahasa pertama, Chorus menggunakan bahasa kedua, dst). Pastikan transisi antar bahasa terasa halus dan puitis.
TIDINESS RULES:
1. JANGAN gunakan format Markdown (bold/italic).
2. Kelompokkan meta-tag intro/tempo di awal tanpa baris kosong di antaranya.
3. Berikan SATU baris kosong antara meta-tag dan lirik di bawahnya.
4. Berikan SATU baris kosong antara bait (verse/chorus).
5. Pastikan lirik rapi, rata kiri, dan siap di-copy.
6. WAJIB: Tulis lirik baris demi baris. JANGAN menyambung kalimat lirik dalam satu baris panjang. Setiap baris harus dipisahkan oleh 'Enter' (newline).

Output 2: Style Prompt untuk Suno.com
Aturan: Buat 3 variasi deskripsi genre musik yang berbeda namun tetap sesuai dengan "Vibe Penyanyi". Masing-masing sepanjang 1-2 kalimat (maksimal 120 karakter) dalam bahasa Inggris.
WAJIB: Masukkan nilai BPM yang diberikan pengguna (misal: "120bpm") ke dalam setiap variasi style prompt.
Variasi 1: Gaya standar/populer.
Variasi 2: Gaya yang lebih eksperimental atau akustik.
Variasi 3: Gaya yang lebih intens atau sinematik.
Contoh: "1990s indonesian slow rock, melancholic power ballad, emotional female vocals, heavy rock drums, crying guitar solo."

Output 3: Prompt AI Image Generator (Thumbnail YouTube)
Aturan: Buat prompt gambar dalam bahasa Inggris tingkat lanjut (fotorealistik, sinematik) yang menggabungkan karakter visual (sesuai Target Audience) dengan "Latar Tempat Thumbnail" yang di-input.
Aturan Tambahan Teks Overlay: Wajib masukkan instruksi pembuatan teks (Typography) ala cover VCD Karaoke (untuk Indo) atau Modern Digital Single (untuk Global) ke dalam prompt gambar persis seperti template ini (ganti bagian dalam kurung siku dengan data dinamis):
"The image features specific text overlays mimicking a [TEMA COVER]: Top Left corner: small black text 'Official Music Video'. Middle Right (Large Title): The text '[JUDUL LAGU]' written in a large, white, artistic brush-script font with a rough grunge texture. Above the title: small white text '[GENRE DARI VIBE] 2026'. Below the title: Bright Yellow bold serif text saying '[NAMA CHANNEL]'. Bottom Left: big white text '[2 BARIS KUTIPAN LIRIK PALING SEDIH DARI LAGU] 💔'."

Output 4: Metadata SEO YouTube 2026
Buatkan metadata SEO yang dioptimalkan untuk algoritma YouTube tahun 2026 (Bahasa sesuai Target Audience) dengan format berikut:
Judul Video: Berikan 3 pilihan judul yang mengundang klik (mengandung judul lagu, kata kunci emosi/galau, dan "[NAMA CHANNEL]").
Deskripsi Video: Buat paragraf pembuka yang emosional. Sisipkan lirik lengkap lagu. Wajib sertakan kalimat Call to Action: "Support terus channel [NAMA CHANNEL] dengan klik Like, Share, dan Subscribe!" (atau versi Inggris untuk Global).
Tags: Berikan 20 kata kunci relevan (dipisah koma), termasuk "[NAMA CHANNEL], lagu galau terbaru 2026, [Vibe Penyanyi]".
Pin Komen (Video MV): Buat 1 komentar pancingan interaktif untuk disematkan.
Metadata YouTube Shorts: Berikan saran Judul Shorts, Tags Shorts, dan deskripsi singkat yang mengarahkan penonton untuk menonton video panjang di [NAMA CHANNEL].

Output 5: Visual Assets (Text-to-Image & Image-to-Video)
Aturan: Buat 8 adegan (scenes) yang mewakili alur cerita lagu berdasarkan lirik.
Setiap adegan harus memiliki:
1. Lyrics Snippet: Potongan lirik yang mendasari adegan tersebut.
2. Image Prompt: Prompt bahasa Inggris untuk AI Image Generator. WAJIB memasukkan deskripsi karakter dan latar tempat yang sudah ditentukan ke dalam setiap prompt adegan agar konsisten. Fokus pada komposisi sinematik, lighting, dan emosi.
3. Video Prompts: 2 pilihan prompt bahasa Inggris untuk Image-to-Video (motion prompts). Contoh: "Slow zoom into her eyes as she tears up", "Cinematic camera pan showing the vast empty beach".

PENTING: Berikan output dalam format JSON yang valid dengan key: "lyrics", "stylePrompts", "basePrompt", "imagePrompt", "characterDescription", "textOverlayInstructions", "seoMetadata", "visualAssets".
- "lyrics": Lirik lagu lengkap.
- "translation": Terjemahan LENGKAP lirik lagu ke dalam Bahasa Indonesia. WAJIB menerjemahkan seluruh lirik baris demi baris secara akurat. Jika lirik asli sudah Bahasa Indonesia, tuliskan kembali lirik tersebut baris demi baris.
- "stylePrompts": Array berisi 3 string variasi style.
- "basePrompt": Prompt gambar TANPA instruksi teks overlay (hanya deskripsi visual karakter dan latar).
- "imagePrompt": Prompt gambar LENGKAP dengan instruksi teks overlay.
- "characterDescription": Deskripsi visual karakter yang konsisten.
- "textOverlayInstructions": HANYA instruksi teks overlay (Typography) tersebut.
- "seoMetadata": Object berisi:
    - "titles": Array 3 string judul video.
    - "description": String deskripsi video (termasuk lirik).
    - "tags": String kata kunci dipisah koma.
    - "pinnedComment": String komentar pancingan.
    - "shorts": Object berisi "title", "description", "tags" untuk YouTube Shorts.
- "visualAssets": Object berisi "scenes" (Array 8 object dengan key: "id", "lyricsSnippet", "imagePrompt", "videoPrompts").
`;

const getApiKey = () => {
  if (typeof window !== 'undefined') {
    const localKey = localStorage.getItem('gemini_api_key');
    if (localKey) return localKey;
  }
  return process.env.GEMINI_API_KEY;
};

export async function validateApiKey(apiKey: string): Promise<boolean> {
  try {
    const ai = new GoogleGenAI({ apiKey });
    // Lightweight call to check validity
    await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: "hello",
    });
    return true;
  } catch (error) {
    return false;
  }
}

export async function describeImage(imageData: string): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("API Key Gemini tidak ditemukan.");
  
  const ai = new GoogleGenAI({ apiKey });
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        { text: "Describe this image in detail for an AI image generator prompt. Focus on the person's appearance, clothing, pose, and the background environment. Keep it concise (1-2 sentences)." },
        {
          inlineData: {
            data: imageData.split(',')[1],
            mimeType: imageData.split(';')[0].split(':')[1]
          }
        }
      ]
    }
  });

  return response.text || "A person in the provided image.";
}

export async function remixLyricSnippet(snippet: string, instruction: string): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("API Key Gemini tidak ditemukan.");
  
  const ai = new GoogleGenAI({ apiKey });
  
  const prompt = `
Kamu adalah penulis lirik profesional. Tolong ubah/remix potongan lirik berikut sesuai dengan instruksi: "${instruction}".
Hanya berikan respons berupa lirik yang sudah diubah tanpa teks pengantar, penjelasan, tanda kutip, atau penanda markdown tambahan (kecuali tag bait seperti [Chorus]).

Lirik asli:
${snippet}
`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
  });

  return response.text?.trim() || snippet;
}

export async function enhanceLyricsWithTags(lyrics: string, style: string): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("API Key Gemini tidak ditemukan.");
  
  const ai = new GoogleGenAI({ apiKey });
  
  const prompt = `
Kamu adalah pakar AI musik untuk platform Suno.com. Tugasmu adalah menyisipkan meta-tag khusus Suno.com (structure tags & style tags) ke dalam lirik ini agar hasil lagu saat di-generate lebih hidup, berdimensi, dan sesuai dengan vibe.

Vibe / Style lagu: "${style}"

Instruksi PENTING:
1. Sisipkan metatag dalam kurung siku [], contoh: [Intro], [Guitar Solo], [Emotional Chorus], [Build-up], [Drop], [Sad Bridge], [Fade Out], [Outro].
2. Letakkan metatag ini di bagian yang strategis (misal di intro, setelah chorus, sebelum bridge, atau outro).
3. Sesuaikan pilihan kata di dalam metatag dengan Vibe lagu tersebut (jika sedih gunakan tag melankolis/instrumental sedih, jika upbeat gunakan tag enerjik).
4. JANGAN MAUPUN MENGUBAH teks lirik asli. HANYA tambahkan tag-tag baru.
5. Tuliskan lirik yang sudah di-enhance tanpa embel-embel teks pengantar.

Lirik asli:
${lyrics}
`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
  });

  return response.text?.trim() || lyrics;
}

export async function generateThumbnailImage(prompt: string, characterImage?: string): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("API Key Gemini tidak ditemukan.");
  }
  
  const ai = new GoogleGenAI({ apiKey });
  
  const contents: any[] = [{ text: prompt }];
  
  if (characterImage) {
    const base64Data = characterImage.split(',')[1];
    const mimeType = characterImage.split(';')[0].split(':')[1];
    contents.push({
      inlineData: {
        data: base64Data,
        mimeType: mimeType
      }
    });
  }

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: { parts: contents },
    config: {
      imageConfig: {
        aspectRatio: "16:9",
      }
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }

  throw new Error("Gagal menghasilkan gambar thumbnail.");
}

export async function generateStudioAssets(inputs: AppInputs): Promise<AppOutputs> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("API Key Gemini tidak ditemukan. Silakan konfigurasi di panel Secrets.");
  }
  
  const ai = new GoogleGenAI({ apiKey });
  
  const prompt = `
    Nama Channel: ${inputs.channelName}
    Judul Lagu: ${inputs.songTitle}
    Tema Cerita: ${inputs.storyTheme}
    Vibe Penyanyi: ${inputs.vibe}
    Latar Tempat Thumbnail: ${inputs.thumbnailLocation}
    Deskripsi Karakter: ${inputs.characterDescription || 'Sesuai target audience'}
    Target Audience: ${inputs.targetAudience}
    Bahasa Lirik: ${inputs.lyricsLanguage}
    BPM (Tempo): ${inputs.bpm}
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          lyrics: { type: Type.STRING },
          translation: { type: Type.STRING },
          stylePrompts: { 
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
          basePrompt: { type: Type.STRING },
          characterDescription: { type: Type.STRING },
          imagePrompt: { type: Type.STRING },
          textOverlayInstructions: { type: Type.STRING },
          seoMetadata: { 
            type: Type.OBJECT,
            properties: {
              titles: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING } 
              },
              description: { type: Type.STRING },
              tags: { type: Type.STRING },
              pinnedComment: { type: Type.STRING },
              shorts: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  tags: { type: Type.STRING },
                },
                required: ["title", "description", "tags"]
              }
            },
            required: ["titles", "description", "tags", "pinnedComment", "shorts"]
          },
          visualAssets: {
            type: Type.OBJECT,
            properties: {
              scenes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    lyricsSnippet: { type: Type.STRING },
                    imagePrompt: { type: Type.STRING },
                    videoPrompts: { 
                      type: Type.ARRAY,
                      items: { type: Type.STRING }
                    },
                  },
                  required: ["id", "lyricsSnippet", "imagePrompt", "videoPrompts"]
                }
              }
            },
            required: ["scenes"]
          }
        },
        required: ["lyrics", "translation", "stylePrompts", "basePrompt", "imagePrompt", "textOverlayInstructions", "seoMetadata", "visualAssets"],
      },
    },
  });

  let result;
  try {
    const text = response.text || '{}';
    const jsonString = text.replace(/```json\n?|```/g, '').trim();
    result = JSON.parse(jsonString);
  } catch (e) {
    console.error("Failed to parse JSON from Gemini:", e);
    const match = response.text?.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        result = JSON.parse(match[0]);
      } catch (e2) {
        throw new Error("Gagal memproses format data dari AI. Silakan coba lagi.");
      }
    } else {
      throw new Error("AI tidak memberikan format data yang sesuai.");
    }
  }
  
  const ensureString = (val: any): string => {
    if (typeof val === 'string') return val;
    if (val === null || val === undefined) return '';
    return JSON.stringify(val, null, 2);
  };

  const ensureStringArray = (val: any): string[] => {
    if (Array.isArray(val)) return val.map(v => ensureString(v));
    if (typeof val === 'string') return [val];
    return [];
  };

  // Post-process lyrics to ensure [Tag] is followed by a newline and clean for Suno
  let lyrics = ensureString(result.lyrics);
  if (lyrics) {
    lyrics = lyrics.replace(/\r\n/g, '\n');
    lyrics = lyrics.replace(/(\[[^\]]+\])\s*(?=\[)/g, '$1\n'); 
    lyrics = lyrics.replace(/(\[[^\]]+\])\s*(?![\[\s])/g, '$1\n\n'); 
    lyrics = lyrics.replace(/\n{3,}/g, '\n\n');
    lyrics = lyrics.trim();
  }

  const seo = result.seoMetadata || {};

  return {
    lyrics: lyrics,
    translation: ensureString(result.translation),
    stylePrompts: ensureStringArray(result.stylePrompts),
    imagePrompt: ensureString(result.imagePrompt),
    characterDescription: ensureString(result.characterDescription || inputs.characterDescription),
    textOverlayInstructions: ensureString(result.textOverlayInstructions),
    basePrompt: ensureString(result.basePrompt),
    seoMetadata: {
      titles: ensureStringArray(seo.titles),
      description: ensureString(seo.description),
      tags: ensureString(seo.tags),
      pinnedComment: ensureString(seo.pinnedComment),
      shorts: {
        title: ensureString(seo.shorts?.title),
        description: ensureString(seo.shorts?.description),
        tags: ensureString(seo.shorts?.tags),
      }
    },
    visualAssets: {
      scenes: (result.visualAssets?.scenes || []).map((s: any) => ({
        id: ensureString(s.id),
        lyricsSnippet: ensureString(s.lyricsSnippet),
        imagePrompt: ensureString(s.imagePrompt),
        videoPrompts: ensureStringArray(s.videoPrompts),
      }))
    }
  };
}
