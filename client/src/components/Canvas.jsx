import React, { useRef, useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import { useTheme } from '../context/ThemeContext';
import { drawElement, hitTest, getResizeHandleUnderCursor, getCursorForHandle, snapPosition } from '../utils/canvasUtils';
import { socket } from '../socket/socket';
import { FiMove } from 'react-icons/fi';

const Canvas = () => {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const textareaRef = useRef(null);
  const { isDark } = useTheme();

  // STATE FROM STORE
  const {
    elements,
    addElement,
    updateElement,
    deleteElements,
    selectedElementIds,
    setSelectedElementIds,
    activeTool,
    setActiveTool,
    strokeColor,
    fillColor,
    opacity,
    strokeWidth,
    panOffset,
    setPanOffset,
    zoom,
    setZoom,
    gridEnabled,
    snapToGrid,
    canvasBg,
    cursors,
    collaborators,
    presentationMode
  } = useStore();

  // LOCAL INTERACTION STATE
  const [action, setAction] = useState('none'); // none | drawing | moving | resizing | panning
  const [startMousePos, setStartMousePos] = useState({ x: 0, y: 0 });
  const [currentMousePos, setCurrentMousePos] = useState({ x: 0, y: 0 });
  const [tempDrawingElement, setTempDrawingElement] = useState(null);
  const [selectedHandle, setSelectedHandle] = useState(null);
  const [textInputCoords, setTextInputCoords] = useState(null);
  const [textInputValue, setTextInputValue] = useState('');
  const [isSpacePressed, setIsSpacePressed] = useState(false);

  // REDRAW CANVAS TRIGGER
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    
    // Apply Viewport transformation: Pan & Zoom
    ctx.translate(panOffset.x, panOffset.y);
    ctx.scale(zoom, zoom);

    // 1. Draw Grid
    if (gridEnabled) {
      drawGrid(ctx, canvas.width, canvas.height, zoom, panOffset);
    }

    // 2. Draw Elements (Sorted by creation date)
    const sortedElements = Object.values(elements).sort((a, b) => a.createdAt - b.createdAt);
    sortedElements.forEach((el) => {
      drawElement(ctx, el);
    });

    // 3. Draw temporary preview element in-flight
    if (tempDrawingElement) {
      drawElement(ctx, tempDrawingElement);
    }

    // 4. Draw Selection boxes around selected elements
    if (activeTool === 'select' && selectedElementIds.length > 0) {
      selectedElementIds.forEach(id => {
        const el = elements[id];
        if (el) drawSelectionOutline(ctx, el, zoom);
      });
    }

    ctx.restore();

  }, [elements, tempDrawingElement, panOffset, zoom, gridEnabled, selectedElementIds, activeTool]);

  // RESIZE CANVAS ON WINDOW BIND
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
    };

    window.addEventListener('resize', handleResize);
    handleResize(); // Initial call
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // SPACE TO PAN CAPTURE
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Space') {
        setIsSpacePressed(true);
        if (activeTool !== 'select') {
          // Temporarily set cursor style
          document.body.style.cursor = 'grab';
        }
      }
      
      // Ctrl+Z (Undo) / Ctrl+Y (Redo) / Delete keyboard shortcuts
      const activeElement = document.activeElement;
      const isInput = activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA';
      
      if (!isInput) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          useStore.getState().undo((type, data) => {
            if (type === 'add') socket.emit('draw-element', data);
            else if (type === 'update') socket.emit('update-element', data);
            else if (type === 'delete') socket.emit('delete-elements', data);
          });
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
          e.preventDefault();
          useStore.getState().redo((type, data) => {
            if (type === 'add') socket.emit('draw-element', data);
            else if (type === 'update') socket.emit('update-element', data);
            else if (type === 'delete') socket.emit('delete-elements', data);
          });
        }
        if (e.key === 'Delete' || e.key === 'Backspace') {
          if (selectedElementIds.length > 0) {
            deleteElements(selectedElementIds);
            socket.emit('delete-elements', selectedElementIds);
          }
        }
      }
    };

    const handleKeyUp = (e) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
        document.body.style.cursor = 'default';
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [selectedElementIds, activeTool]);

  // DRAW GRID BACKGROUND LINES
  const drawGrid = (ctx, width, height, zoomVal, offset) => {
    ctx.save();
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
    ctx.lineWidth = 0.5;

    const gridSize = 40;
    
    // Calculate grid boundaries based on pan and zoom
    const startX = -offset.x / zoomVal;
    const startY = -offset.y / zoomVal;
    const endX = (width - offset.x) / zoomVal;
    const endY = (height - offset.y) / zoomVal;

    // Draw vertical lines
    for (let x = Math.floor(startX / gridSize) * gridSize; x < endX; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
      ctx.stroke();
    }

    // Draw horizontal lines
    for (let y = Math.floor(startY / gridSize) * gridSize; y < endY; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
      ctx.stroke();
    }

    ctx.restore();
  };

  // DRAW SELECTION OUTLINE AND CORNER GRAB HANDLES
  const drawSelectionOutline = (ctx, element, zoomVal) => {
    const { x, y, width, height, type } = element;
    if (['pencil', 'brush', 'eraser'].includes(type)) return;

    ctx.save();
    ctx.strokeStyle = '#3b66ff';
    ctx.lineWidth = 1.5 / zoomVal;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(x, y, width, height);

    // Draw 8 grab handle dots
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#3b66ff';
    ctx.lineWidth = 1.5 / zoomVal;
    ctx.setLineDash([]); // Reset dashed

    const size = 6 / zoomVal;
    const handles = [
      { x, y }, // tl
      { x: x + width, y }, // tr
      { x, y: y + height }, // bl
      { x: x + width, y: y + height }, // br
      { x: x + width / 2, y }, // t
      { x: x + width / 2, y: y + height }, // b
      { x, y: y + height / 2 }, // l
      { x: x + width, y: y + height / 2 } // r
    ];

    handles.forEach((h) => {
      ctx.beginPath();
      ctx.arc(h.x, h.y, size, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    });

    ctx.restore();
  };

  // CONVERT SCREEN CLICK COORDINATES TO INFINITE CANVAS POSITION
  const getCanvasCoords = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left - panOffset.x) / zoom;
    const y = (clientY - rect.top - panOffset.y) / zoom;
    return { x, y };
  };

  // MOUSE DOWN ROUTER
  const handleMouseDown = (e) => {
    if (textInputCoords) return; // Ignore clicks if writing text

    const { x, y } = getCanvasCoords(e.clientX, e.clientY);
    setStartMousePos({ x, y });
    setCurrentMousePos({ x, y });

    // Space panning override
    if (isSpacePressed || e.button === 1 || activeTool === 'pan') {
      setAction('panning');
      return;
    }

    if (activeTool === 'select') {
      // Find element under cursor (check in reverse order to click top elements first)
      const sorted = Object.values(elements).sort((a, b) => b.createdAt - a.createdAt);
      let foundEl = null;

      // 1. Check if we clicked a handle on an already selected element
      if (selectedElementIds.length > 0) {
        const primaryEl = elements[selectedElementIds[0]];
        if (primaryEl) {
          const handle = getResizeHandleUnderCursor(primaryEl, x, y, zoom);
          if (handle) {
            setAction('resizing');
            setSelectedHandle(handle);
            return;
          }
        }
      }

      // 2. Check if we hit test any shapes on the board
      for (const el of sorted) {
        if (hitTest(el, x, y)) {
          foundEl = el;
          break;
        }
      }

      if (foundEl) {
        setSelectedElementIds([foundEl.id]);
        setAction('moving');
      } else {
        setSelectedElementIds([]);
        setAction('none');
      }
    } else if (activeTool === 'text') {
      const rect = canvasRef.current.getBoundingClientRect();
      setTextInputCoords({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        canvasX: x,
        canvasY: y
      });
      setAction('none');
    } else {
      // Start drawing elements
      setAction('drawing');
      const elementId = `el_${Date.now()}`;
      
      const newEl = {
        id: elementId,
        type: activeTool,
        x: snapToGrid ? snapPosition(x) : x,
        y: snapToGrid ? snapPosition(y) : y,
        width: 0,
        height: 0,
        strokeColor,
        fillColor,
        opacity,
        strokeWidth,
        points: activeTool === 'pencil' || activeTool === 'brush' || activeTool === 'eraser' ? [{ x, y }] : null,
        createdAt: Date.now()
      };
      
      setTempDrawingElement(newEl);
    }
  };

  // MOUSE MOVE ROUTER (WITH THROTTLED COORDS TRANSMISSIONS)
  const lastEmitTime = useRef(0);
  const handleMouseMove = (e) => {
    const { x, y } = getCanvasCoords(e.clientX, e.clientY);
    setCurrentMousePos({ x, y });

    // Broadcast cursor movements to peers
    const now = Date.now();
    if (now - lastEmitTime.current > 40) { // Throttle cursor at ~25fps to save network traffic
      socket.emit('cursor-move', { x, y });
      lastEmitTime.current = now;
    }

    if (action === 'panning') {
      const dx = (x - startMousePos.x) * zoom;
      const dy = (y - startMousePos.y) * zoom;
      setPanOffset({
        x: panOffset.x + dx,
        y: panOffset.y + dy
      });
      return;
    }

    if (action === 'drawing' && tempDrawingElement) {
      const nextTemp = { ...tempDrawingElement };
      if (['pencil', 'brush', 'eraser'].includes(activeTool)) {
        nextTemp.points = [...nextTemp.points, { x, y }];
      } else {
        let width = x - startMousePos.x;
        let height = y - startMousePos.y;
        if (snapToGrid) {
          width = snapPosition(width);
          height = snapPosition(height);
        }
        nextTemp.width = width;
        nextTemp.height = height;
      }
      setTempDrawingElement(nextTemp);
    }

    if (action === 'moving' && selectedElementIds.length > 0) {
      const targetId = selectedElementIds[0];
      const el = elements[targetId];
      if (el) {
        let dx = x - startMousePos.x;
        let dy = y - startMousePos.y;
        
        let newX = el.x + dx;
        let newY = el.y + dy;

        if (snapToGrid) {
          newX = snapPosition(newX);
          newY = snapPosition(newY);
        }

        const updated = {
          ...el,
          x: newX,
          y: newY
        };

        // If it's a pencil line, we must shift all coordinate points offset
        if (['pencil', 'brush', 'eraser'].includes(el.type)) {
          updated.points = el.points.map(p => ({
            x: p.x + dx,
            y: p.y + dy
          }));
        }

        updateElement(updated);
        // Emit throttled update to peers
        socket.emit('update-element', updated);
        setStartMousePos({ x, y });
      }
    }

    if (action === 'resizing' && selectedElementIds.length > 0) {
      const targetId = selectedElementIds[0];
      const el = elements[targetId];
      if (el) {
        const updated = resizeElementMath(el, selectedHandle, x, y);
        updateElement(updated);
        socket.emit('update-element', updated);
      }
    }

    // Set cursor style when hovering handles in Selection Mode
    if (activeTool === 'select' && selectedElementIds.length > 0 && action === 'none') {
      const primaryEl = elements[selectedElementIds[0]];
      if (primaryEl) {
        const handle = getResizeHandleUnderCursor(primaryEl, x, y, zoom);
        if (handle) {
          document.body.style.cursor = getCursorForHandle(handle);
        } else {
          document.body.style.cursor = 'default';
        }
      }
    }
  };

  // RESIZE ELEMENT GEOMETRY LOGIC
  const resizeElementMath = (element, handle, cursorX, cursorY) => {
    let { x, y, width, height } = element;
    
    // Snap cursor inputs
    if (snapToGrid) {
      cursorX = snapPosition(cursorX);
      cursorY = snapPosition(cursorY);
    }

    switch (handle) {
      case 'tl':
        return { ...element, x: cursorX, y: cursorY, width: width + (x - cursorX), height: height + (y - cursorY) };
      case 'tr':
        return { ...element, y: cursorY, width: cursorX - x, height: height + (y - cursorY) };
      case 'bl':
        return { ...element, x: cursorX, width: width + (x - cursorX), height: cursorY - y };
      case 'br':
        return { ...element, width: cursorX - x, height: cursorY - y };
      case 't':
        return { ...element, y: cursorY, height: height + (y - cursorY) };
      case 'b':
        return { ...element, height: cursorY - y };
      case 'l':
        return { ...element, x: cursorX, width: width + (x - cursorX) };
      case 'r':
        return { ...element, width: cursorX - x };
      default:
        return element;
    }
  };

  // MOUSE UP BIND
  const handleMouseUp = () => {
    setAction('none');
    setSelectedHandle(null);

    if (action === 'drawing' && tempDrawingElement) {
      // Finalize elements size check
      const { type, width, height, points } = tempDrawingElement;
      const isValid = ['pencil', 'brush', 'eraser'].includes(type)
        ? (points && points.length > 1)
        : (Math.abs(width) > 2 || Math.abs(height) > 2);

      if (isValid) {
        addElement(tempDrawingElement);
        socket.emit('draw-element', tempDrawingElement);
      }
      setTempDrawingElement(null);
    }
  };

  // ZOOM SCROLL SUPPORT
  const handleWheel = (e) => {
    e.preventDefault();
    const zoomFactor = 1.05;
    const nextZoom = e.deltaY < 0 ? zoom * zoomFactor : zoom / zoomFactor;
    
    // Keep within boundaries
    setZoom(nextZoom);
  };

  // TEXT SUBMIT AREA CLOSURE
  const handleTextSubmit = () => {
    if (!textInputValue.trim() || !textInputCoords) {
      setTextInputCoords(null);
      setTextInputValue('');
      return;
    }

    const textId = `el_${Date.now()}`;
    const fontHeight = strokeWidth * 4 + 16;
    
    // Estimate width based on lines
    const lines = textInputValue.split('\n');
    const canvasText = textareaRef.current;
    
    // Create element width measurements
    const longestLine = lines.reduce((a, b) => a.length > b.length ? a : b, '');
    const estimatedWidth = longestLine.length * (strokeWidth * 3 + 8);
    const estimatedHeight = lines.length * fontHeight;

    const newTextElement = {
      id: textId,
      type: 'text',
      x: textInputCoords.canvasX,
      y: textInputCoords.canvasY,
      width: estimatedWidth,
      height: estimatedHeight,
      strokeColor,
      fillColor: 'transparent',
      opacity,
      strokeWidth,
      text: textInputValue,
      createdAt: Date.now()
    };

    addElement(newTextElement);
    socket.emit('draw-element', newTextElement);

    // Reset local
    setTextInputCoords(null);
    setTextInputValue('');
    setActiveTool('select'); // Default back to cursor
  };

  return (
    <div
      ref={containerRef}
      className={`w-full h-full relative cursor-default ${
        canvasBg === '#0f172a' || canvasBg === '#1e293b' ? 'dark' : ''
      }`}
      style={{ backgroundColor: canvasBg }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onWheel={handleWheel}
    >
      <canvas ref={canvasRef} id="whiteboard-canvas" className="block w-full h-full" />

      {/* TEXT AREA MODAL WRAPPER */}
      {textInputCoords && (
        <textarea
          ref={textareaRef}
          value={textInputValue}
          onChange={(e) => setTextInputValue(e.target.value)}
          onBlur={handleTextSubmit}
          onKeyDown={(e) => {
            if (e.key === 'Escape') handleTextSubmit();
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleTextSubmit();
            }
          }}
          autoFocus
          className="absolute z-40 p-1 bg-transparent border border-dashed border-brand-500 rounded focus:outline-none font-sans font-medium"
          style={{
            left: `${textInputCoords.x}px`,
            top: `${textInputCoords.y}px`,
            color: strokeColor,
            font: `${strokeWidth * 4 + 12}px sans-serif`,
            lineHeight: `${strokeWidth * 4 + 16}px`,
            minWidth: '150px',
            resize: 'both'
          }}
        />
      )}

      {/* PEER LIVE CURSORS OVERLAY */}
      {!presentationMode && Object.entries(cursors).map(([socketId, coords]) => {
        const collab = collaborators[socketId];
        if (!collab) return null;
        
        // Convert canvas relative coords to current client screens coords
        const screenX = coords.x * zoom + panOffset.x;
        const screenY = coords.y * zoom + panOffset.y;

        return (
          <div
            key={socketId}
            className="absolute z-20 pointer-events-none flex flex-col items-start transition-all duration-75"
            style={{
              left: `${screenX}px`,
              top: `${screenY}px`,
            }}
          >
            <FiMove className="w-5 h-5 -mt-1 -ml-1 filter drop-shadow-md" style={{ color: collab.color }} />
            <div
              className="text-[10px] text-white font-bold py-0.5 px-2 rounded-md shadow-md ml-3 -mt-1"
              style={{ backgroundColor: collab.color }}
            >
              {collab.userName}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default Canvas;
