// Canvas math & rendering helpers for custom HTML5 whiteboard engine

// DRAW SHAPE
export const drawElement = (ctx, element) => {
  const { type, x, y, width, height, strokeColor, fillColor, strokeWidth, opacity, points, text } = element;
  
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = fillColor;
  ctx.lineWidth = strokeWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (type) {
    case 'rect':
      ctx.beginPath();
      ctx.rect(x, y, width, height);
      if (fillColor !== 'transparent') ctx.fill();
      ctx.stroke();
      break;

    case 'circle':
      ctx.beginPath();
      const radiusX = Math.abs(width) / 2;
      const radiusY = Math.abs(height) / 2;
      const centerX = x + width / 2;
      const centerY = y + height / 2;
      ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, 2 * Math.PI);
      if (fillColor !== 'transparent') ctx.fill();
      ctx.stroke();
      break;

    case 'line':
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + width, y + height);
      ctx.stroke();
      break;

    case 'arrow':
      drawArrow(ctx, x, y, x + width, y + height, strokeWidth);
      break;

    case 'pencil':
    case 'brush':
    case 'eraser':
      if (!points || points.length === 0) break;
      
      // If eraser, apply destination-out composition
      if (type === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)'; // Must be solid to erase
      } else if (type === 'brush') {
        ctx.lineWidth = strokeWidth * 3; // Brush is thicker
      }

      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      
      // Quadratic curves for smooth freehand drawing
      for (let i = 1; i < points.length - 1; i++) {
        const xc = (points[i].x + points[i + 1].x) / 2;
        const yc = (points[i].y + points[i + 1].y) / 2;
        ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
      }
      
      if (points.length > 1) {
        ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
      }
      ctx.stroke();
      break;

    case 'text':
      if (!text) break;
      ctx.font = `${strokeWidth * 4 + 12}px sans-serif`;
      ctx.textBaseline = 'top';
      ctx.fillStyle = strokeColor;
      
      // Handle multi-line texts
      const lines = text.split('\n');
      const lineHeight = strokeWidth * 4 + 16;
      lines.forEach((line, index) => {
        ctx.fillText(line, x, y + index * lineHeight);
      });
      break;
  }

  ctx.restore();
};

