import React, { useRef } from 'react';
import { FiDownload, FiUpload, FiSliders, FiImage } from 'react-icons/fi';
import { useStore } from '../store/useStore';
import { useTheme } from '../context/ThemeContext';
import { exportToSVG } from '../utils/canvasUtils';
import { socket } from '../socket/socket';

const RightSidebar = () => {
  const { isDark } = useTheme();
  const fileInputRef = useRef(null);

  const {
    strokeColor,
    setStrokeColor,
    fillColor,
    setFillColor,
    opacity,
    setOpacity,
    strokeWidth,
    setStrokeWidth,
    canvasBg,
    setCanvasBg,
    elements,
    setElements,
    presentationMode
  } = useStore();

  const colors = [
    '#000000', '#ffffff', '#3b66ff', '#ec4899', '#22c55e', 
    '#eab308', '#a855f7', '#f97316', '#06b6d4', '#ef4444'
  ];

  const fillColors = [
    'transparent', '#000000', '#ffffff', '#3b66ff', '#ec4899', 
    '#22c55e', '#eab308', '#a855f7', '#f97316', '#ef4444'
  ];

  const backgrounds = [
    { value: '#ffffff', name: 'White' },
    { value: '#f8fafc', name: 'Alabaster' },
    { value: '#0f172a', name: 'Midnight' },
    { value: '#1e293b', name: 'Slate' }
  ];

  // EXPORT PNG
  const handleExportPNG = () => {
    const canvas = document.getElementById('whiteboard-canvas');
    if (!canvas) return;

    // To capture canvas background correctly:
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tempCtx = tempCanvas.getContext('2d');

    // Fill background
    tempCtx.fillStyle = canvasBg;
    tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);

    // Draw main canvas over it
    tempCtx.drawImage(canvas, 0, 0);

    const dataUrl = tempCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `whiteboard-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
  };

  // EXPORT JSON
  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(Object.values(elements), null, 2));
    const link = document.createElement('a');
    link.download = `whiteboard-${Date.now()}.json`;
    link.href = dataStr;
    link.click();
  };

  // EXPORT SVG
  const handleExportSVG = () => {
    const svgString = exportToSVG(elements, canvasBg);
    if (!svgString) return;

    const dataStr = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgString);
    const link = document.createElement('a');
    link.download = `whiteboard-${Date.now()}.svg`;
    link.href = dataStr;
    link.click();
  };

  // EXPORT PDF
  const handleExportPDF = () => {
    const svgString = exportToSVG(elements, canvasBg);
    if (!svgString) return;

    // Use print window with SVG vector to export clean vector PDF
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Export PDF</title>
          <style>
            body { margin: 0; display: flex; align-items: center; justify-content: center; background: ${canvasBg}; }
            svg { max-width: 100%; max-height: 100vh; }
            @media print {
              body, html { width: 100%; height: 100%; }
              svg { page-break-inside: avoid; }
            }
          </style>
        </head>
        <body>
          ${svgString}
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // IMPORT JSON
  const handleImportJSON = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (Array.isArray(parsed)) {
          setElements(parsed);
          // Broadcast to other clients
          parsed.forEach(el => {
            socket.emit('draw-element', el);
          });
        } else {
          alert('Invalid format. File must contain an array of elements.');
        }
      } catch (err) {
        alert('Failed to parse JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const triggerFileSelect = () => {
    fileInputRef.current.click();
  };

  return (
    <div className={`fixed right-6 bottom-24 w-64 p-4 rounded-2xl border shadow-lg z-30 transition-all ${
      presentationMode ? 'opacity-0 pointer-events-none' : 'opacity-100'
    } ${isDark ? 'glass-panel-dark text-white' : 'glass-panel-light text-slate-800'}`}>
      
      <div className="flex items-center space-x-2 mb-4">
        <FiSliders className="text-brand-500" />
        <h3 className="font-bold font-outfit text-sm">Style Customizer</h3>
      </div>

      <div className="flex flex-col space-y-4">
        
        {/* STROKE COLOR */}
        <div className="flex flex-col space-y-1.5">
          <label className="text-[10px] font-bold tracking-wide uppercase text-slate-400">Stroke Color</label>
          <div className="grid grid-cols-5 gap-1.5">
            {colors.map((c) => (
              <button
                key={c}
                onClick={() => setStrokeColor(c)}
                className={`w-7 h-7 rounded-lg border-2 transition-all ${
                  strokeColor === c ? 'scale-110 border-brand-500 shadow-md' : 'border-transparent'
                }`}
                style={{ backgroundColor: c === '#ffffff' ? '#e2e8f0' : c }}
                title={c}
              />
            ))}
          </div>
        </div>

        {/* FILL COLOR */}
        <div className="flex flex-col space-y-1.5">
          <label className="text-[10px] font-bold tracking-wide uppercase text-slate-400">Fill Color</label>
          <div className="grid grid-cols-5 gap-1.5">
            {fillColors.map((c) => (
              <button
                key={c}
                onClick={() => setFillColor(c)}
                className={`w-7 h-7 rounded-lg border-2 relative transition-all ${
                  fillColor === c ? 'scale-110 border-brand-500 shadow-md' : 'border-transparent'
                }`}
                style={{ backgroundColor: c === 'transparent' ? '#ffffff' : c }}
                title={c}
              >
                {c === 'transparent' && (
                  <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-rose-500">
                    ✕
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* STROKE WIDTH */}
        <div className="flex flex-col space-y-1.5">
          <div className="flex justify-between text-[10px] font-bold tracking-wide uppercase text-slate-400">
            <span>Stroke Width</span>
            <span>{strokeWidth}px</span>
          </div>
          <input
            type="range"
            min="1"
            max="15"
            value={strokeWidth}
            onChange={(e) => setStrokeWidth(parseInt(e.target.value))}
            className="w-full h-1 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-brand-500"
          />
        </div>

        {/* OPACITY */}
        <div className="flex flex-col space-y-1.5">
          <div className="flex justify-between text-[10px] font-bold tracking-wide uppercase text-slate-400">
            <span>Opacity</span>
            <span>{Math.round(opacity * 100)}%</span>
          </div>
          <input
            type="range"
            min="0.1"
            max="1"
            step="0.05"
            value={opacity}
            onChange={(e) => setOpacity(parseFloat(e.target.value))}
            className="w-full h-1 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-brand-500"
          />
        </div>

        {/* BOARD BACKGROUNDS */}
        <div className="flex flex-col space-y-1.5">
          <label className="text-[10px] font-bold tracking-wide uppercase text-slate-400">Canvas Theme</label>
          <div className="grid grid-cols-2 gap-1.5">
            {backgrounds.map((bg) => (
              <button
                key={bg.value}
                onClick={() => setCanvasBg(bg.value)}
                className={`py-1.5 px-2 rounded-lg border text-xs font-semibold tracking-tight transition-all duration-200 ${
                  canvasBg === bg.value
                    ? 'bg-brand-500 text-white border-brand-600'
                    : isDark
                    ? 'bg-slate-950 border-slate-850 hover:bg-slate-900 text-slate-400'
                    : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                {bg.name}
              </button>
            ))}
          </div>
        </div>

        <div className="h-[1px] bg-slate-200 dark:bg-slate-800 my-1" />

        {/* IMPORTS & EXPORTS BAR */}
        <div className="grid grid-cols-2 gap-2">
          {/* IMPORT */}
          <button
            onClick={triggerFileSelect}
            className={`flex items-center justify-center space-x-1.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
              isDark 
                ? 'bg-slate-950 border-slate-850 hover:bg-slate-900 text-slate-300' 
                : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
            }`}
            title="Import Board JSON"
          >
            <FiUpload className="w-3.5 h-3.5" />
            <span>Import</span>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImportJSON}
            accept=".json"
            className="hidden"
          />

          {/* EXPORT JSON */}
          <button
            onClick={handleExportJSON}
            className={`flex items-center justify-center space-x-1.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
              isDark 
                ? 'bg-slate-950 border-slate-850 hover:bg-slate-900 text-slate-300' 
                : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
            }`}
            title="Export Board JSON"
          >
            <FiDownload className="w-3.5 h-3.5" />
            <span>JSON</span>
          </button>
        </div>

        {/* ADVANCED VECTOR & IMAGE EXPORTS */}
        <div className="grid grid-cols-3 gap-1.5 text-center">
          <button
            onClick={handleExportPNG}
            className="py-1 px-2 text-[10px] font-bold border rounded-lg hover:bg-brand-500 hover:text-white transition-colors border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400"
          >
            PNG
          </button>
          <button
            onClick={handleExportSVG}
            className="py-1 px-2 text-[10px] font-bold border rounded-lg hover:bg-brand-500 hover:text-white transition-colors border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400"
          >
            SVG
          </button>
          <button
            onClick={handleExportPDF}
            className="py-1 px-2 text-[10px] font-bold border rounded-lg hover:bg-brand-500 hover:text-white transition-colors border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400"
          >
            PDF
          </button>
        </div>

      </div>

    </div>
  );
};

export default RightSidebar;
