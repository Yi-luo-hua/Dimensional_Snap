import htm from 'https://esm.sh/htm';
import React, { useState as useReactState, useEffect as useReactEffect } from 'https://esm.sh/react@19';
import ReactDOM from 'https://esm.sh/react-dom@19/client';
import { motion, AnimatePresence } from 'https://esm.sh/framer-motion@11?deps=react@19,react-dom@19';
import { Save, Share2, Wand2, Upload, Image as ImageIcon, Shuffle, MapPin, X } from 'https://esm.sh/lucide-react@0.468?deps=react@19';
import { initGemini, autoGeneratePrompt, generateImage, randomScene } from './services/gemini.js';

const html = htm.bind(React.createElement);

const TAGS = ["#K-On!", "#Genshin", "#MakotoShinkai", "#PixelArt", "#Cyberpunk", "#Ghibli", "#BlueArchive", "#Vtuber"];
const LOADING_TEXTS = ["魔力充能中...", "正在召唤角色...", "渲染现实中...", "次元门开启中...", "同步世界观...", "注入萌力...", "融合光影中..."];

// --- Decorations ---
const Decorations = () => html`
  <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
    <div className="absolute top-10 left-10 text-accent-pink opacity-20 text-6xl font-bold anim-float-a">+</div>
    <div className="absolute top-1/3 right-20 text-accent-yellow opacity-20 text-8xl font-bold anim-float-b">○</div>
    <div className="absolute bottom-20 left-1/4 text-primary opacity-10 text-9xl font-bold anim-spin-slow">△</div>
    <div className="absolute top-10 left-1/2 text-text-main opacity-5 text-4xl font-mono">///</div>
    <div className="absolute bottom-10 right-10 text-accent-pink opacity-20 text-5xl font-bold rotate-12">★</div>
  </div>
`;

// --- Confetti ---
const ConfettiEffect = () => {
  const pieces = Array.from({ length: 50 });
  return html`
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-50">
      ${pieces.map((_, i) => html`
        <div key=${i} className="confetti-piece" style=${{
      left: Math.random() * 100 + '%',
      backgroundColor: ['#FF66AA', '#3B82F6', '#FACC15'][Math.floor(Math.random() * 3)],
      animationDelay: Math.random() * 2 + 's',
      transform: 'rotate(' + Math.random() * 360 + 'deg)'
    }} />
      `)}
    </div>
  `;
};

// --- Welcome Page ---
const WelcomePage = ({ onStart }) => {
  const [apiKey, setApiKey] = useReactState('');
  const handleStart = () => {
    if (apiKey.trim()) { onStart(apiKey); }
    else { alert("请输入有效的 API Key 来打开传送门！"); }
  };

  return html`
    <div className="min-h-screen flex items-center justify-center relative z-10 p-4">
      <${motion.div}
        initial=${{ scale: 0.8, opacity: 0 }}
        animate=${{ scale: 1, opacity: 1 }}
        transition=${{ type: "spring", bounce: 0.5 }}
        className="bg-white border-4 border-text-main shadow-brutal rounded-3xl p-8 max-w-lg w-full text-center relative"
      >
        <div className="absolute -top-12 left-1/2 transform -translate-x-1/2 text-6xl filter drop-shadow-md pb-4">✨ 🎮 🌸</div>
        <h1 className="font-display text-4xl md:text-5xl font-bold mb-2 gradient-text uppercase tracking-tighter pt-4">
          Dimensional${html`<br/>`}Snap
        </h1>
        <p className="text-text-main/70 font-rounded mb-8 text-lg">打破次元壁，让角色走进现实</p>
        <div className="relative mb-6 group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <span className="text-2xl">🔑</span>
          </div>
          <input type="password" value=${apiKey} onChange=${(e) => setApiKey(e.target.value)}
            placeholder="输入 Gemini API Key..."
            className="w-full pl-12 pr-4 py-4 bg-canvas border-2 border-text-main rounded-xl font-mono text-lg focus:outline-none focus:ring-4 focus:ring-primary/30 transition-shadow shadow-brutal-sm group-hover:shadow-brutal"
          />
        </div>
        <button onClick=${handleStart}
          className="w-full bg-primary text-white font-display text-xl py-4 rounded-xl border-2 border-text-main shadow-brutal btn-brutal relative overflow-hidden group">
          <span className="relative z-10">LINK START!</span>
          <div className="absolute inset-0 bg-white/20 transform -translate-x-full group-hover:translate-x-0 transition-transform duration-300"></div>
        </button>
        <div className="mt-4 text-xs text-text-main/40 font-mono">由 GOOGLE GEMINI 驱动</div>
      <//>
    </div>
  `;
};

