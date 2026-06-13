import { useState, useRef } from 'react';
import { Upload, X, FileText } from 'lucide-react';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  accept?: string;
  maxSizeMB?: number;
  currentFileName?: string;
}

export default function FileUpload({
  onFileSelect,
  accept = '*',
  maxSizeMB = 10,
  currentFileName,
}: FileUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    setError('');
    if (file.size > maxSizeMB * 1024 * 1024) {
      setError(`File quá lớn. Tối đa ${maxSizeMB}MB.`);
      return;
    }
    setSelectedFile(file);
    onFileSelect(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setError('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const displayName = selectedFile?.name || currentFileName;

  return (
    <div>
      {displayName ? (
        <div className="flex items-center gap-3 p-4 bg-bg-primary border border-border rounded-xl">
          <FileText className="w-8 h-8 text-accent-primary shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-text-primary truncate">{displayName}</p>
            {selectedFile && (
              <p className="text-xs text-text-muted mt-0.5">
                {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
              </p>
            )}
          </div>
          <button
            onClick={removeFile}
            className="p-1.5 hover:bg-bg-hover rounded-lg text-text-muted hover:text-danger transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div
          className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer ${
            dragActive
              ? 'border-accent-primary bg-accent-primary/5'
              : 'border-border hover:border-border-light hover:bg-bg-primary/50'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            onChange={handleChange}
            className="hidden"
          />
          <Upload className={`w-10 h-10 mx-auto mb-3 ${dragActive ? 'text-accent-primary' : 'text-text-muted'}`} />
          <p className="text-sm text-text-secondary">
            <span className="font-medium text-accent-primary">Nhấn để chọn file</span> hoặc kéo thả vào đây
          </p>
          <p className="text-xs text-text-muted mt-1">Tối đa {maxSizeMB}MB</p>
        </div>
      )}

      {error && (
        <p className="text-sm text-danger mt-2">{error}</p>
      )}
    </div>
  );
}
