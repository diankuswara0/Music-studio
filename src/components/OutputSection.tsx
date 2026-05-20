import React from 'react';
import { Copy, Check, Music, Palette, Image as ImageIcon, Search, RefreshCw, Download, Loader2, Radio, Languages, User, Clapperboard, Video, Sparkles, Wand2, X, History, Edit2 } from 'lucide-react';
import Markdown from 'react-markdown';
import { motion, AnimatePresence } from 'motion/react';
import { createPortal } from 'react-dom';
import { describeImage, remixLyricSnippet, enhanceLyricsWithTags } from '../services/gemini';
import { AppInputs, HistoryEntry } from '../types';

interface OutputCardProps {
  title: string;
  content: string;
  icon: React.ReactNode;
  isCode?: boolean;
  extra?: React.ReactNode;
}

const OutputCard: React.FC<OutputCardProps> = ({ title, content, icon, isCode, extra }) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="glass-panel overflow-hidden neon-border"
    >
      <div className="px-6 py-4 border-b border-slate-300 dark:border-white/10 flex items-center justify-between bg-slate-200/50 dark:bg-white/5">
        <div className="flex items-center gap-3">
          <div className="text-primary-500">{icon}</div>
          <h3 className="font-mono text-xs uppercase tracking-widest font-bold">{title}</h3>
        </div>
        <button
          onClick={handleCopy}
          className="p-2 hover:bg-white/10 rounded-lg transition-colors flex items-center gap-2 text-xs font-mono text-primary-500/70 hover:text-primary-500"
        >
          {copied ? <Check size={14} className="text-primary-500" /> : <Copy size={14} />}
          {copied ? 'Copied!' : 'Copy Content'}
        </button>
      </div>
      <div className="p-6 min-h-[300px]">
        {extra && <div className="mb-6">{extra}</div>}
        {content ? (
          isCode ? (
            <pre className="bg-white/80 dark:bg-black/40 p-4 rounded-xl border border-slate-200 dark:border-white/5 font-mono text-sm text-primary-400 whitespace-pre-wrap break-words">
              {typeof content === 'string' ? content : JSON.stringify(content, null, 2)}
            </pre>
          ) : (
            <div className="markdown-body text-sm leading-relaxed whitespace-pre-wrap">
              <Markdown>{typeof content === 'string' ? content : ''}</Markdown>
            </div>
          )
        ) : (
          <div className="flex items-center justify-center h-full min-h-[200px] text-white/20 italic text-sm font-mono">
            Belum ada data yang dihasilkan untuk bagian ini.
          </div>
        )}
      </div>
    </motion.div>
  );
};

const YouTubePreview = ({ thumbnail, title, channelName }: { thumbnail?: string, title: string, channelName: string }) => {
  return (
    <div className="w-[340px] rounded-xl overflow-hidden bg-[#0F0F0F] text-white font-sans border border-slate-300 dark:border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.5)] mx-auto">
      <div className="relative aspect-video bg-zinc-800">
        {thumbnail ? (
          <img src={thumbnail} alt="Thumbnail preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500 text-xs">
            <ImageIcon size={32} className="mb-2 opacity-50"/>
            No Image
          </div>
        )}
        <div className="absolute bottom-1.5 right-1.5 bg-black/80 text-white text-[12px] font-medium px-1.5 py-0.5 rounded">
          4:20
        </div>
      </div>
      <div className="p-3 flex gap-3 text-left">
        <div className="w-9 h-9 rounded-full bg-zinc-700 flex-shrink-0 flex items-center justify-center text-slate-600 dark:text-white/50">
          <User size={18} />
        </div>
        <div className="flex flex-col pr-4">
          <h4 className="text-[14px] font-semibold leading-tight line-clamp-2 text-[#f1f1f1] mb-1">{title}</h4>
          <span className="text-[12px] text-[#aaaaaa]">{channelName}</span>
          <span className="text-[12px] text-[#aaaaaa]">241K views • 5 hours ago</span>
        </div>
      </div>
    </div>
  );
};

interface SceneCardProps {
  scene: {
    id: string;
    lyricsSnippet: string;
    imagePrompt: string;
    videoPrompts: string[];
    generatedImage?: string;
  };
  idx: number;
  onGenerate: () => void;
  isGenerating: boolean;
  onDownload: () => void;
  onUpdatePrompt: (prompt: string) => void;
}

