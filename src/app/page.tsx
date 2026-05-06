'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  Download,
  RotateCcw,
  ImageIcon,
  Type,
  Palette,
  Move,
} from 'lucide-react';

type Position =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

interface WatermarkSettings {
  text: string;
  fontSize: number;
  fontColor: string;
  opacity: number;
  position: Position;
  fontFamily: string;
}

const FONT_FAMILIES = ['Arial', 'Impact', 'Georgia', 'cursive'];

const POSITIONS: { value: Position; label: string; row: number; col: number }[] = [
  { value: 'top-left', label: '↖', row: 0, col: 0 },
  { value: 'top-center', label: '↑', row: 0, col: 1 },
  { value: 'top-right', label: '↗', row: 0, col: 2 },
  { value: 'middle-left', label: '←', row: 1, col: 0 },
  { value: 'center', label: '⊙', row: 1, col: 1 },
  { value: 'middle-right', label: '→', row: 1, col: 2 },
  { value: 'bottom-left', label: '↙', row: 2, col: 0 },
  { value: 'bottom-center', label: '↓', row: 2, col: 1 },
  { value: 'bottom-right', label: '↘', row: 2, col: 2 },
];

const DEFAULT_SETTINGS: WatermarkSettings = {
  text: 'Watermark',
  fontSize: 48,
  fontColor: '#ffffff',
  opacity: 50,
  position: 'center',
  fontFamily: 'Arial',
};

