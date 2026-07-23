import React, { useState } from 'react';
import { FiX, FiLink2, FiFileText, FiImage, FiFile, FiTrash2, FiEdit2, FiExternalLink, FiPlus } from 'react-icons/fi';
import { useStore } from '../store/useStore';
import { useTheme } from '../context/ThemeContext';
import { socket } from '../socket/socket';

const ContextSidebar = () => {
  const { isDark } = useTheme();
  
  const {
    attachments,
    isAttachmentSidebarOpen,
    toggleAttachmentSidebar
  } = useStore();

  const [addMode, setAddMode] = useState(false);
  const [type, setType] = useState('link'); // link | text | markdown | file
  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [previewItem, setPreviewItem] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newAttachment = {
      id: `attach_${Date.now()}`,
      type,
      name: name.trim(),
      content: content.trim(),
      url: type === 'link' || type === 'file' ? content.trim() : null,
      createdAt: new Date().toISOString()
    };

    socket.emit('attachment-add', newAttachment);

    // Reset Form
    setName('');
    setContent('');
    setAddMode(false);
  };

  const handleDelete = (id) => {
    if (window.confirm('Delete this attachment card?')) {
      socket.emit('attachment-delete', id);
    }
  };

  const startRename = (item) => {
    setEditingId(item.id);
    setEditName(item.name);
  };

  const handleRenameSave = (id) => {
    if (!editName.trim()) return;
    socket.emit('attachment-rename', { id, name: editName.trim() });
    setEditingId(null);
  };

  if (!isAttachmentSidebarOpen) return null;

  const getIcon = (type) => {
    switch (type) {
      case 'link': return <FiLink2 className="text-blue-500" />;
      case 'text': return <FiFileText className="text-amber-500" />;
      case 'markdown': return <FiFileText className="text-purple-500" />;
      case 'file': return <FiFile className="text-emerald-500" />;
      default: return <FiFile className="text-slate-500" />;
    }
  };

  return (
    <div className={`fixed top-24 left-6 bottom-6 w-80 rounded-2xl border shadow-xl z-40 flex flex-col overflow-hidden transition-all ${
      isDark ? 'glass-panel-dark text-white' : 'glass-panel-light text-slate-800'
    }`}>
      
      {/* HEADER */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-850 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <FiFile className="text-brand-500" />
          <h3 className="font-bold font-outfit text-sm">Context Layer</h3>
        </div>
        <button
          onClick={toggleAttachmentSidebar}
          className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-850 text-slate-400 hover:text-rose-500 transition-colors"
        >
          <FiX className="w-4 h-4" />
        </button>
      </div>

      {/* CONTENT LIST */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {addMode ? (
          /* ADD FORM */
          <form onSubmit={handleSubmit} className="space-y-3 bg-slate-100/40 dark:bg-slate-950/20 p-3.5 rounded-xl border border-slate-200 dark:border-slate-850">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Add Element</h4>
            
            {/* TYPE SELECTION */}
            <div className="grid grid-cols-4 gap-1">
              {['link', 'text', 'markdown', 'file'].map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`py-1 text-[10px] font-bold rounded capitalize border ${
                    type === t 
                      ? 'bg-brand-500 text-white border-brand-600' 
                      : 'border-slate-200 dark:border-slate-800 text-slate-400'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="flex flex-col space-y-1">
              <label className="text-[9px] font-bold text-slate-400 uppercase">Title / Name</label>
              <input
                type="text"
                placeholder="Name or label"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`w-full px-2.5 py-1.5 text-xs font-medium rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500 border ${
                  isDark ? 'bg-slate-950 border-slate-850 text-white' : 'bg-white border-slate-250 text-slate-950'
                }`}
                required
              />
            </div>

            <div className="flex flex-col space-y-1">
              <label className="text-[9px] font-bold text-slate-400 uppercase">
                {type === 'link' ? 'URL Link' : type === 'file' ? 'File Location / Path' : 'Content Details'}
              </label>
              <textarea
                placeholder={type === 'link' ? 'https://example.com' : type === 'file' ? '/path/to/mock/file.pdf' : 'Type details here...'}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows="3"
                className={`w-full px-2.5 py-1.5 text-xs font-medium rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500 border ${
                  isDark ? 'bg-slate-950 border-slate-850 text-white' : 'bg-white border-slate-250 text-slate-950'
                }`}
                required
              />
            </div>

            <div className="flex space-x-2 pt-2">
              <button
                type="submit"
                className="flex-1 py-1.5 px-3 bg-brand-500 text-white text-xs font-semibold rounded-lg hover:bg-brand-600 transition-colors shadow"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => setAddMode(false)}
                className="py-1.5 px-3 border border-slate-350 dark:border-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          /* ADD TRIGGER BUTTON */
          <button
            onClick={() => setAddMode(true)}
            className="w-full py-2.5 border-2 border-dashed border-slate-300 dark:border-slate-850 text-slate-400 hover:text-brand-500 hover:border-brand-500 rounded-xl flex items-center justify-center space-x-1.5 text-xs font-bold transition-all"
          >
            <FiPlus />
            <span>Add Context Attachment</span>
          </button>
        )}

        {/* LIST */}
        <div className="space-y-3">
          {attachments.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              No attached documents. Drop notes or code references to start sketching design structures!
            </div>
          ) : (
            attachments.map(item => (
              <div
                key={item.id}
                className={`p-3 rounded-xl border flex flex-col space-y-2 card-premium ${
                  isDark ? 'bg-slate-950/40 border-slate-850' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {getIcon(item.type)}
                    
                    {editingId === item.id ? (
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onBlur={() => handleRenameSave(item.id)}
                        onKeyDown={(e) => e.key === 'Enter' && handleRenameSave(item.id)}
                        className={`text-xs px-1 rounded border outline-none bg-transparent max-w-[120px] font-bold ${
                          isDark ? 'border-slate-800 text-white' : 'border-slate-350 text-slate-900'
                        }`}
                        autoFocus
                      />
                    ) : (
                      <span className="text-xs font-bold truncate max-w-[140px]">{item.name}</span>
                    )}
                  </div>

                  <div className="flex items-center space-x-1 text-slate-400">
                    <button onClick={() => startRename(item)} className="p-1 hover:text-brand-500 transition-colors" title="Rename">
                      <FiEdit2 className="w-3 h-3" />
                    </button>
                    <button onClick={() => setPreviewItem(item)} className="p-1 hover:text-brand-500 transition-colors" title="Preview">
                      <FiExternalLink className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDelete(item.id)} className="p-1 hover:text-rose-500 transition-colors" title="Delete">
                      <FiTrash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                
                {/* Preview brief content snippet */}
                {item.content && (
                  <p className="text-[10px] text-slate-400 leading-relaxed font-medium line-clamp-2">
                    {item.content}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* PREVIEW CONTAINER MODAL OVERLAY */}
      {previewItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-6">
          <div className={`max-w-md w-full p-6 rounded-2xl shadow-2xl border flex flex-col space-y-4 ${
            isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold font-outfit flex items-center space-x-2">
                {getIcon(previewItem.type)}
                <span>{previewItem.name}</span>
              </h3>
              <button
                onClick={() => setPreviewItem(null)}
                className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded text-slate-400 hover:text-rose-500"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>
            
            <div className={`p-4 rounded-xl text-xs max-h-60 overflow-y-auto font-mono ${
              isDark ? 'bg-slate-950 text-slate-300' : 'bg-slate-100 text-slate-700'
            }`}>
              {previewItem.type === 'link' || previewItem.type === 'file' ? (
                <a
                  href={previewItem.content.startsWith('http') ? previewItem.content : '#'}
                  target="_blank"
                  rel="noreferrer"
                  className="text-brand-500 hover:underline flex items-center space-x-1"
                >
                  <span>{previewItem.content}</span>
                  <FiExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <p className="whitespace-pre-wrap leading-relaxed">{previewItem.content}</p>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ContextSidebar;
