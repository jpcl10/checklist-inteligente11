import { useRef, useState } from 'react';
import { Loader2, Square, Mic } from 'lucide-react';
import { useToastStore } from '@/store/toastStore';
import { useAuthStore } from '@/store/authStore';

export function VoiceRecorder({
  onTranscription,
  label = 'Ditar',
  mode = 'text',
  promptContext = '',
}: {
  onTranscription: (result: any) => void;
  label?: string;
  mode?: 'text' | 'json';
  promptContext?: string;
}) {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const addToast = useToastStore((s) => s.add);
  const token = useAuthStore((s) => s.token);
  const tenantId = useAuthStore((s) => s.tenantId);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };
      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        await processAudio(audioBlob);
        stream.getTracks().forEach((track) => track.stop());
      };
      mediaRecorder.start();
      setIsRecording(true);
    } catch {
      addToast({ type: 'error', message: 'Erro ao acessar o microfone. Verifique as permissões.' });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsProcessing(true);
    }
  };

  const processAudio = async (blob: Blob) => {
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          const base64 = result.split(',')[1];
          resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(tenantId ? { 'X-Tenant-Id': tenantId } : {}),
        },
        body: JSON.stringify({ mimeType: 'audio/webm', base64Data }),
      });
      if (!res.ok) throw new Error('Falha na extração via servidor');
      const data = await res.json();
      onTranscription(data);
    } catch {
      addToast({ type: 'error', message: 'Erro ao processar áudio. Tente novamente.' });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <button
      onClick={isRecording ? stopRecording : startRecording}
      disabled={isProcessing}
      className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-all ${
        isRecording
          ? 'bg-red-500/20 text-red-400 animate-pulse border border-red-500/50'
          : isProcessing
            ? 'bg-white/10 text-app-muted cursor-wait'
            : 'bg-app-primary/10 text-app-primary hover:bg-app-primary/20 border border-app-primary/30'
      }`}
      type="button"
      title={promptContext ? `Contexto: ${promptContext}` : undefined}
      data-mode={mode}
    >
      {isProcessing ? (
        <Loader2 size={14} className="animate-spin" />
      ) : isRecording ? (
        <Square size={14} className="fill-current" />
      ) : (
        <Mic size={14} />
      )}
      {isRecording ? 'Parar' : isProcessing ? 'Processando...' : label}
    </button>
  );
}