export default function WatermarkApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);

  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [imageName, setImageName] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [settings, setSettings] = useState<WatermarkSettings>(DEFAULT_SETTINGS);

  // Render the canvas whenever image or settings change
  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas dimensions to match image
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;

    // Clear and draw image
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    if (!settings.text.trim()) return;

    // Configure text rendering
    ctx.font = `${settings.fontSize}px ${settings.fontFamily}`;
    ctx.fillStyle = settings.fontColor;
    ctx.globalAlpha = settings.opacity / 100;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Calculate position
    const padding = settings.fontSize;
    let x: number;
    let y: number;

    switch (settings.position) {
      case 'top-left':
        x = padding + ctx.measureText(settings.text).width / 2;
        y = padding + settings.fontSize / 2;
        break;
      case 'top-center':
        x = canvas.width / 2;
        y = padding + settings.fontSize / 2;
        break;
      case 'top-right':
        x = canvas.width - padding - ctx.measureText(settings.text).width / 2;
        y = padding + settings.fontSize / 2;
        break;
      case 'middle-left':
        x = padding + ctx.measureText(settings.text).width / 2;
        y = canvas.height / 2;
        break;
      case 'center':
        x = canvas.width / 2;
        y = canvas.height / 2;
        break;
      case 'middle-right':
        x = canvas.width - padding - ctx.measureText(settings.text).width / 2;
        y = canvas.height / 2;
        break;
      case 'bottom-left':
        x = padding + ctx.measureText(settings.text).width / 2;
        y = canvas.height - padding - settings.fontSize / 2;
        break;
      case 'bottom-center':
        x = canvas.width / 2;
        y = canvas.height - padding - settings.fontSize / 2;
        break;
      case 'bottom-right':
        x = canvas.width - padding - ctx.measureText(settings.text).width / 2;
        y = canvas.height - padding - settings.fontSize / 2;
        break;
      default:
        x = canvas.width / 2;
        y = canvas.height / 2;
    }

    ctx.fillText(settings.text, x, y);
    ctx.globalAlpha = 1;
  }, [settings]);

  // Re-render canvas on any dependency change
  useEffect(() => {
    renderCanvas();
  }, [renderCanvas, image]);

  // Load image from file
  const loadImage = (file: File) => {
    if (!file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        imageRef.current = img;
        setImage(img);
        setImageName(file.name);
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Drag & drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) loadImage(file);
  };

  // Click to upload
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadImage(file);
  };

  // Download watermarked image
  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `watermarked-${imageName || 'image'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  // Reset everything
  const handleReset = () => {
    imageRef.current = null;
    setImage(null);
    setImageName('');
    setSettings(DEFAULT_SETTINGS);
    if (fileInputRef.current) fileInputRef.current.value = '';
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  // Update a single setting
  const updateSetting = <K extends keyof WatermarkSettings>(
    key: K,
    value: WatermarkSettings[K]
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="flex flex-col flex-1 min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-sm"
      >
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center">
              <Type className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white">Watermark App</h1>
              <p className="text-xs text-zinc-400">Add text watermarks to your images</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleReset}
              disabled={!image}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleDownload}
              disabled={!image}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-500 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Download className="w-4 h-4" />
              Download PNG
            </motion.button>
          </div>
        </div>
      </motion.header>

      {/* Main content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6 flex flex-col lg:flex-row gap-6">
        {/* Preview / Upload area */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="flex-1 flex flex-col gap-4"
        >
          <AnimatePresence mode="wait">
            {!image ? (
              <motion.div
                key="upload"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex-1 flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-200 min-h-[400px] ${
                  isDragging
                    ? 'border-blue-500 bg-blue-500/10 scale-[1.02]'
                    : 'border-zinc-700 hover:border-zinc-500 bg-zinc-900/30'
                }`}
              >
                <motion.div
                  animate={isDragging ? { scale: 1.1, y: -8 } : { scale: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                >
                  <div className="w-20 h-20 rounded-2xl bg-zinc-800 flex items-center justify-center mb-2">
                    {isDragging ? (
                      <ImageIcon className="w-10 h-10 text-blue-400" />
                    ) : (
                      <Upload className="w-10 h-10 text-zinc-500" />
                    )}
                  </div>
                </motion.div>
                <div className="text-center">
                  <p className="text-lg font-medium text-zinc-300">
                    {isDragging ? 'Drop your image here' : 'Drag & drop an image here'}
                  </p>
                  <p className="text-sm text-zinc-500 mt-1">or click to browse files</p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </motion.div>
            ) : (
              <motion.div
                key="preview"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="flex-1 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm text-zinc-400 truncate max-w-[70%]">
                    {imageName}
                  </span>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    Change image
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </div>
                <div className="flex-1 rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800 flex items-center justify-center min-h-[300px]">
                  <canvas
                    ref={canvasRef}
                    className="max-w-full max-h-full object-contain"
                    style={{ maxHeight: '65vh' }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Controls panel */}
        <motion.aside
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="w-full lg:w-80 shrink-0 flex flex-col gap-5"
        >
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-5 flex flex-col gap-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-300 uppercase tracking-wider">
              <Palette className="w-4 h-4 text-blue-400" />
              Watermark Settings
            </h2>

            {/* Text input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-zinc-400">Watermark Text</label>
              <input
                type="text"
                value={settings.text}
                onChange={(e) => updateSetting('text', e.target.value)}
                placeholder="Enter watermark text..."
                className="w-full px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 transition-colors"
              />
            </div>

            {/* Font family */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-zinc-400">Font Family</label>
              <select
                value={settings.fontFamily}
                onChange={(e) => updateSetting('fontFamily', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-sm text-zinc-100 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 transition-colors appearance-none cursor-pointer"
              >
                {FONT_FAMILIES.map((font) => (
                  <option key={font} value={font}>
                    {font}
                  </option>
                ))}
              </select>
            </div>

            {/* Font size */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-400">Font Size</label>
                <span className="text-xs font-mono text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded">
                  {settings.fontSize}px
                </span>
              </div>
              <input
                type="range"
                min={12}
                max={120}
                value={settings.fontSize}
                onChange={(e) => updateSetting('fontSize', Number(e.target.value))}
                className="w-full h-2 rounded-full appearance-none bg-zinc-700 cursor-pointer accent-blue-500 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-500 [&::-webkit-slider-thumb]:shadow-lg"
              />
            </div>

            {/* Font color */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-400">Font Color</label>
                <span className="text-xs font-mono text-zinc-500">{settings.fontColor}</span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={settings.fontColor}
                  onChange={(e) => updateSetting('fontColor', e.target.value)}
                  className="w-9 h-9 rounded-lg border-2 border-zinc-700 cursor-pointer bg-transparent p-0.5 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-md [&::-webkit-color-swatch]:border-0"
                />
                <div className="flex gap-1.5">
                  {['#ffffff', '#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#a855f7'].map(
                    (color) => (
                      <button
                        key={color}
                        onClick={() => updateSetting('fontColor', color)}
                        className={`w-6 h-6 rounded-full border-2 transition-all ${
                          settings.fontColor === color
                            ? 'border-white scale-110'
                            : 'border-transparent hover:scale-105'
                        }`}
                        style={{ backgroundColor: color }}
                        aria-label={`Color ${color}`}
                      />
                    )
                  )}
                </div>
              </div>
            </div>

            {/* Opacity */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-400">Opacity</label>
                <span className="text-xs font-mono text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded">
                  {settings.opacity}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={settings.opacity}
                onChange={(e) => updateSetting('opacity', Number(e.target.value))}
                className="w-full h-2 rounded-full appearance-none bg-zinc-700 cursor-pointer accent-blue-500 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-500 [&::-webkit-slider-thumb]:shadow-lg"
              />
            </div>

            {/* Position selector - 9 grid */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <Move className="w-3.5 h-3.5 text-blue-400" />
                <label className="text-xs font-medium text-zinc-400">Position</label>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {POSITIONS.map((pos) => (
                  <motion.button
                    key={pos.value}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => updateSetting('position', pos.value)}
                    className={`aspect-square rounded-lg text-sm font-medium flex items-center justify-center transition-all duration-150 ${
                      settings.position === pos.value
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                        : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200'
                    }`}
                    aria-label={pos.value}
                  >
                    {pos.label}
                  </motion.button>
                ))}
              </div>
            </div>
          </div>

          {/* Info card */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="bg-zinc-900/30 border border-zinc-800/50 rounded-xl p-4"
          >
            <p className="text-xs text-zinc-500 leading-relaxed">
              All processing is done locally in your browser. Your images are never uploaded
              to any server.
            </p>
          </motion.div>
        </motion.aside>
      </main>
    </div>
  );
}