// Math for drawing directional arrow heads
const drawArrow = (ctx, fromx, fromy, tox, toy, width) => {
  const headlen = 10 + width * 2; // length of head in pixels
  const angle = Math.atan2(toy - fromy, tox - fromx);
  
  ctx.beginPath();
  ctx.moveTo(fromx, fromy);
  ctx.lineTo(tox, toy);
  ctx.stroke();

  // Draw arrow head
  ctx.beginPath();
  ctx.moveTo(tox, toy);
  ctx.lineTo(tox - headlen * Math.cos(angle - Math.PI / 6), toy - headlen * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(tox - headlen * Math.cos(angle + Math.PI / 6), toy - headlen * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fillStyle = ctx.strokeStyle;
  ctx.fill();
};

// HIT TEST CALCULATIONS (Screen coordinates intersection)
export const hitTest = (element, px, py) => {
  const { type, x, y, width, height, points } = element;
  
  switch (type) {
    case 'rect':
      const minX = Math.min(x, x + width);
      const maxX = Math.max(x, x + width);
      const minY = Math.min(y, y + height);
      const maxY = Math.max(y, y + height);
      return px >= minX && px <= maxX && py >= minY && py <= maxY;

    case 'circle':
      const cx = x + width / 2;
      const cy = y + height / 2;
      const rx = Math.abs(width) / 2;
      const ry = Math.abs(height) / 2;
      if (rx === 0 || ry === 0) return false;
      const dist = Math.pow(px - cx, 2) / Math.pow(rx, 2) + Math.pow(py - cy, 2) / Math.pow(ry, 2);
      return dist <= 1;

    case 'line':
    case 'arrow':
      return distanceToSegment(px, py, x, y, x + width, y + height) < 8;

    case 'pencil':
    case 'brush':
    case 'eraser':
      if (!points || points.length === 0) return false;
      for (let i = 0; i < points.length - 1; i++) {
        if (distanceToSegment(px, py, points[i].x, points[i].y, points[i + 1].x, points[i + 1].y) < 10) {
          return true;
        }
      }
      return false;

    case 'text':
      const textMinX = Math.min(x, x + width);
      const textMaxX = Math.max(x, x + width);
      const textMinY = Math.min(y, y + height);
      const textMaxY = Math.max(y, y + height);
      return px >= textMinX && px <= textMaxX && py >= textMinY && py <= textMaxY;

    default:
      return false;
  }
};

// Minimum distance from point to line segment math helper
const distanceToSegment = (x, y, x1, y1, x2, y2) => {
  const A = x - x1;
  const B = y - y1;
  const C = x2 - x1;
  const D = y2 - y1;

  const dot = A * C + B * D;
  const lenSq = C * C + D * D;
  let param = -1;
  
  if (lenSq !== 0) param = dot / lenSq;

  let xx, yy;

  if (param < 0) {
    xx = x1;
    yy = y1;
  } else if (param > 1) {
    xx = x2;
    yy = y2;
  } else {
    xx = x1 + param * C;
    yy = y1 + param * D;
  }

  const dx = x - xx;
  const dy = y - yy;
  return Math.sqrt(dx * dx + dy * dy);
};

// GET RESIZE HANDLE UNDER MOUSE CURSOR
export const getResizeHandleUnderCursor = (element, px, py, zoom) => {
  const { type, x, y, width, height } = element;
  
  // Freehand elements can only be moved, not resized individually using corner pins
  if (['pencil', 'brush', 'eraser'].includes(type)) return null;

  const size = 8 / zoom; // Scale box size relative to zoom level
  const handles = {
    tl: { x, y },
    tr: { x: x + width, y },
    bl: { x, y: y + height },
    br: { x: x + width, y: y + height },
    t: { x: x + width / 2, y },
    b: { x: x + width / 2, y: y + height },
    l: { x, y: y + height / 2 },
    r: { x: x + width, y: y + height / 2 }
  };

  for (const [key, pos] of Object.entries(handles)) {
    if (px >= pos.x - size && px <= pos.x + size && py >= pos.y - size && py <= pos.y + size) {
      return key;
    }
  }

  return null;
};

// RESIZE HANDLER CURSOR MAPS
export const getCursorForHandle = (handle) => {
  switch (handle) {
    case 'tl':
    case 'br':
      return 'nwse-resize';
    case 'tr':
    case 'bl':
      return 'nesw-resize';
    case 't':
    case 'b':
      return 'ns-resize';
    case 'l':
    case 'r':
      return 'ew-resize';
    default:
      return 'default';
  }
};

// SNAP MATH
export const snapPosition = (val, step = 16) => {
  return Math.round(val / step) * step;
};

// EXPORT TO SVG UTILS
export const exportToSVG = (elements, canvasBg) => {
  const elementsArray = Object.values(elements);
  if (elementsArray.length === 0) return '';

  // Get board dimensions
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  
  elementsArray.forEach(el => {
    if (['pencil', 'brush', 'eraser'].includes(el.type) && el.points) {
      el.points.forEach(p => {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      });
    } else {
      const elMinX = Math.min(el.x, el.x + el.width);
      const elMinY = Math.min(el.y, el.y + el.height);
      const elMaxX = Math.max(el.x, el.x + el.width);
      const elMaxY = Math.max(el.y, el.y + el.height);
      
      if (elMinX < minX) minX = elMinX;
      if (elMinY < minY) minY = elMinY;
      if (elMaxX > maxX) maxX = elMaxX;
      if (elMaxY > maxY) maxY = elMaxY;
    }
  });

  // Margins
  minX -= 20;
  minY -= 20;
  maxX += 20;
  maxY += 20;

  const width = maxX - minX;
  const height = maxY - minY;

  let svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${width} ${height}" width="${width}" height="${height}">`;
  svgContent += `<rect x="${minX}" y="${minY}" width="${width}" height="${height}" fill="${canvasBg}" />`;

  elementsArray.forEach(el => {
    const opacity = el.opacity;
    const stroke = el.strokeColor;
    const fill = el.fillColor === 'transparent' ? 'none' : el.fillColor;
    const strokeW = el.strokeWidth;

    switch (el.type) {
      case 'rect':
        svgContent += `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" stroke="${stroke}" fill="${fill}" stroke-width="${strokeW}" opacity="${opacity}" />`;
        break;
      case 'circle':
        const rx = Math.abs(el.width) / 2;
        const ry = Math.abs(el.height) / 2;
        svgContent += `<ellipse cx="${el.x + el.width / 2}" cy="${el.y + el.height / 2}" rx="${rx}" ry="${ry}" stroke="${stroke}" fill="${fill}" stroke-width="${strokeW}" opacity="${opacity}" />`;
        break;
      case 'line':
        svgContent += `<line x1="${el.x}" y1="${el.y}" x2="${el.x + el.width}" y2="${el.y + el.height}" stroke="${stroke}" stroke-width="${strokeW}" opacity="${opacity}" />`;
        break;
      case 'arrow':
        svgContent += `<line x1="${el.x}" y1="${el.y}" x2="${el.x + el.width}" y2="${el.y + el.height}" stroke="${stroke}" stroke-width="${strokeW}" opacity="${opacity}" marker-end="url(#arrow)" />`;
        break;
      case 'pencil':
      case 'brush':
        if (!el.points || el.points.length === 0) break;
        let d = `M ${el.points[0].x} ${el.points[0].y}`;
        for (let i = 1; i < el.points.length; i++) {
          d += ` L ${el.points[i].x} ${el.points[i].y}`;
        }
        const widthMultiplier = el.type === 'brush' ? 3 : 1;
        svgContent += `<path d="${d}" stroke="${stroke}" fill="none" stroke-width="${strokeW * widthMultiplier}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}" />`;
        break;
      case 'text':
        if (!el.text) break;
        const size = el.strokeWidth * 4 + 12;
        const textLines = el.text.split('\n');
        textLines.forEach((line, idx) => {
          svgContent += `<text x="${el.x}" y="${el.y + idx * (size + 4)}" font-family="sans-serif" font-size="${size}px" fill="${stroke}" opacity="${opacity}">${line}</text>`;
        });
        break;
    }
  });

  svgContent += '</svg>';
  return svgContent;
};
