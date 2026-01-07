import React, { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from './Button';

export const SignaturePad = ({ onSave }: { onSave: (data: string) => void }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const instructionsId = 'signature-instructions';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = 200 * dpr;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(dpr, dpr);
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#000000';
      }
    }
  }, []);

  const startDrawing = (e: React.PointerEvent) => {
    setIsDrawing(true);
    setHasSignature(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getPointer(e, canvas);
    ctx.beginPath();
    ctx.moveTo(x, y);
    canvas.setPointerCapture(e.pointerId);
  };

  const draw = (e: React.PointerEvent) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getPointer(e, canvas);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = (e: React.PointerEvent) => {
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {}
    }
  };

  const getPointer = (e: React.PointerEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const clear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (canvas && hasSignature) {
      onSave(canvas.toDataURL('image/png'));
    }
  };

  return (
    <div className="border border-app-border rounded-lg p-3 bg-app-card/50">
      <p id={instructionsId} className="text-sm text-app-muted mb-2 font-bold uppercase">
        Assine no quadro abaixo:
      </p>
      <canvas
        ref={canvasRef}
        className="w-full bg-white border border-app-border rounded shadow-inner touch-none cursor-crosshair"
        aria-label="Área de assinatura. Use mouse ou toque para desenhar."
        aria-describedby={instructionsId}
        onPointerDown={startDrawing}
        onPointerMove={draw}
        onPointerUp={stopDrawing}
        onPointerLeave={stopDrawing}
      />
      <div className="flex justify-end mt-2">
        <Button
          onClick={clear}
          variant="ghost"
          className="text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 px-3 py-1"
        >
          <Trash2 size={16} className="mr-1" /> Limpar
        </Button>
        <Button
          onClick={handleSave}
          disabled={!hasSignature}
          className="ml-2 px-4 py-1 text-sm"
        >
          Salvar Assinatura
        </Button>
      </div>
    </div>
  );
};