const SceneCard: React.FC<SceneCardProps> = ({ scene, idx, onGenerate, isGenerating, onDownload, onUpdatePrompt }) => {
  const [localPrompt, setLocalPrompt] = React.useState(scene.imagePrompt);
  const [copiedIndex, setCopiedIndex] = React.useState<number | null>(null);

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: idx * 0.1 }}
      className="glass-panel overflow-hidden neon-border"
    >
      <div className="px-6 py-4 border-b border-slate-300 dark:border-white/10 flex items-center justify-between bg-slate-200/50 dark:bg-white/5">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 rounded-full bg-primary-500/20 flex items-center justify-center text-primary-500 font-mono text-[10px] font-bold">
            {idx + 1}
          </div>
          <h3 className="font-mono text-xs uppercase tracking-widest font-bold">Scene {idx + 1}</h3>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-[10px] font-mono text-white/30 italic truncate max-w-[200px]">
            "{scene.lyricsSnippet}"
          </span>
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Side: Image Generation */}
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-[10px] font-mono uppercase tracking-widest text-primary-500/50 flex items-center gap-2">
              <ImageIcon size={12} /> Text-to-Image Prompt
            </label>
            <textarea
              value={localPrompt}
              onChange={(e) => setLocalPrompt(e.target.value)}
              className="w-full bg-white/80 dark:bg-black/40 p-4 rounded-xl border border-slate-200 dark:border-white/5 font-mono text-xs text-primary-400 h-32 focus:outline-none focus:border-primary-500/50 transition-colors resize-none"
            />
          </div>

          <div className="flex gap-3">
            <button
              onClick={onGenerate}
              disabled={isGenerating}
              className="flex-1 flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-500 disabled:bg-primary-800 py-3 rounded-xl text-xs font-bold transition-all"
            >
              {isGenerating ? <RefreshCw size={14} className="animate-spin" /> : <Sparkles size={14} />}
              {scene.generatedImage ? 'Regenerate Image' : 'Generate Image'}
            </button>
            {scene.generatedImage && (
              <button
                onClick={onDownload}
                className="px-4 bg-slate-200/50 dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl hover:bg-white/10 transition-colors"
              >
                <Download size={16} />
              </button>
            )}
          </div>

          {scene.generatedImage && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative aspect-video rounded-xl overflow-hidden border border-primary-500/20"
            >
              <img src={scene.generatedImage} alt={`Scene ${idx + 1}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </motion.div>
          )}
        </div>

        {/* Right Side: Video Prompts */}
        <div className="space-y-4">
          <label className="text-[10px] font-mono uppercase tracking-widest text-blue-400/50 flex items-center gap-2">
            <Video size={12} /> Image-to-Video Prompts (Motion)
          </label>
          
          <div className="space-y-3">
            {scene.videoPrompts.map((vPrompt, vIdx) => (
              <div key={vIdx} className="group relative bg-white/80 dark:bg-black/40 p-4 rounded-xl border border-slate-200 dark:border-white/5 hover:border-blue-500/30 transition-all">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[9px] font-mono uppercase tracking-widest text-blue-500/50">Option {vIdx + 1}</span>
                  <button
                    onClick={() => handleCopy(vPrompt, vIdx)}
                    className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-blue-500/70 hover:text-blue-500"
                  >
                    {copiedIndex === vIdx ? <Check size={12} /> : <Copy size={12} />}
                  </button>
                </div>
                <p className="font-mono text-[11px] text-blue-100/70 leading-relaxed">
                  {vPrompt}
                </p>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/10">
            <p className="text-[10px] text-blue-200/40 italic leading-relaxed">
              Tip: Gunakan prompt di atas pada tools seperti Luma Dream Machine, Kling AI, atau Runway Gen-2 dengan mengunggah gambar hasil generate di sebelah kiri.
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

interface OutputSectionProps {
  outputs: {
    lyrics: string;
    translation: string;
    stylePrompts: string[];
    basePrompt: string;
    imagePrompt: string;
    seoMetadata: {
      titles: string[];
      description: string;
      tags: string;
      pinnedComment: string;
      shorts: {
        title: string;
        description: string;
        tags: string;
      };
    };
    generatedImageFull?: string;
    generatedImageClose?: string;
    generatedThumbnail?: string;
    textOverlayInstructions: string;
    characterDescription?: string;
    visualAssets: {
      scenes: {
        id: string;
        lyricsSnippet: string;
        imagePrompt: string;
        videoPrompts: string[];
        generatedImage?: string;
      }[];
    };
  };
  initialCharacterImage?: string;
  onRegenerateBaseImages: (newCharDesc?: string) => void;
  onGenerateFinalThumbnail: (prompt: string, type: 'full' | 'close', customImage?: string) => void;
  onGenerateSceneImage: (sceneId: string, prompt: string) => void;
  isGeneratingImage: boolean;
  channelName?: string;
  history: HistoryEntry[];
  onLoadHistory: (entry: HistoryEntry) => void;
  onDeleteHistory: (id: string) => void;
  onUpdateHistory: (id: string, newTitle: string) => void;
}

type TabId = 'lyrics' | 'style' | 'image' | 'visuals' | 'seo' | 'history';

export const OutputSection: React.FC<OutputSectionProps> = ({ 
  outputs, 
  initialCharacterImage,
  onRegenerateBaseImages, 
  onGenerateFinalThumbnail,
  onGenerateSceneImage,
  isGeneratingImage,
  channelName,
  history,
  onLoadHistory,
  onDeleteHistory,
  onUpdateHistory
}) => {
  const [activeTab, setActiveTab] = React.useState<TabId>('lyrics');
  const [editedLyrics, setEditedLyrics] = React.useState(outputs.lyrics);
  const [editedPrompt, setEditedPrompt] = React.useState(outputs.imagePrompt);
  const [editedCharDesc, setEditedCharDesc] = React.useState(outputs.characterDescription || '');
  const [selectedType, setSelectedType] = React.useState<'full' | 'close'>('full');
  const [customImage, setCustomImage] = React.useState<string | null>(initialCharacterImage || null);
  const [isDescribing, setIsDescribing] = React.useState(false);
  const [copiedIndex, setCopiedIndex] = React.useState<number | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // History State
  const [historySearchTerm, setHistorySearchTerm] = React.useState('');
  const [editingHistoryId, setEditingHistoryId] = React.useState<string | null>(null);
  const [editingHistoryTitle, setEditingHistoryTitle] = React.useState('');

  // Storyboard Viewer State
  const [visualViewMode, setVisualViewMode] = React.useState<'list' | 'storyboard'>('list');
  const [storyboardIndex, setStoryboardIndex] = React.useState(0);
  const [isPlayingStoryboard, setIsPlayingStoryboard] = React.useState(false);
  const [storyboardSpeed, setStoryboardSpeed] = React.useState(5); // autoplay speed in seconds

  // Audio Player & Real-Time wave visualizer State
  const [audioUrl, setAudioUrl] = React.useState<string | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const audioRef = React.useRef<HTMLAudioElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const animationFrameRef = React.useRef<number | null>(null);
  const audioContextRef = React.useRef<AudioContext | null>(null);
  const analyserRef = React.useRef<AnalyserNode | null>(null);
  const sourceRef = React.useRef<MediaElementAudioSourceNode | null>(null);

  // Autoplay Storyboard Timer UseEffect
  React.useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (isPlayingStoryboard && visualViewMode === 'storyboard') {
      timer = setInterval(() => {
        setStoryboardIndex(prev => {
          const totalScenes = outputs.visualAssets?.scenes?.length || 0;
          if (totalScenes <= 1) return 0;
          return prev >= totalScenes - 1 ? 0 : prev + 1;
        });
      }, storyboardSpeed * 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isPlayingStoryboard, visualViewMode, storyboardSpeed, outputs.visualAssets?.scenes?.length]);

  // Audio Visualizer Clean-Up
  React.useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, []);

  const handleAudioPlay = () => {
    if (!audioRef.current) return;
    
    // Resume or instantiate AudioContext on user interaction to abide by standard browser restrictions
    if (!audioContextRef.current) {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          
          const source = ctx.createMediaElementSource(audioRef.current);
          source.connect(analyser);
          analyser.connect(ctx.destination);
          
          audioContextRef.current = ctx;
          analyserRef.current = analyser;
          sourceRef.current = source;
        }
      } catch (err) {
        console.warn("Retrying/Skipping double media element attachment:", err);
      }
    } else if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
    
    startVisualizerLoop();
  };

  const startVisualizerLoop = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    
    const draw = () => {
      animationFrameRef.current = requestAnimationFrame(draw);
      
      const canvas = canvasRef.current;
      const analyser = analyserRef.current;
      if (!canvas || !analyser) return;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      // Handle high DPI display dynamically
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);
      
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      analyser.getByteFrequencyData(dataArray);
      
      // Gorgeous colored wave gradient
      const gradient = ctx.createLinearGradient(0, height, 0, 0);
      gradient.addColorStop(0, '#10b981'); // Primary Green
      gradient.addColorStop(0.5, '#3b82f6'); // Dynamic Blue
      gradient.addColorStop(1, '#a855f7'); // Violet Accent
      
      const barWidth = (width / bufferLength) * 1.6;
      let barHeight;
      let x = 0;
      
      for (let i = 0; i < bufferLength; i++) {
        // scale height to canvas bounds
        barHeight = (dataArray[i] / 255) * height * 0.9;
        
        // draw symmetrical relative wave
        const yTop = (height - barHeight) / 2;
        
        ctx.fillStyle = gradient;
        
        // draw stylized waveform capsules
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(x, yTop, barWidth - 1.5, barHeight, 3);
        } else {
          ctx.rect(x, yTop, barWidth - 1.5, barHeight);
        }
        ctx.fill();
        
        x += barWidth;
      }
    };
    
    draw();
  };

  const handleAudioPause = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
  };

  // Interactive Lyrics State
  const lyricsTextAreaRef = React.useRef<HTMLTextAreaElement>(null);
  const [lyricSelectionMode, setLyricSelectionMode] = React.useState<'keyboard' | 'interactive'>('interactive');
  const [startLineIdx, setStartLineIdx] = React.useState<number | null>(null);
  const [endLineIdx, setEndLineIdx] = React.useState<number | null>(null);
  const [showRemixModal, setShowRemixModal] = React.useState(false);
  const [remixSelection, setRemixSelection] = React.useState({start: 0, end: 0, text: ''});
  const [remixInstruction, setRemixInstruction] = React.useState('');
  const [isRemixing, setIsRemixing] = React.useState(false);

  const handleInteractiveLineClick = (idx: number) => {
    if (startLineIdx === null) {
      setStartLineIdx(idx);
      setEndLineIdx(idx);
    } else if (endLineIdx === startLineIdx) {
      if (idx === startLineIdx) {
        setStartLineIdx(null);
        setEndLineIdx(null);
      } else {
        const minVal = Math.min(startLineIdx, idx);
        const maxVal = Math.max(startLineIdx, idx);
        setStartLineIdx(minVal);
        setEndLineIdx(maxVal);
      }
    } else {
      setStartLineIdx(idx);
      setEndLineIdx(idx);
    }
  };

  const handleCheckSelection = () => {
    if (lyricSelectionMode === 'interactive') {
      if (startLineIdx !== null && endLineIdx !== null) {
        const lines = editedLyrics.split('\n');
        const minIdx = Math.min(startLineIdx, endLineIdx);
        const maxIdx = Math.max(startLineIdx, endLineIdx);
        const selectedText = lines.slice(minIdx, maxIdx + 1).join('\n');
        
        let startCharOffset = 0;
        for (let i = 0; i < minIdx; i++) {
          startCharOffset += lines[i].length + 1; // +1 for the newline character
        }
        let endCharOffset = startCharOffset;
        for (let i = minIdx; i <= maxIdx; i++) {
          endCharOffset += lines[i].length + (i === maxIdx ? 0 : 1);
        }

        setRemixSelection({
          start: startCharOffset,
          end: endCharOffset,
          text: selectedText
        });
        setShowRemixModal(true);
      } else {
        alert("Pilih minimal satu baris lirik terlebih dahulu dengan mengetuk/mengklik baris dalam daftar.");
      }
      return;
    }

    const textarea = lyricsTextAreaRef.current;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      if (start !== end && textarea.value) {
        setRemixSelection({
          start,
          end,
          text: textarea.value.substring(start, end)
        });
        setShowRemixModal(true);
      } else {
        alert("Pilih/highlight potongan lirik terlebih dahulu (menggunakan mouse) sebelum klik remix.");
      }
    }
  };

  const handleRemixLyrics = async () => {
    if (!remixInstruction) return;
    setIsRemixing(true);
    try {
      const newSnippet = await remixLyricSnippet(remixSelection.text, remixInstruction);
      const val = editedLyrics;
      const newVal = val.substring(0, remixSelection.start) + newSnippet + val.substring(remixSelection.end);
      setEditedLyrics(newVal);
      setRemixSelection({...remixSelection, text: newSnippet, end: remixSelection.start + newSnippet.length});
      setShowRemixModal(false);
      setRemixInstruction('');
      setStartLineIdx(null);
      setEndLineIdx(null);
    } catch (e) {
      console.error(e);
      alert("Gagal meremix potongan lirik. Coba lagi.");
    } finally {
      setIsRemixing(false);
    }
  };

  const [isEnhancing, setIsEnhancing] = React.useState(false);

  const handleEnhanceLyrics = async () => {
    setIsEnhancing(true);
    try {
      const style = outputs.stylePrompts[0] || 'Standard';
      const newLyrics = await enhanceLyricsWithTags(editedLyrics, style);
      setEditedLyrics(newLyrics);
    } catch (e) {
      console.error(e);
      alert("Gagal menambahkan meta-tag Suno. Coba lagi.");
    } finally {
      setIsEnhancing(false);
    }
  };

  React.useEffect(() => {
    setEditedPrompt(outputs.imagePrompt);
  }, [outputs.imagePrompt]);

  React.useEffect(() => {
    setEditedCharDesc(outputs.characterDescription || '');
  }, [outputs.characterDescription]);

  React.useEffect(() => {
    setEditedLyrics(outputs.lyrics);
  }, [outputs.lyrics]);

  const handleCopyStyle = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        setCustomImage(base64);
        setSelectedType('full'); 
        
        // Describe the image and update prompt
        setIsDescribing(true);
        try {
          const description = await describeImage(base64);
          const newPrompt = `${description} ${outputs.textOverlayInstructions}`;
          setEditedPrompt(newPrompt);
        } catch (err) {
          console.error("Failed to describe image:", err);
        } finally {
          setIsDescribing(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleExportProject = () => {
    const rawTitles = outputs.seoMetadata?.titles || [];
    const mainTitle = rawTitles[0] || outputs.lyrics.split('\n')[0] || 'Untitled-Song';
    const slugName = mainTitle.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
    
    const docString = `# ASSET PRODUKSI MUSIK & SEO YOUTUBE
## JUDUL LAGU: ${mainTitle}
**Tanggal Generate:** ${new Date().toLocaleString('id-ID')}
**Nama Channel:** ${channelName || 'Toner Label'}
**Tempo (BPM):** ${outputs.imagePrompt.includes('BPM') ? 'BPM Dikonfigurasi' : 'Manual / Sesuai Preset'}

---

## 1. LIRIK LAGU (Suno / AI Lyrics)
${editedLyrics}

---

## 2. TERJEMAHAN LIRIK (Jika Ada)
${outputs.translation || 'Tidak ada terjemahan.'}

---

## 3. PROMPT GAYA MUSIK (Suno Style Prompt Options)
${outputs.stylePrompts?.map((style, idx) => `### Opsi ${idx + 1}:\n${style}\n`).join('\n') || 'Tidak ada style prompt.'}

---

## 4. PROMPT GAMBAR THUMBNAIL (Text-to-Image)
**Prompt Utama:**
\`\`\`text
${editedPrompt}
\`\`\`
**Instruksi Tambahan Tulisan Overlay:**
> ${outputs.textOverlayInstructions || 'Tidak ada overlay.'}

---

## 5. SCENE STORYBOARD VISUAL (Daftar Aset Video Motion)
${outputs.visualAssets?.scenes?.map((scene, idx) => `### Scene ${idx + 1}
* **Cuplikan Lirik:** "${scene.lyricsSnippet}"
* **Prompt Gambar (Text-to-Image):** 
  \`\`\`text
  ${scene.imagePrompt}
  \`\`\`
* **Prompt Video Motion (Image-to-Video):**
${scene.videoPrompts?.map((v, vIdx) => `  ${vIdx + 1}. ${v}`).join('\n') || '  Tidak ada prompt video.'}
`).join('\n') || 'Tidak ada scene storyboard.'}

