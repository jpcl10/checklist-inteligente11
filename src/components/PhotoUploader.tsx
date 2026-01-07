import { useRef, useState } from 'react';
import { X, Loader2, Camera } from 'lucide-react';
import { useToastStore } from '@/store/toastStore';
import { compressImage } from '@/utils/images';

export function PhotoUploader({
  photos,
  onPhotosChange,
  label = 'Adicionar Evidência',
}: {
  photos: string[];
  onPhotosChange: (photos: string[]) => void;
  label?: string;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const addToast = useToastStore((s) => s.add);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setIsCompressing(true);
      const newPhotos = [...photos];
      try {
        for (let i = 0; i < e.target.files.length; i++) {
          const file = e.target.files[i];
          const compressedBase64 = await compressImage(file);
          newPhotos.push(compressedBase64);
        }
        onPhotosChange(newPhotos);
      } catch {
        addToast({ type: 'error', message: 'Erro ao processar imagem.' });
      } finally {
        setIsCompressing(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    }
  };

  const removePhoto = (index: number) => {
    const newPhotos = [...photos];
    newPhotos.splice(index, 1);
    onPhotosChange(newPhotos);
  };

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-2">
        <label className="block text-sm font-medium text-app-muted">{label}</label>
      </div>
      <div className="flex flex-wrap gap-2 mb-2">
        {photos.map((photo, index) => (
          <div
            key={index}
            className="relative w-20 h-20 rounded-lg overflow-hidden border border-app-border group"
          >
            <img src={photo} alt={`Evidência ${index + 1}`} className="w-full h-full object-cover" />
            <button
              onClick={() => removePhoto(index)}
              className="absolute top-0 right-0 bg-red-500 text-white p-1 rounded-bl-lg opacity-80 hover:opacity-100"
            >
              <X size={12} />
            </button>
          </div>
        ))}
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isCompressing}
          className="w-20 h-20 rounded-lg border-2 border-dashed border-app-border flex flex-col items-center justify-center text-app-primary hover:bg-app-primary/10 transition-colors"
        >
          {isCompressing ? (
            <Loader2 size={20} className="animate-spin" />
          ) : (
            <>
              <Camera size={20} />
              <span className="text-[10px] mt-1 font-medium text-center leading-tight">Foto</span>
            </>
          )}
        </button>
      </div>
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileSelect}
      />
    </div>
  );
}
