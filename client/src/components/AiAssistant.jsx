import React, { useState } from 'react';
import { FiX, FiCpu, FiAlertTriangle, FiCheckCircle, FiInfo } from 'react-icons/fi';
import { useStore } from '../store/useStore';
import { useTheme } from '../context/ThemeContext';

const AiAssistant = () => {
  const { isDark } = useTheme();
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState('');

  const {
    elements,
    isAiPanelOpen,
    toggleAiPanel,
    aiSuggestions,
    addAiSuggestion,
    removeAiSuggestion
  } = useStore();

  const handleAnalyzeDiagram = () => {
    setAnalyzing(true);
    setAnalysisResult('');

    setTimeout(() => {
      setAnalyzing(false);
      const itemsCount = Object.keys(elements).length;
      
      let nextSuggestion = null;
      if (itemsCount === 0) {
        nextSuggestion = {
          id: `ai_${Date.now()}`,
          title: 'Empty State Review',
          content: 'No components mapped yet. Start by drawing boxes representing Client App, Gateway, and Database services to inspect connection logic.',
          type: 'info'
        };
      } else if (itemsCount > 10) {
        nextSuggestion = {
          id: `ai_${Date.now()}`,
          title: 'Microservices Granularity',
          content: `Detected ${itemsCount} diagram elements. Complexity is rising. Consider grouping layers into boundary boxes named 'Kubernetes Namespace' or 'VPC Subnet'.`,
          type: 'architecture'
        };
      } else {
        nextSuggestion = {
          id: `ai_${Date.now()}`,
          title: 'Flow Directives',
          content: 'Simple flow diagram detected. Make sure to use Arrow elements instead of standard lines to explicitly declare HTTP traffic flow directions.',
          type: 'design'
        };
      }

      if (nextSuggestion) {
        addAiSuggestion(nextSuggestion);
        setAnalysisResult('Diagram review completed! Added advice cards below.');
      }
    }, 1500);
  };

  if (!isAiPanelOpen) return null;

  const getAlertIcon = (type) => {
    switch (type) {
      case 'security': return <FiAlertTriangle className="text-rose-500 w-5 h-5" />;
      case 'scale': return <FiCpu className="text-blue-500 w-5 h-5" />;
      case 'architecture': return <FiInfo className="text-amber-500 w-5 h-5" />;
      default: return <FiCheckCircle className="text-emerald-500 w-5 h-5" />;
    }
  };

  return (
    <div className={`fixed top-24 right-6 bottom-6 w-80 rounded-2xl border shadow-xl z-45 flex flex-col overflow-hidden transition-all ${
      isDark ? 'glass-panel-dark text-white' : 'glass-panel-light text-slate-800'
    }`}>
      
      {/* HEADER */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-850 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <FiCpu className="text-brand-500 animate-pulse" />
          <h3 className="font-bold font-outfit text-sm">AI Architecture Assistant</h3>
        </div>
        <button
          onClick={toggleAiPanel}
          className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-850 text-slate-400 hover:text-rose-500 transition-colors"
        >
          <FiX className="w-4 h-4" />
        </button>
      </div>

      {/* CORE INSPECT CONTAINER */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-950/20 text-center">
        <p className="text-[10px] text-slate-400 leading-relaxed font-semibold mb-3">
          Inspect vector components on the whiteboard for architectural patterns and design best practices.
        </p>
        
        <button
          onClick={handleAnalyzeDiagram}
          disabled={analyzing}
          className="w-full py-2 bg-gradient-to-r from-brand-600 to-purple-600 hover:from-brand-500 hover:to-purple-500 text-white text-xs font-bold rounded-xl shadow-lg transition-all duration-300 transform active:scale-95 disabled:opacity-50"
        >
          {analyzing ? 'Analyzing components...' : 'Inspect Whiteboard Layout'}
        </button>

        {analysisResult && (
          <div className="mt-2.5 text-[9px] font-bold text-emerald-500 bg-emerald-500/10 p-1.5 rounded-lg border border-emerald-500/20">
            {analysisResult}
          </div>
        )}
      </div>

      {/* SUGGESTION LIST CARD ITEMS */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Design Recommendations</h4>
        
        {aiSuggestions.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            All designs clear! Re-run analysis after adding elements.
          </div>
        ) : (
          aiSuggestions.map((sug) => (
            <div
              key={sug.id}
              className={`p-3.5 rounded-xl border flex flex-col space-y-1.5 relative group card-premium ${
                isDark ? 'bg-slate-950/40 border-slate-850' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <button
                onClick={() => removeAiSuggestion(sug.id)}
                className="absolute top-2.5 right-2.5 text-slate-400 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"
                title="Dismiss suggestion"
              >
                <FiX className="w-3.5 h-3.5" />
              </button>
              
              <div className="flex items-center space-x-2">
                {getAlertIcon(sug.type)}
                <span className="text-xs font-extrabold font-outfit">{sug.title}</span>
              </div>
              
              <p className="text-[10px] text-slate-400 leading-relaxed font-semibold">
                {sug.content}
              </p>
            </div>
          ))
        )}
      </div>

    </div>
  );
};

export default AiAssistant;