// --- Main Workbench ---
const Workbench = ({ apiKey }) => {
  const [characterImage, setCharacterImage] = useReactState(null);
  const [character, setCharacter] = useReactState('');
  const [scene, setScene] = useReactState('');
  const [selectedTags, setSelectedTags] = useReactState([]);
  const [prompt, setPrompt] = useReactState('');
  const [isGenerating, setIsGenerating] = useReactState(false);
  const [resultImage, setResultImage] = useReactState(null);
  const [loadingText, setLoadingText] = useReactState(LOADING_TEXTS[0]);
  const [showConfetti, setShowConfetti] = useReactState(false);
  const [toast, setToast] = useReactState('');
  const [isRandomizingScene, setIsRandomizingScene] = useReactState(false);

  useReactEffect(() => { initGemini(apiKey); }, [apiKey]);
  useReactEffect(() => {
    if (!isGenerating) return;
    const interval = setInterval(() => {
      setLoadingText(LOADING_TEXTS[Math.floor(Math.random() * LOADING_TEXTS.length)]);
    }, 2000);
    return () => clearInterval(interval);
  }, [isGenerating]);

  const handleCharacterImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setCharacterImage(reader.result);
      reader.readAsDataURL(file);
    }
  };
  const clearCharacterImage = () => setCharacterImage(null);

  const toggleTag = (tag) => {
    setSelectedTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  };
  const handleRandomScene = async () => {
    setIsRandomizingScene(true);
    setScene("🎲 随机生成中...");
    try {
      const newScene = await randomScene();
      setScene(newScene);
    } catch (e) {
      setScene("随机失败，请手动输入场景。");
    } finally {
      setIsRandomizingScene(false);
    }
  };
  const handleMagicParams = async () => {
    if (!character && selectedTags.length === 0) return;
    setPrompt("✨ 正在施放魔法...");
    try {
      const newPrompt = await autoGeneratePrompt(character || "Unknown Character", "Unknown Series", selectedTags, scene, !!characterImage);
      setPrompt(newPrompt);
    } catch (error) {
      setPrompt("施法失败！请检查 API Key 或重试。");
    }
  };
  const handleSync = async () => {
    if (!prompt && !character) { alert("请填写角色名称或生成咒语！"); return; }
    setIsGenerating(true);
    setResultImage(null);
    setShowConfetti(false);
    try {
      const finalPrompt = prompt || ("Draw " + character + " in the scene.");
      const result = await generateImage(finalPrompt, scene, characterImage);
      setResultImage(result);
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 5000);
    } catch (e) {
      alert("同步失败: " + e.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2000); };
  const handleSave = () => {
    if (!resultImage || resultImage.type !== 'image') return;
    const link = document.createElement('a');
    link.href = 'data:' + resultImage.mimeType + ';base64,' + resultImage.data;
    link.download = 'dimensional_snap_' + Date.now() + '.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('✅ 图片已保存！');
  };
  const handleShare = async () => {
    if (!resultImage || resultImage.type !== 'image') return;
    try {
      const resp = await fetch('data:' + resultImage.mimeType + ';base64,' + resultImage.data);
      const blob = await resp.blob();
      await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
      showToast('✅ 已复制到剪贴板！');
    } catch (e) {
      const dataUrl = 'data:' + resultImage.mimeType + ';base64,' + resultImage.data;
      await navigator.clipboard.writeText(dataUrl);
      showToast('✅ 链接已复制到剪贴板！');
    }
  };

  return html`
    <div className="min-h-screen p-4 md:p-6 lg:p-8 flex flex-col lg:flex-row gap-6 max-w-[1400px] mx-auto relative z-10">
      ${showConfetti && html`<${ConfettiEffect} />`}

      <div className="w-full lg:w-[420px] flex-shrink-0 flex flex-col gap-5">

        <${motion.section} initial=${{ opacity: 0, y: 20 }} animate=${{ opacity: 1, y: 0 }}
          transition=${{ type: "spring", bounce: 0.4, delay: 0.05 }}
          className="bg-white border-2 border-text-main rounded-2xl p-4 shadow-brutal-sm">
          <h3 className="font-display text-base mb-3 flex items-center gap-2"><span className="text-accent-pink">★</span> 角色设定</h3>
          <input value=${character} onChange=${e => setCharacter(e.target.value)} placeholder="角色名称 (如: 初音未来、银狼)"
            className="w-full p-3 bg-canvas border-2 border-text-main bubble-input font-bold text-text-main focus:outline-none focus:border-primary mb-3 text-sm" />
          <div className="border-2 border-dashed border-text-main/20 rounded-xl p-3 relative">
            <p className="text-xs text-text-main/40 font-mono mb-2">📎 角色参考图（可选，提供后会匹配角色外观）</p>
            ${characterImage ? html`
              <div className="relative">
                <img src=${characterImage} className="w-full h-40 object-contain rounded-lg bg-canvas" />
                <button onClick=${clearCharacterImage}
                  className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full shadow-lg hover:bg-red-600 transition-colors">
                  <${X} size=${14} />
                </button>
              </div>
            ` : html`
              <label className="flex items-center justify-center gap-2 h-24 bg-canvas rounded-lg cursor-pointer hover:bg-text-main/5 transition-colors border-2 border-text-main/10">
                <input type="file" onChange=${handleCharacterImageUpload} accept="image/*" className="hidden" />
                <${Upload} size=${20} className="text-text-main/30" />
                <span className="text-sm text-text-main/30 font-mono">上传角色图片</span>
              </label>
            `}
          </div>
        <//>

        <${motion.section} initial=${{ opacity: 0, y: 20 }} animate=${{ opacity: 1, y: 0 }}
          transition=${{ type: "spring", bounce: 0.4, delay: 0.15 }}
          className="bg-white border-2 border-text-main rounded-2xl p-4 shadow-brutal-sm">
          <h3 className="font-display text-base mb-3 flex items-center gap-2"><span className="text-primary">●</span> 风格标签</h3>
          <div className="flex flex-wrap gap-2">
            ${TAGS.map(tag => html`
              <button key=${tag} onClick=${() => toggleTag(tag)}
                className=${"px-3 py-1 rounded-full border-2 border-text-main text-xs font-bold transition-all " +
    (selectedTags.includes(tag) ? "bg-accent-pink text-white shadow-[2px_2px_0_0_black] translate-x-[-1px] translate-y-[-1px]" : "bg-white hover:bg-gray-50")}>${tag}</button>
            `)}
          </div>
        <//>

        <${motion.section} initial=${{ opacity: 0, y: 20 }} animate=${{ opacity: 1, y: 0 }}
          transition=${{ type: "spring", bounce: 0.4, delay: 0.25 }}
          className="bg-white border-2 border-text-main rounded-2xl p-4 shadow-brutal-sm">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-display text-base flex items-center gap-2"><${MapPin} size=${16} className="text-primary" /> 场景设定</h3>
            <button onClick=${handleRandomScene} disabled=${isRandomizingScene}
              className="p-2 bg-primary/10 border-2 border-text-main rounded-lg shadow-[2px_2px_0_0_black] active:shadow-none active:translate-x-[2px] active:translate-y-[2px] transition-all disabled:opacity-50" title="随机场景">
              <${Shuffle} size=${16} className=${isRandomizingScene ? "animate-spin" : ""} />
            </button>
          </div>
          <input value=${scene} onChange=${e => setScene(e.target.value)}
            placeholder="场景描述 (如: 夕阳下的天台，俯瞰城市)"
            className="w-full p-3 bg-canvas border-2 border-text-main bubble-input font-bold text-text-main focus:outline-none focus:border-primary text-sm" />
        <//>

        <${motion.section} initial=${{ opacity: 0, y: 20 }} animate=${{ opacity: 1, y: 0 }}
          transition=${{ type: "spring", bounce: 0.4, delay: 0.35 }}
          className="bg-white border-2 border-text-main rounded-2xl p-4 shadow-brutal-sm flex flex-col">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-display text-base flex items-center gap-2"><span className="text-accent-yellow">★</span> 魔法咒语</h3>
            <button onClick=${handleMagicParams} className="p-2 bg-accent-yellow border-2 border-text-main rounded-lg shadow-[2px_2px_0_0_black] active:shadow-none active:translate-x-[2px] active:translate-y-[2px] transition-all" title="自动生成">
              <${Wand2} size=${18} />
            </button>
          </div>
          <textarea value=${prompt} onChange=${e => setPrompt(e.target.value)}
            className="w-full h-28 bg-canvas border-2 border-text-main p-3 quest-lines resize-none font-mono text-sm leading-[28px] focus:outline-none rounded-lg"
            placeholder="描述画面细节...或直接点击 ★ 自动生成"></textarea>
        <//>

        <${motion.button} initial=${{ opacity: 0, y: 20 }} animate=${{ opacity: 1, y: 0 }}
          transition=${{ type: "spring", bounce: 0.4, delay: 0.45 }}
          whileHover=${{ scale: 1.02 }} whileTap=${{ scale: 0.98 }}
          onClick=${handleSync} disabled=${isGenerating}
          className="w-full h-14 bg-text-main text-white font-display text-xl tracking-wider rounded-xl border-2 border-text-main shadow-brutal relative overflow-hidden group disabled:opacity-90 disabled:cursor-not-allowed">
          ${isGenerating ? html`
            <div className="absolute inset-0 progress-shimmer opacity-30"></div>
            <div className="relative z-10 flex items-center justify-center gap-3 anim-blink">
              <span className="text-sm font-mono">${loadingText}</span>
            </div>
          ` : html`
            <span className="relative z-10 group-hover:tracking-widest transition-all duration-300">打破次元壁</span>
            <div className="absolute inset-0 bg-primary transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-300"></div>
          `}
        <//>
      </div>

      <${motion.div} initial=${{ opacity: 0, scale: 0.95 }} animate=${{ opacity: 1, scale: 1 }}
        transition=${{ type: "spring", bounce: 0.3, delay: 0.2 }}
        className="flex-grow bg-text-main rounded-3xl p-3 shadow-brutal relative flex flex-col min-h-[500px] lg:min-h-0">
        <div className="h-10 flex items-center justify-between px-4 mb-2">
          <div className="flex gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
          </div>
          <div className="text-white/50 font-mono text-xs">
            ${characterImage ? "MODE: 参考图 + 实景" : "MODE: 角色名 + 实景"}  ● REC
          </div>
        </div>
        <div className="flex-grow bg-[#1a1a1a] rounded-xl relative overflow-hidden flex items-center justify-center border-2 border-white/10">
          <div className="cam-corner cam-tl"></div>
          <div className="cam-corner cam-tr"></div>
          <div className="cam-corner cam-bl"></div>
          <div className="cam-corner cam-br"></div>
          ${resultImage ? html`
            ${resultImage.type === "image" ? html`
              <img src=${"data:" + resultImage.mimeType + ";base64," + resultImage.data}
                className="w-full h-full object-contain" alt="生成的次元合影" />
            ` : html`
              <div className="relative w-full h-full p-6 overflow-auto text-white font-mono text-sm whitespace-pre-wrap">
                <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none"><${ImageIcon} size=${100} /></div>
                <div className="relative z-10 bg-black/50 p-4 rounded-xl border border-white/20 backdrop-blur-sm">
                  <h3 className="text-accent-pink font-bold mb-2">系统消息:</h3>
                  <p>${resultImage.data}</p>
                </div>
              </div>
            `}
          ` : html`
            <div className="text-center opacity-30">
              <div className="text-6xl mb-4 animate-pulse">💤</div>
              <div className="font-pixel text-xs tracking-widest text-white">无信号</div>
            </div>
          `}
        </div>
        <div className="h-14 flex items-center justify-center gap-4 mt-2 relative">
          <button onClick=${handleSave} disabled=${!resultImage || resultImage.type !== 'image'}
            className="p-3 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors disabled:opacity-30 disabled:cursor-not-allowed" title="保存图片">
            <${Save} size=${20} />
          </button>
          <button className="w-14 h-14 rounded-full border-4 border-white/20 flex items-center justify-center relative active:scale-95 transition-transform">
            <div className="w-10 h-10 bg-white rounded-full"></div>
          </button>
          <button onClick=${handleShare} disabled=${!resultImage || resultImage.type !== 'image'}
            className="p-3 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors disabled:opacity-30 disabled:cursor-not-allowed" title="复制到剪贴板">
            <${Share2} size=${20} />
          </button>
          ${toast && html`
            <div className="absolute -top-10 left-1/2 transform -translate-x-1/2 bg-white text-text-main text-xs font-bold px-4 py-2 rounded-full border-2 border-text-main shadow-brutal-sm whitespace-nowrap">
              ${toast}
            </div>
          `}
        </div>
      <//>
    </div>
  `;
};

// --- Root App ---
const App = () => {
  const [apiKey, setApiKey] = useReactState('');
  const [uiState, setUiState] = useReactState('welcome');
  const handleStart = (key) => {
    setApiKey(key);
    setUiState('flash');
    setTimeout(() => { setUiState('workbench'); }, 800);
  };

  return html`
    <${React.Fragment}>
      <${Decorations} />
      <${AnimatePresence}>
        ${uiState === 'flash' && html`
          <${motion.div} key="flash" initial=${{ opacity: 0 }} animate=${{ opacity: 1 }} exit=${{ opacity: 0 }} className="flash-overlay" />
        `}
      <//>
      ${uiState === 'welcome' && html`<${WelcomePage} onStart=${handleStart} />`}
      ${uiState === 'workbench' && html`<${Workbench} apiKey=${apiKey} />`}
    <//>
  `;
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(html`<${App} />`);