---

## 6. METADATA SEO YOUTUBE (Optimal Penelusuran)
### Rekomendasi Judul Video:
${rawTitles.map((t, idx) => `* **Opsi ${idx + 1}:** ${t}`).join('\n') || 'Tidak ada.'}

### Deskripsi Video:
\`\`\`text
${outputs.seoMetadata?.description || ''}
\`\`\`

### Tag Youtube (Kata Kunci):
\`\`\`text
${outputs.seoMetadata?.tags || ''}
\`\`\`

### Komentar Semat (Pinned Comment):
> ${outputs.seoMetadata?.pinnedComment || ''}

### YouTube Shorts:
* **Shorts Title:** ${outputs.seoMetadata?.shorts?.title || ''}
* **Shorts Description:** ${outputs.seoMetadata?.shorts?.description || ''}
* **Shorts Tags:** ${outputs.seoMetadata?.shorts?.tags || ''}

---
*Diekspor dari Aplikasi Musical Studio menggunakan Google AI Studio.*
`;

    const blob = new Blob([docString], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `PROYEK-STUDIO-${slugName}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const tabs = [
    { id: 'lyrics' as TabId, label: 'Lyrics', icon: <Music size={16} />, title: 'Output 1: Lirik Lagu Suno' },
    { id: 'style' as TabId, label: 'Style', icon: <Palette size={16} />, title: 'Output 2: Style Prompt Suno' },
    { id: 'image' as TabId, label: 'Thumbnail', icon: <ImageIcon size={16} />, title: 'Output 3: Prompt AI Image' },
    { id: 'visuals' as TabId, label: 'Visuals', icon: <Clapperboard size={16} />, title: 'Output 5: Visual Assets' },
    { id: 'seo' as TabId, label: 'SEO', icon: <Search size={16} />, title: 'Output 4: Metadata SEO YouTube' },
    { id: 'history' as TabId, label: 'History', icon: <History size={16} />, title: 'History & Pilihan Sebelumnya' },
  ];

  const handleDownloadImage = (url?: string, filename: string = 'image.png') => {
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}-${Date.now()}.png`;
    link.click();
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('audio/')) {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      const url = URL.createObjectURL(file);
      setAudioUrl(url);
    } else {
      alert('Mohon drop file audio (MP3/WAV).');
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'lyrics':
        return (
          <div className="space-y-6">
            {/* Editable Lyrics Card */}
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-panel overflow-hidden neon-border"
            >
              <div className="px-6 py-4 border-b border-slate-300 dark:border-white/10 flex items-center justify-between bg-slate-200/50 dark:bg-white/5">
                <div className="flex items-center gap-3">
                  <div className="text-primary-500"><Music size={16} /></div>
                  <h3 className="font-mono text-xs uppercase tracking-widest font-bold">Output 1: Lirik Lagu Suno (Editable)</h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleEnhanceLyrics}
                    disabled={isEnhancing}
                    className="p-2 bg-primary-500/10 border border-primary-500/20 hover:bg-primary-500/20 rounded-lg transition-colors flex items-center gap-2 text-xs font-mono text-primary-500 disabled:opacity-50"
                  >
                    {isEnhancing ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                    <span className="hidden sm:inline">Enhance Lirik (Suno Tags)</span>
                    <span className="sm:hidden">Enhance</span>
                  </button>
                  <button
                    onClick={handleCheckSelection}
                    className="p-2 bg-primary-500/10 border border-primary-500/20 hover:bg-primary-500/20 rounded-lg transition-colors flex items-center gap-2 text-xs font-mono text-primary-500"
                  >
                    <Wand2 size={14} />
                    <span className="hidden sm:inline">Remix Potongan</span>
                    <span className="sm:hidden">Remix</span>
                  </button>
                  <button
                    onClick={() => handleCopyStyle(editedLyrics, 0)}
                    className="p-2 hover:bg-white/10 rounded-lg transition-colors flex items-center gap-2 text-xs font-mono text-primary-500/70 hover:text-primary-500"
                  >
                    {copiedIndex === 0 ? <Check size={14} className="text-primary-500" /> : <Copy size={14} />}
                    {copiedIndex === 0 ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>
              <div className="p-6 relative space-y-4">
                {/* Mode Toggles */}
                <div className="flex bg-slate-200/60 dark:bg-black/35 p-1 rounded-xl border border-slate-300 dark:border-white/10 w-full sm:w-auto sm:inline-flex gap-1">
                  <button
                    onClick={() => { setLyricSelectionMode('interactive'); setStartLineIdx(null); setEndLineIdx(null); }}
                    className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-mono transition-all font-bold cursor-pointer ${
                      lyricSelectionMode === 'interactive' 
                        ? 'bg-primary-600 text-white shadow-lg' 
                        : 'text-slate-600 dark:text-white/40 hover:text-white/80'
                    }`}
                  >
                    <Sparkles size={14} /> Pilih Baris (Saran Mobile)
                  </button>
                  <button
                    onClick={() => setLyricSelectionMode('keyboard')}
                    className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-mono transition-all font-bold cursor-pointer ${
                      lyricSelectionMode === 'keyboard' 
                        ? 'bg-primary-600 text-white shadow-lg' 
                        : 'text-slate-600 dark:text-white/40 hover:text-white/80'
                    }`}
                  >
                    <Edit2 size={14} /> Edit & Tulis Teks Manual
                  </button>
                </div>

                <AnimatePresence>
                  {showRemixModal && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="absolute z-10 top-16 left-6 right-6 bg-white/95 dark:bg-[#0E0E0E]/95 p-5 border border-primary-500/50 shadow-2xl shadow-primary-500/30 rounded-xl mb-4 space-y-4 backdrop-blur-md"
                    >
                      <div className="flex justify-between items-center text-[10px] text-slate-600 dark:text-white/50 uppercase font-mono tracking-widest border-b border-slate-300 dark:border-white/10 pb-2">
                        <span className="flex items-center gap-2"><Wand2 size={12}/> Remix Lirik Terpilih</span>
                        <button onClick={() => setShowRemixModal(false)} className="hover:text-white cursor-pointer"><X size={14}/></button>
                      </div>
                      <p className="text-primary-600 dark:text-primary-300 font-mono text-sm italic py-2 border-l-2 border-primary-500/50 pl-3 line-clamp-3">
                        {remixSelection.text}
                      </p>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <input 
                          type="text" 
                          value={remixInstruction}
                          onChange={(e) => setRemixInstruction(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleRemixLyrics()}
                          placeholder="Pilih arah perubahan. Contoh: Buat lirik lebih sedih, Ganti bahasa santai..."
                          className="flex-1 bg-slate-100 dark:bg-black/60 border border-primary-500/30 rounded-lg px-4 py-2.5 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-primary-500 transition-colors"
                        />
                        <button 
                          onClick={handleRemixLyrics}
                          disabled={isRemixing || !remixInstruction}
                          className="bg-primary-600 hover:bg-primary-500 disabled:opacity-50 text-white rounded-lg px-6 py-2.5 text-xs font-bold transition-colors flex items-center justify-center gap-2 uppercase tracking-widest cursor-pointer"
                        >
                          {isRemixing ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />} 
                          Remix
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
 
                {lyricSelectionMode === 'interactive' ? (
                  <div className="space-y-4">
                    {/* Interactive Selector Help & Count Indicator */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-primary-500/5 border border-primary-500/10 p-4 rounded-xl text-xs font-mono">
                      <div className="flex items-start gap-2.5 text-primary-600 dark:text-primary-400">
                        <Sparkles size={16} className="mt-0.5 shrink-0" />
                        <div>
                          <p className="font-bold text-slate-800 dark:text-slate-200">Mode Pemilih Lirik Interaktif</p>
                          <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5 leading-relaxed">
                            Ketuk baris awal lalu baris akhir untuk menyeleksi sekelompok baris secara otomatis. Tanpa popup keyboard, magnifier, atau dragging bawaan HP!
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                        {startLineIdx !== null && endLineIdx !== null ? (
                          <>
                            <button
                              onClick={() => { setStartLineIdx(null); setEndLineIdx(null); }}
                              className="flex-1 sm:flex-none text-center px-3 py-2 border border-slate-300 dark:border-white/10 hover:bg-white/5 rounded-lg text-slate-500 dark:text-white/60 transition-colors cursor-pointer text-xs"
                            >
                              Batal
                            </button>
                            <button
                              onClick={handleCheckSelection}
                              className="flex-1 sm:flex-none text-center px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer text-xs"
                            >
                              <Wand2 size={12} /> Remix ({Math.max(startLineIdx, endLineIdx) - Math.min(startLineIdx, endLineIdx) + 1} Baris)
                            </button>
                          </>
                        ) : (
                          <span className="text-[10px] text-slate-400 dark:text-white/30 italic w-full text-center sm:text-right">Ketuk baris lirik di bawah untuk mulai</span>
                        )}
                      </div>
                    </div>

                    {/* The Interactive List */}
                    <div className="w-full bg-white/80 dark:bg-black/40 p-2 sm:p-4 rounded-xl border border-slate-200 dark:border-white/5 min-h-[400px] max-h-[600px] overflow-y-auto custom-scrollbar space-y-1">
                      {editedLyrics.split('\n').map((line, idx) => {
                        const isSelected = startLineIdx !== null && endLineIdx !== null && idx >= Math.min(startLineIdx, endLineIdx) && idx <= Math.max(startLineIdx, endLineIdx);
                        const isStart = idx === startLineIdx;
                        const isEnd = idx === endLineIdx;
                        const isEdge = isStart || isEnd;
                        
                        return (
                          <div
                            key={idx}
                            onClick={() => handleInteractiveLineClick(idx)}
                            className={`px-4 py-2.5 rounded-lg cursor-pointer font-mono text-xs sm:text-sm border transition-all flex items-start gap-4 select-none ${
                              isSelected 
                                ? 'bg-primary-500/10 text-slate-900 dark:text-white border-primary-500/40 shadow-[0_0_10px_rgba(16,185,129,0.05)]' 
                                : 'bg-transparent text-slate-700 dark:text-primary-50/70 border-transparent hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            <span className="text-[10px] text-slate-400 dark:text-white/20 font-mono w-6 text-right select-none mt-0.5">{idx + 1}</span>
                            <span className="flex-1 break-words">{line || <span className="opacity-25 italic text-slate-400 dark:text-white/10">(Baris kosong)</span>}</span>
                            {isSelected && isEdge && (
                              <span className={`text-[9px] uppercase font-mono px-1.5 py-0.5 rounded leading-none select-none font-bold ${
                                isStart && isEnd 
                                  ? 'bg-primary-500 text-white' 
                                  : isStart 
                                    ? 'bg-primary-600 text-white' 
                                    : 'bg-primary-700 text-white'
                              }`}>
                                {isStart && isEnd ? 'Target/Range' : isStart ? 'Mulai' : 'Akhir'}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <textarea
                    ref={lyricsTextAreaRef}
                    value={editedLyrics}
                    onChange={(e) => setEditedLyrics(e.target.value)}
                    className="w-full bg-white/80 dark:bg-black/40 p-6 rounded-xl border border-slate-200 dark:border-white/5 font-mono text-base text-slate-900 dark:text-primary-50/90 leading-loose whitespace-pre-wrap focus:outline-none focus:border-primary-500/50 transition-colors min-h-[400px] resize-y custom-scrollbar"
                    placeholder="Edit lirik di sini..."
                    style={{ letterSpacing: '0.02em' }}
                  />
                )}
              </div>
            </motion.div>

            {/* Translation Card */}
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="glass-panel overflow-hidden border-slate-200 dark:border-white/5"
            >
              <div className="px-6 py-4 border-b border-slate-200 dark:border-white/5 flex items-center justify-between bg-slate-200/50 dark:bg-white/5">
                <div className="flex items-center gap-3">
                  <div className="text-primary-500/50"><Languages size={16} /></div>
                  <h3 className="font-mono text-xs uppercase tracking-widest font-bold text-slate-500 dark:text-white/40">Terjemahan Bahasa Indonesia</h3>
                </div>
                <button
                  onClick={() => handleCopyStyle(outputs.translation, 1)}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors flex items-center gap-2 text-xs font-mono text-white/30 hover:text-white/60"
                >
                  {copiedIndex === 1 ? <Check size={14} /> : <Copy size={14} />}
                  {copiedIndex === 1 ? 'Copied!' : 'Copy Translation'}
                </button>
              </div>
              <div className="p-6 bg-black/20">
                <div className="text-sm text-slate-600 dark:text-white/50 leading-loose whitespace-pre-wrap font-mono italic">
                  {outputs.translation}
                </div>
              </div>
            </motion.div>
          </div>
        );
      case 'style':
        return (
          <div className="space-y-6">
            <div className="glass-panel p-6 neon-border bg-slate-200/50 dark:bg-white/5">
              <div className="flex items-center gap-3 mb-6">
                <div className="text-primary-500"><Palette size={20} /></div>
                <h3 className="font-mono text-xs uppercase tracking-widest font-bold">Pilih Variasi Style Suno</h3>
              </div>
              
              <div className="grid grid-cols-1 gap-4">
                {outputs.stylePrompts.map((style, idx) => (
                  <motion.div 
                    key={idx}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="group relative bg-white/80 dark:bg-black/40 p-4 rounded-xl border border-slate-200 dark:border-white/5 hover:border-primary-500/30 transition-all"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-primary-500/50">
                        Variasi {idx + 1}: {idx === 0 ? 'Standard' : idx === 1 ? 'Experimental' : 'Intense'}
                      </span>
                      <button
                        onClick={() => handleCopyStyle(style, idx)}
                        className="p-1.5 hover:bg-white/10 rounded-lg transition-colors flex items-center gap-2 text-[10px] font-mono text-primary-500/70 hover:text-primary-500"
                      >
                        {copiedIndex === idx ? <Check size={12} className="text-primary-500" /> : <Copy size={12} />}
                        {copiedIndex === idx ? 'Copied!' : 'Copy Style'}
                      </button>
                    </div>
                    <p className="font-mono text-sm text-primary-400 break-words pr-12">
                      {style}
                    </p>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        );
      case 'image':
        return (
          <div className="space-y-6">
            {/* Base Images Section */}
            <div className="glass-panel p-6 neon-border space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <h3 className="font-mono text-xs uppercase tracking-widest font-bold text-primary-500">1. Refine Karakter & Pilih Gambar Dasar</h3>
                  <p className="text-[10px] text-slate-500 dark:text-white/40">Edit deskripsi karakter di bawah ini, lalu klik Regenerate untuk melihat versi baru.</p>
                </div>
              </div>

              {/* Character Description Input */}
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-slate-500 dark:text-white/40">
                  <User size={12} /> Deskripsi Karakter (Prompt Visual)
                </label>
                <div className="flex gap-3">
                  <textarea
                    value={editedCharDesc}
                    onChange={(e) => setEditedCharDesc(e.target.value)}
                    className="flex-1 bg-white/80 dark:bg-black/40 p-3 rounded-xl border border-slate-300 dark:border-white/10 font-mono text-xs text-primary-400 h-20 focus:outline-none focus:border-primary-500/50 transition-colors resize-none"
                    placeholder="Contoh: Wanita berhijab biru, senyum tipis, latar pantai"
                  />
                  <button
                    onClick={() => onRegenerateBaseImages(editedCharDesc)}
                    disabled={isGeneratingImage}
                    className="px-6 bg-primary-500/10 border border-primary-500/30 text-primary-500 rounded-xl hover:bg-primary-500/20 transition-all flex flex-col items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <RefreshCw size={16} className={isGeneratingImage ? 'animate-spin' : ''} />
                    <span className="text-[9px] font-mono uppercase tracking-widest">Regenerate</span>
                  </button>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Full Body Version */}
                <div className="space-y-3">
                  <div 
                    onClick={() => { setSelectedType('full'); setCustomImage(null); }}
                    className={`relative aspect-video rounded-xl overflow-hidden border-2 transition-all cursor-pointer group ${
                      selectedType === 'full' && !customImage ? 'border-primary-500 shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'border-slate-300 dark:border-white/10 hover:border-white/30'
                    }`}
                  >
                    {outputs.generatedImageFull ? (
                      <>
                        <img src={outputs.generatedImageFull} alt="Full Body" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <div className={`absolute top-2 right-2 p-1.5 rounded-full ${selectedType === 'full' && !customImage ? 'bg-primary-500 text-white' : 'bg-slate-100 dark:bg-black/60 text-slate-500 dark:text-white/40'}`}>
                          <Check size={12} />
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center justify-center h-full text-white/10 italic text-xs">Generating...</div>
                    )}
                  </div>
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-slate-600 dark:text-white/60">Full Body Shot</span>
                    {outputs.generatedImageFull && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleDownloadImage(outputs.generatedImageFull, 'base-full'); }}
                        className="text-slate-500 dark:text-white/40 hover:text-primary-500 transition-colors"
                      >
                        <Download size={14} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Close Up Version */}
                <div className="space-y-3">
                  <div 
                    onClick={() => { setSelectedType('close'); setCustomImage(null); }}
                    className={`relative aspect-video rounded-xl overflow-hidden border-2 transition-all cursor-pointer group ${
                      selectedType === 'close' && !customImage ? 'border-primary-500 shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'border-slate-300 dark:border-white/10 hover:border-white/30'
                    }`}
                  >
                    {outputs.generatedImageClose ? (
                      <>
                        <img src={outputs.generatedImageClose} alt="Close Up" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <div className={`absolute top-2 right-2 p-1.5 rounded-full ${selectedType === 'close' && !customImage ? 'bg-primary-500 text-white' : 'bg-slate-100 dark:bg-black/60 text-slate-500 dark:text-white/40'}`}>
                          <Check size={12} />
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center justify-center h-full text-white/10 italic text-xs">Generating...</div>
                    )}
                  </div>
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-slate-600 dark:text-white/60">Close Up Portrait</span>
                    {outputs.generatedImageClose && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleDownloadImage(outputs.generatedImageClose, 'base-close'); }}
                        className="text-slate-500 dark:text-white/40 hover:text-primary-500 transition-colors"
                      >
                        <Download size={14} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Custom Upload Version */}
                <div className="space-y-3">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                  />
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className={`relative aspect-video rounded-xl overflow-hidden border-2 border-dashed transition-all cursor-pointer group flex flex-col items-center justify-center gap-2 ${
                      customImage ? 'border-primary-500 border-solid shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'border-slate-300 dark:border-white/10 hover:border-white/30 bg-slate-200/50 dark:bg-white/5'
                    }`}
                  >
                    {customImage ? (
                      <>
                        <img src={customImage} alt="Custom Upload" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <div className="absolute inset-0 bg-white/80 dark:bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-900 dark:text-white">Ganti Gambar</span>
                        </div>
                        <div className={`absolute top-2 right-2 p-1.5 rounded-full ${isDescribing ? 'bg-blue-500' : 'bg-primary-500'} text-white`}>
                          {isDescribing ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="p-3 rounded-full bg-slate-200/50 dark:bg-white/5 text-slate-500 dark:text-white/40 group-hover:text-primary-500 transition-colors">
                          <Download size={20} className="rotate-180" />
                        </div>
                        <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500 dark:text-white/40 group-hover:text-white/60">Upload Custom</span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-slate-600 dark:text-white/60">Custom Reference</span>
                    {customImage && (
                      <button 
                        onClick={() => setCustomImage(null)}
                        className="text-slate-500 dark:text-white/40 hover:text-red-500 transition-colors"
                      >
                        <RefreshCw size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Prompt Editor Section */}
            <OutputCard 
              key="image-prompt" 
              title="2. Edit Image Prompt (With Text Instructions)" 
              content={editedPrompt} 
              icon={<Palette size={16} />} 
              extra={
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <textarea
                      value={editedPrompt}
                      onChange={(e) => setEditedPrompt(e.target.value)}
                      className="w-full bg-white/80 dark:bg-black/40 p-4 rounded-xl border border-slate-300 dark:border-white/10 font-mono text-sm text-primary-400 h-48 focus:outline-none focus:border-primary-500/50 transition-colors resize-none"
                      placeholder="Edit your image prompt here..."
                    />
                  </div>
                  
                  <div className="flex gap-4">
                    <button
                      onClick={() => { setEditedPrompt(outputs.imagePrompt); setCustomImage(null); setSelectedType('full'); }}
                      className="px-6 py-4 rounded-xl border border-slate-300 dark:border-white/10 text-xs font-mono uppercase tracking-widest hover:bg-white/5 transition-colors"
                    >
                      Reset AI Prompt
                    </button>
                    <button
                      onClick={() => onGenerateFinalThumbnail(editedPrompt, selectedType, customImage || undefined)}
                      disabled={isGeneratingImage || isDescribing}
                      className="flex-1 flex items-center justify-center gap-3 bg-primary-600 hover:bg-primary-500 disabled:bg-primary-800 disabled:cursor-not-allowed text-white font-bold py-4 rounded-xl transition-all group"
                    >
                      {isGeneratingImage ? (
                        <RefreshCw size={18} className="animate-spin" />
                      ) : (
                        <>
                          {customImage ? 'Generate Final (Using Custom Image)' : `Generate Final Thumbnail (${selectedType === 'full' ? 'Full Body' : 'Close Up'})`}
                          <ImageIcon size={18} className="group-hover:scale-110 transition-transform" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              }
            />

            {/* Final Thumbnail Result */}
            <AnimatePresence>
              {outputs.generatedThumbnail && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="glass-panel p-6 neon-border space-y-8"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-mono text-xs uppercase tracking-widest font-bold text-primary-500">3. Hasil Thumbnail Final & Preview CTR</h3>
                      <p className="text-[10px] text-slate-500 dark:text-white/40 mt-1">Mockup tampilan YouTube (desktop) untuk menilai Click-Through Rate.</p>
                    </div>
                    <button
                      onClick={() => handleDownloadImage(outputs.generatedThumbnail, 'final-thumbnail')}
                      className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-primary-500/50 hover:text-primary-500 transition-colors"
                    >
                      <Download size={12} />
                      Download Final
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                    {/* The Full Size Image */}
                    <div className="relative aspect-video rounded-2xl overflow-hidden border border-primary-500/30 bg-white/80 dark:bg-black/40 shadow-2xl shadow-primary-500/10">
                      <img 
                        src={outputs.generatedThumbnail} 
                        alt="Final Thumbnail" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    
                    {/* The YouTube Mockup */}
                    <div className="flex items-center justify-center bg-white/80 dark:bg-black/40 rounded-2xl p-6 border border-slate-200 dark:border-white/5">
                      <YouTubePreview 
                        thumbnail={outputs.generatedThumbnail} 
                        title={outputs.seoMetadata.titles[0] || 'Official Music Video'} 
                        channelName={channelName || 'Music Label'} 
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      case 'visuals':
        return (
          <div className="space-y-8">
            <div className="glass-panel p-6 neon-border bg-slate-200/50 dark:bg-white/5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="font-mono text-xs uppercase tracking-widest font-bold text-primary-500">Visual Assets ({outputs.visualAssets?.scenes?.length || 0} Scenes)</h3>
                  <p className="text-[10px] text-slate-500 dark:text-white/40">Prompt gambar dan video berdasarkan alur lirik lagu untuk produksi MV.</p>
                </div>
                
                {/* View Mode Toggle Button */}
                <div className="p-1 bg-slate-200/60 dark:bg-black/35 rounded-xl border border-slate-300 dark:border-white/10 flex gap-1 self-start sm:self-center shrink-0">
                  <button
                    onClick={() => setVisualViewMode('list')}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-mono uppercase tracking-widest font-bold transition-all cursor-pointer ${
                      visualViewMode === 'list' 
                        ? 'bg-primary-600 text-white shadow-md shadow-primary-500/10' 
                        : 'text-slate-500 dark:text-white/40 hover:text-white/80'
                    }`}
                  >
                    Daftar List
                  </button>
                  <button
                    onClick={() => setVisualViewMode('storyboard')}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-mono uppercase tracking-widest font-bold transition-all cursor-pointer ${
                      visualViewMode === 'storyboard' 
                        ? 'bg-primary-600 text-white shadow-md shadow-primary-500/10' 
                        : 'text-slate-500 dark:text-white/40 hover:text-white/80'
                    }`}
                  >
                    📺 Storyboard Player
                  </button>
                </div>
              </div>
              
              <div className="p-4 bg-white/80 dark:bg-black/40 rounded-xl border border-slate-200 dark:border-white/5 space-y-3">
                <div className="flex items-center gap-2 text-[9px] font-mono uppercase tracking-widest text-primary-500/50">
                  <User size={10} /> Consistency Reference
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-[8px] font-mono uppercase text-white/20">Character</span>
                    <p className="text-[10px] text-slate-600 dark:text-white/60 line-clamp-2 italic">"{outputs.characterDescription || 'Sesuai target audience'}"</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[8px] font-mono uppercase text-white/20">Main Location</span>
                    <p className="text-[10px] text-slate-600 dark:text-white/60 line-clamp-2 italic">"{outputs.imagePrompt.split('mimicking a')[0].split('features')[1]?.trim() || 'Sesuai input awal'}"</p>
                  </div>
                </div>
              </div>
            </div>

            {visualViewMode === 'storyboard' ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-panel p-6 neon-border bg-slate-200/50 dark:bg-[#0c0c0d] space-y-6 flex flex-col items-center"
              >
                {/* Cinema Display Stage */}
                <div className="w-full max-w-4xl relative aspect-video rounded-2xl overflow-hidden bg-black/90 border border-slate-300 dark:border-white/10 group flex flex-col justify-end">
                  
                  {/* Scene Image Frame */}
                  {outputs.visualAssets?.scenes?.[storyboardIndex]?.generatedImage ? (
                    <img 
                      src={outputs.visualAssets.scenes[storyboardIndex].generatedImage} 
                      alt={`Storyboard scene ${storyboardIndex + 1}`} 
                      className="w-full h-full object-cover absolute inset-0 select-none pointer-events-none"
                    />
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-zinc-900/80 text-zinc-400">
                      <ImageIcon size={48} className="text-zinc-500 opacity-40 mb-4 animate-pulse" />
                      <p className="text-sm font-mono uppercase tracking-wider text-primary-400">Gambar Belum Dibuat</p>
                      <p className="text-xs text-slate-500/80 max-w-lg mt-1 font-mono italic">
                        "{outputs.visualAssets?.scenes?.[storyboardIndex]?.imagePrompt}"
                      </p>
                      <button
                        onClick={() => onGenerateSceneImage(outputs.visualAssets.scenes[storyboardIndex].id, outputs.visualAssets.scenes[storyboardIndex].imagePrompt)}
                        disabled={isGeneratingImage}
                        className="mt-6 px-4 py-2.5 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer"
                      >
                        {isGeneratingImage ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                        Generate Gambar Scene Ini
                      </button>
                    </div>
                  )}

                  {/* Top Indicators Overlay */}
                  <div className="absolute top-4 left-4 z-10 px-3 py-1.5 rounded-lg bg-black/75 backdrop-blur-md border border-white/10 flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-white">
                    <span className="w-2 h-2 rounded-full bg-primary-500 animate-ping" />
                    <span>DRAFT MV STORYBOARD: SCENE {storyboardIndex + 1} OF {outputs.visualAssets?.scenes?.length || 0}</span>
                  </div>

                  {/* Lyrics Overlay Subtitles at the bottom */}
                  <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black via-black/75 to-transparent p-6 text-center select-none pt-20">
                    <p className="text-lg md:text-2xl font-serif italic text-white drop-shadow-[0_4px_8px_rgba(0,0,0,0.95)] px-4 leading-normal font-semibold">
                      "{outputs.visualAssets?.scenes?.[storyboardIndex]?.lyricsSnippet}"
                    </p>
                    <p className="text-[10px] md:text-xs text-slate-300 font-mono tracking-wide mt-2 block opacity-70 truncate max-w-2xl mx-auto">
                      Kamera Pitch: {outputs.visualAssets?.scenes?.[storyboardIndex]?.imagePrompt}
                    </p>
                  </div>
                </div>

                {/* Control Panel Bar */}
                <div className="w-full max-w-4xl flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl bg-slate-100 dark:bg-black/30 border border-slate-200 dark:border-white/5">
                  <div className="flex items-center gap-3 w-full sm:w-auto justify-center sm:justify-start">
                    <button
                      onClick={() => {
                        const total = outputs.visualAssets?.scenes?.length || 0;
                        setStoryboardIndex(prev => prev === 0 ? total - 1 : prev - 1);
                      }}
                      className="p-2 px-3 bg-slate-200 dark:bg-white/5 hover:bg-white/10 border border-slate-300 dark:border-white/10 rounded-lg text-slate-700 dark:text-white transition-colors cursor-pointer text-xs font-mono uppercase tracking-wider"
                      title="Sebelumnya"
                    >
                      Sebelumnya
                    </button>
                    <button
                      onClick={() => setIsPlayingStoryboard(prev => !prev)}
                      className={`px-5 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 ${
                        isPlayingStoryboard 
                          ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-500/20' 
                          : 'bg-primary-600 hover:bg-primary-500 text-white shadow-lg shadow-primary-500/20'
                      }`}
                    >
                      {isPlayingStoryboard ? '⏸ PAUSE AUTOPLAY' : '▶ PLAY AUTOPLAY'}
                    </button>
                    <button
                      onClick={() => {
                        const total = outputs.visualAssets?.scenes?.length || 0;
                        setStoryboardIndex(prev => prev === total - 1 ? 0 : prev + 1);
                      }}
                      className="p-2 px-3 bg-slate-200 dark:bg-white/5 hover:bg-white/10 border border-slate-300 dark:border-white/10 rounded-lg text-slate-700 dark:text-white transition-colors cursor-pointer text-xs font-mono uppercase tracking-wider"
                      title="Berikutnya"
                    >
                      Berikutnya
                    </button>
                  </div>

                  {/* Inline Speed Selector config */}
                  <div className="flex items-center gap-3 font-mono text-[10px] w-full sm:w-auto justify-center sm:justify-end">
                    <span className="text-slate-500 dark:text-white/40 uppercase">Durasi Auto:</span>
                    <select
                      value={storyboardSpeed}
                      onChange={(e) => setStoryboardSpeed(parseInt(e.target.value))}
                      className="bg-white/80 dark:bg-[#111] border border-slate-300 dark:border-white/10 px-2 py-1.5 rounded-md text-xs focus:outline-none text-slate-700 dark:text-white"
                    >
                      <option value="3">3 Detik</option>
                      <option value="5">5 Detik</option>
                      <option value="8">8 Detik</option>
                      <option value="12">12 Detik</option>
                    </select>
                  </div>
                </div>

                {/* Grid Bullet Indicator bar */}
                <div className="flex flex-wrap justify-center gap-2 max-w-xl">
                  {outputs.visualAssets?.scenes?.map((scene, i) => (
                    <button
                      key={scene.id}
                      onClick={() => setStoryboardIndex(i)}
                      className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                        storyboardIndex === i 
                          ? 'w-8 bg-primary-500' 
                          : 'w-2.5 bg-slate-400 dark:bg-white/15 hover:bg-white/30'
                      }`}
                      title={`Scene ${i + 1}`}
                    />
                  ))}
                </div>

                {/* Sub-Card Details block */}
                <div className="w-full max-w-4xl p-5 bg-white/40 dark:bg-black/25 border border-slate-200 dark:border-white/5 rounded-xl space-y-4 text-left">
                  <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#a855f7]">
                    <Video size={14} /> Motion Prompts For This Scene
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {outputs.visualAssets?.scenes?.[storyboardIndex]?.videoPrompts?.map((vPrompt, vIdx) => (
                      <div key={vIdx} className="p-3 bg-slate-900/30 rounded-lg border border-slate-300 dark:border-white/5">
                        <span className="text-[8px] font-mono uppercase text-white/30 block mb-1">Video Prompts Option {vIdx + 1}</span>
                        <p className="text-[11px] font-mono text-slate-300 italic">"{vPrompt}"</p>
                      </div>
                    )) || <div className="text-xs text-white/30 font-mono italic">No video prompts generated.</div>}
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="grid grid-cols-1 gap-8">
                {outputs.visualAssets.scenes.map((scene, idx) => (
                  <SceneCard 
                    key={scene.id} 
                    scene={scene} 
                    idx={idx} 
                    onGenerate={() => onGenerateSceneImage(scene.id, scene.imagePrompt)}
                    isGenerating={isGeneratingImage}
                    onDownload={() => handleDownloadImage(scene.generatedImage, `scene-${idx + 1}`)}
                    onUpdatePrompt={(newPrompt) => {}}
                  />
                ))}
              </div>
            )}
          </div>
        );
      case 'seo':
        const seo = outputs.seoMetadata;
        return (
          <div className="space-y-6">
            <div className="glass-panel p-6 neon-border bg-slate-200/50 dark:bg-white/5 space-y-8">
              {/* Titles Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="text-primary-500"><Search size={18} /></div>
                  <h3 className="font-mono text-xs uppercase tracking-widest font-bold">Pilihan Judul Video</h3>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {seo.titles.map((title, idx) => (
                    <div key={idx} className="flex items-center gap-3 bg-white/80 dark:bg-black/40 p-3 rounded-xl border border-slate-200 dark:border-white/5 group">
                      <span className="flex-1 text-sm text-white/80">{title}</span>
                      <button
                        onClick={() => handleCopyStyle(title, 100 + idx)}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors text-primary-500/70 hover:text-primary-500"
                      >
                        {copiedIndex === 100 + idx ? <Check size={14} /> : <Copy size={14} />}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Description Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="text-primary-500"><Search size={18} /></div>
                    <h3 className="font-mono text-xs uppercase tracking-widest font-bold">Deskripsi Video</h3>
                  </div>
                  <button
                    onClick={() => handleCopyStyle(seo.description, 200)}
                    className="flex items-center gap-2 px-3 py-1.5 bg-primary-500/10 border border-primary-500/20 rounded-lg text-[10px] font-mono uppercase tracking-widest text-primary-500 hover:bg-primary-500/20 transition-all"
                  >
                    {copiedIndex === 200 ? <Check size={12} /> : <Copy size={12} />}
                    {copiedIndex === 200 ? 'Copied!' : 'Copy Description'}
                  </button>
                </div>
                <div className="bg-white/80 dark:bg-black/40 p-4 rounded-xl border border-slate-200 dark:border-white/5 max-h-60 overflow-y-auto custom-scrollbar">
                  <p className="text-xs text-slate-600 dark:text-white/60 whitespace-pre-wrap leading-relaxed">{seo.description}</p>
                </div>
              </div>

              {/* Tags & Pinned Comment */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-mono text-[10px] uppercase tracking-widest font-bold text-slate-500 dark:text-white/40">Tags (Keywords)</h3>
                    <button onClick={() => handleCopyStyle(seo.tags, 300)} className="text-primary-500/50 hover:text-primary-500 transition-colors">
                      {copiedIndex === 300 ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                  <div className="bg-white/80 dark:bg-black/40 p-3 rounded-xl border border-slate-200 dark:border-white/5 text-[10px] text-primary-500/70 font-mono break-words">
                    {seo.tags}
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-mono text-[10px] uppercase tracking-widest font-bold text-slate-500 dark:text-white/40">Pin Komen</h3>
                    <button onClick={() => handleCopyStyle(seo.pinnedComment, 400)} className="text-primary-500/50 hover:text-primary-500 transition-colors">
                      {copiedIndex === 400 ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                  <div className="bg-white/80 dark:bg-black/40 p-3 rounded-xl border border-slate-200 dark:border-white/5 text-[10px] text-slate-600 dark:text-white/60 italic">
                    "{seo.pinnedComment}"
                  </div>
                </div>
              </div>

              {/* Shorts Section */}
              <div className="pt-6 border-t border-slate-200 dark:border-white/5 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="text-red-500"><Radio size={18} /></div>
                  <h3 className="font-mono text-xs uppercase tracking-widest font-bold">YouTube Shorts Metadata</h3>
                </div>
                <div className="bg-red-500/5 border border-red-500/10 rounded-2xl p-4 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1">
                      <span className="text-[9px] font-mono uppercase text-red-500/50 block mb-1">Shorts Title</span>
                      <p className="text-xs text-white/80">{seo.shorts.title}</p>
                    </div>
                    <button onClick={() => handleCopyStyle(seo.shorts.title, 500)} className="text-red-500/50 hover:text-red-500 transition-colors">
                      {copiedIndex === 500 ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1">
                      <span className="text-[9px] font-mono uppercase text-red-500/50 block mb-1">Shorts Description</span>
                      <p className="text-[10px] text-slate-500 dark:text-white/40 line-clamp-2">{seo.shorts.description}</p>
                    </div>
                    <button onClick={() => handleCopyStyle(seo.shorts.description, 600)} className="text-red-500/50 hover:text-red-500 transition-colors">
                      {copiedIndex === 600 ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      case 'history': {
        const filteredHistory = history.filter(entry => {
          const search = historySearchTerm.toLowerCase();
          return (entry.inputs.songTitle?.toLowerCase().includes(search) || 
                 entry.inputs.storyTheme?.toLowerCase().includes(search));
        });

        return (
          <div className="space-y-6">
            <div className="glass-panel p-6 neon-border bg-slate-200/50 dark:bg-white/5 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="text-primary-500"><History size={18} /></div>
                  <h3 className="font-mono text-xs uppercase tracking-widest font-bold">Generation History</h3>
                </div>
                <div className="relative w-full sm:w-64">
                  <input
                    type="text"
                    placeholder="Search history..."
                    value={historySearchTerm}
                    onChange={(e) => setHistorySearchTerm(e.target.value)}
                    className="w-full bg-white/80 dark:bg-black/40 border border-slate-200 dark:border-white/5 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-white/30 focus:outline-none focus:border-primary-500/50 transition-colors"
                  />
                  <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-white/30" />
                </div>
              </div>
              
              {filteredHistory && filteredHistory.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredHistory.map((entry) => (
                    <div key={entry.id} className="bg-white/80 dark:bg-black/40 p-4 rounded-xl border border-slate-200 dark:border-white/5 relative group hover:border-primary-500/50 transition-colors flex flex-col h-full">
                      <div className="flex items-start justify-between mb-2">
                        <div className="text-[10px] text-slate-500 dark:text-white/40 font-mono">
                          {new Date(entry.timestamp).toLocaleString()}
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setEditingHistoryId(entry.id);
                              setEditingHistoryTitle(entry.inputs.songTitle || '');
                            }}
                            className="p-1.5 text-slate-400 hover:text-primary-500 hover:bg-primary-500/10 rounded-md transition-colors"
                            title="Rename"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            onClick={() => onDeleteHistory(entry.id)}
                            className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-500/10 rounded-md transition-colors"
                            title="Delete"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      </div>
                      
                      {editingHistoryId === entry.id ? (
                        <div className="mb-2 flex items-center gap-2">
                          <input
                            type="text"
                            value={editingHistoryTitle}
                            onChange={(e) => setEditingHistoryTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                onUpdateHistory(entry.id, editingHistoryTitle);
                                setEditingHistoryId(null);
                              }
                            }}
                            autoFocus
                            className="flex-1 bg-slate-100 dark:bg-black/60 border border-primary-500/30 rounded-lg px-2 py-1 text-sm font-bold text-slate-900 dark:text-white focus:outline-none"
                          />
                          <button 
                            onClick={() => {
                              onUpdateHistory(entry.id, editingHistoryTitle);
                              setEditingHistoryId(null);
                            }}
                            className="p-1.5 bg-primary-500/10 text-primary-500 rounded-md hover:bg-primary-500 hover:text-white transition-colors"
                          >
                            <Check size={14} />
                          </button>
                        </div>
                      ) : (
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1 line-clamp-1">
                          {entry.inputs.songTitle || 'Untitled Song'}
                        </h4>
                      )}
                      
                      <p className="text-xs text-slate-600 dark:text-white/60 line-clamp-2 mb-4 flex-1">
                        {entry.inputs.storyTheme}
                      </p>
                      
                      <button 
                        onClick={() => onLoadHistory(entry)}
                        className="w-full py-2 mt-auto bg-primary-500/10 text-xs font-bold rounded-lg border border-primary-500/30 hover:bg-primary-500 text-primary-600 dark:text-primary-400 hover:text-white transition-colors"
                      >
                        Load Inputs & History
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500 dark:text-white/40">
                  <History size={48} className="mx-auto mb-4 opacity-20" />
                  <p className="text-sm">
                    {historySearchTerm ? "Tidak ditemukan respons sejarah yang cocok." : "Belum ada history generation."}
                  </p>
                </div>
              )}
            </div>
          </div>
        );
      }
      default:
        return null;
    }
  };

  return (
    <div className="mt-12 pb-24">
      {/* Header with Project Export Button */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-4 flex-1 w-full">
          <div className="h-px flex-1 bg-slate-300/50 dark:bg-white/10"></div>
          <h2 className="font-serif italic text-2xl text-slate-600 dark:text-white/50 shrink-0">Production Assets</h2>
          <div className="h-px flex-1 bg-slate-300/50 dark:bg-white/10"></div>
        </div>
        
        <button
          onClick={handleExportProject}
          className="flex items-center gap-2 px-5 py-3 bg-primary-600 hover:bg-primary-500 text-white rounded-xl text-xs font-mono font-bold uppercase tracking-wider shadow-lg shadow-primary-500/10 hover:shadow-primary-500/20 active:scale-95 transition-all shrink-0 cursor-pointer w-full sm:w-auto justify-center"
          title="Ekspor seluruh rencana produksi lagu (.md Markdown)"
        >
          <Download size={15} />
          <span>Ekspor Proyek (.MD)</span>
        </button>
      </div>

      {/* Audio Dropzone & Player with Real-Time Wave Visualizer */}
      <div 
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`w-full mb-8 rounded-2xl border-2 transition-all flex flex-col items-center justify-center p-6 ${isDragging ? 'border-primary-500 border-solid bg-primary-500/10 scale-[1.02]' : 'border-dashed border-slate-300 dark:border-white/10 bg-slate-200/50 dark:bg-white/5 hover:border-primary-500/30'}`}
      >
        {audioUrl ? (
          <div className="w-full flex flex-col gap-4">
            {/* Real-time moving audio waveform visualizer */}
            <div className="w-full h-16 bg-slate-900/60 dark:bg-black/85 rounded-xl overflow-hidden border border-primary-500/10 relative shadow-inner">
              <canvas 
                ref={canvasRef} 
                width={800} 
                height={64} 
                className="w-full h-full block"
              />
              <div className="absolute inset-x-0 bottom-1 text-center pointer-events-none text-[8px] font-mono tracking-widest uppercase text-primary-500/30 font-bold">
                Real-Time Spectrum Wave Visualizer
              </div>
            </div>

            <div className="w-full flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4 min-w-0">
                 <div className="w-12 h-12 rounded-full bg-primary-500/20 flex items-center justify-center text-primary-500 flex-shrink-0 animate-pulse">
                    <Music size={20}/>
                 </div>
                 <div className="min-w-0 flex-1">
                   <h4 className="text-primary-400 font-mono text-sm uppercase tracking-widest truncate">Suno Track Loaded</h4>
                   <p className="text-slate-500 dark:text-white/40 text-xs truncate">Audio sinkron aktif • Putar musik untuk visualisasi live</p>
                 </div>
              </div>
              <div className="flex-1 w-full max-w-xl mx-auto flex items-center gap-4">
                <audio 
                  ref={audioRef} 
                  controls 
                  src={audioUrl} 
                  onPlay={handleAudioPlay}
                  onPause={handleAudioPause}
                  onEnded={handleAudioPause}
                  className="w-full outline-none" 
                />
                <button 
                  onClick={() => {
                    if (audioUrl) URL.revokeObjectURL(audioUrl);
                    setAudioUrl(null);
                  }} 
                  className="w-10 h-10 rounded-full bg-slate-200/50 dark:bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-500 dark:text-white/40 hover:text-white transition-colors flex-shrink-0 cursor-pointer"
                  title="Remove Audio"
                >
                  <X size={16}/>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center pointer-events-none py-2">
            <div className="text-primary-500/50 mb-3 flex justify-center"><Download size={28} /></div>
            <p className="text-slate-700 dark:text-white/80 font-sans text-sm mb-1 font-medium">Drag & Drop file lagu Suno (MP3) ke sini</p>
            <p className="text-slate-500 dark:text-white/40 font-mono text-xs uppercase tracking-widest">Dengarkan lagu sambil mengedit lirik & gambar adegan</p>
          </div>
        )}
      </div>

      {/* Tab Content */}
      <div className="relative">
        <AnimatePresence mode="wait">
          {renderContent()}
        </AnimatePresence>
      </div>

      {/* Mobile-Friendly Android-Style Bottom Navigation using Portal to escape transforms */}
      {typeof document !== 'undefined' && createPortal(
        <div className="fixed bottom-0 left-0 right-0 z-[100] bg-slate-50/95 dark:bg-[#0A0A0A]/95 backdrop-blur-md border-t border-slate-300 dark:border-white/10 pb-safe">
          <div className="flex items-center justify-around w-full max-w-2xl mx-auto h-16">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex flex-col items-center justify-center h-full gap-1 transition-all ${
                  activeTab === tab.id
                    ? 'text-primary-500'
                    : 'text-slate-500 dark:text-white/40 hover:text-white/70'
                }`}
              >
                <div className={`p-1 rounded-full transition-all duration-300 ${activeTab === tab.id ? 'bg-primary-500/20' : 'bg-transparent'}`}>
                  {React.cloneElement(tab.icon as React.ReactElement<any>, { size: 20 })}
                </div>
                <span className="text-[10px] font-sans font-medium">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
