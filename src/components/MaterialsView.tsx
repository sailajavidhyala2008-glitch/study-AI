import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  FileText,
  Layers,
  ListChecks,
  Loader2,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import type { StudyMaterial } from '../types.ts';
import { apiRequest, formatBytes, formatDateShort } from '../lib/api.ts';

interface MaterialsViewProps {
  materials: StudyMaterial[];
  isDemo: boolean;
  onMaterialAdded: (material: StudyMaterial) => void;
  onMaterialDeleted: (id: number) => void;
  onQuickGenerate: (tab: 'summaries' | 'flashcards' | 'quizzes', material: StudyMaterial) => void;
}

export function MaterialsView({
  materials,
  isDemo,
  onMaterialAdded,
  onMaterialDeleted,
  onQuickGenerate,
}: MaterialsViewProps) {
  const [inputTab, setInputTab] = useState<'upload' | 'paste'>('upload');
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewMaterial, setPreviewMaterial] = useState<StudyMaterial | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (file: File | null) => {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.pdf') && !lower.endsWith('.docx') && !lower.endsWith('.txt')) {
      setError('Unsupported file format. Please select a PDF, DOCX, or TXT file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File size exceeds the 10 MB limit.');
      return;
    }
    setError(null);
    setStatusMessage(null);
    setSelectedFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.(pdf|docx|txt)$/i, '').replace(/[_-]+/g, ' ').trim());
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0] ?? null;
    handleFileSelect(dropped);
  };

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);

    if (isDemo) {
      setError('Uploading and parsing files is disabled in Sample Demo Mode. Sign in with Google to upload your own study materials.');
      return;
    }

    if (inputTab === 'upload') {
      if (!selectedFile) {
        setError('Please choose a PDF, DOCX, or TXT file first.');
        return;
      }
      setUploading(true);
      try {
        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('title', title.trim());
        formData.append('subject', subject.trim() || 'General Studies');
        const res = await apiRequest<{ material: StudyMaterial }>('/api/materials/upload', {
          method: 'POST',
          body: formData,
        });
        onMaterialAdded(res.material);
        setStatusMessage(`Uploaded "${res.material.fileName}" and extracted ${res.material.wordCount.toLocaleString()} words.`);
        setSelectedFile(null);
        setTitle('');
        setSubject('');
        if (fileInputRef.current) fileInputRef.current.value = '';
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to upload file.');
      } finally {
        setUploading(false);
      }
    } else {
      if (title.trim().length < 2 || pasteText.trim().length < 30) {
        setError('Please enter a title and at least 30 characters of study notes.');
        return;
      }
      setUploading(true);
      try {
        const res = await apiRequest<{ material: StudyMaterial }>('/api/materials/paste', {
          method: 'POST',
          body: JSON.stringify({
            title: title.trim(),
            subject: subject.trim() || 'General Studies',
            text: pasteText.trim(),
          }),
        });
        onMaterialAdded(res.material);
        setStatusMessage(`Saved "${res.material.title}" (${res.material.wordCount.toLocaleString()} words).`);
        setTitle('');
        setSubject('');
        setPasteText('');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to save study notes.');
      } finally {
        setUploading(false);
      }
    }
  };

  const handleDelete = async (id: number, name: string) => {
    setError(null);
    if (isDemo) {
      setError('Deleting sample data is disabled in Demo Mode.');
      return;
    }
    try {
      await apiRequest(`/api/materials/${id}`, { method: 'DELETE' });
      onMaterialDeleted(id);
      if (previewMaterial?.id === id) setPreviewMaterial(null);
      setStatusMessage(`Deleted "${name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete document.');
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F1E3D] tracking-tight">
          Upload Study Materials
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Upload PDF, DOCX, or TXT lecture files to extract text and turn them into summaries, flashcards, and practice quizzes.
        </p>
      </div>

      {/* Upload Form Card */}
      <form onSubmit={handleUploadSubmit} className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="inline-flex p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setInputTab('upload');
                setError(null);
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                inputTab === 'upload'
                  ? 'bg-white text-[#0F1E3D] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F1E3D]'
              }`}
            >
              Upload File (PDF / DOCX / TXT)
            </button>
            <button
              type="button"
              onClick={() => {
                setInputTab('paste');
                setError(null);
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                inputTab === 'paste'
                  ? 'bg-white text-[#0F1E3D] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F1E3D]'
              }`}
            >
              Paste Study Notes
            </button>
          </div>
          <span className="text-xs text-slate-500">Maximum file size: 10 MB</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="material-title" className="block text-xs font-semibold text-[#0F1E3D] mb-1.5">
              Document Title
            </label>
            <input
              id="material-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Microeconomics Chapter 4"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30 focus:border-[#6D28D9]"
            />
          </div>
          <div>
            <label htmlFor="material-subject" className="block text-xs font-semibold text-[#0F1E3D] mb-1.5">
              Subject
            </label>
            <input
              id="material-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Biology, Computer Science"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30 focus:border-[#6D28D9]"
            />
          </div>
        </div>

        {inputTab === 'upload' ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`rounded-xl border-2 border-dashed p-8 sm:p-10 text-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-[#6D28D9] bg-[#F5F3FF]'
                : 'border-slate-300 hover:border-[#0284C7] bg-[#F7F9FC]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              onChange={(e) => handleFileSelect(e.target.files?.[0] ?? null)}
            />
            <div className="w-12 h-12 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center mx-auto mb-3">
              <UploadCloud className="w-6 h-6" />
            </div>
            {selectedFile ? (
              <div>
                <p className="text-sm font-semibold text-[#0F1E3D]">{selectedFile.name}</p>
                <p className="text-xs text-slate-500 mt-1 tabular-nums">
                  {formatBytes(selectedFile.size)} · Ready to extract text
                </p>
              </div>
            ) : (
              <div>
                <p className="text-sm font-semibold text-[#0F1E3D]">
                  Drag and drop your file here, or click to browse
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Supported formats: PDF, DOCX, and TXT
                </p>
              </div>
            )}
          </div>
        ) : (
          <div>
            <label htmlFor="paste-notes" className="block text-xs font-semibold text-[#0F1E3D] mb-1.5">
              Lecture Notes or Textbook Excerpt
            </label>
            <textarea
              id="paste-notes"
              rows={7}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Paste your lecture transcript, study outline, or chapter notes here..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30 focus:border-[#6D28D9] resize-y"
            />
          </div>
        )}

        {error && (
          <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}
        {statusMessage && (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={uploading}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F1E3D] hover:bg-[#172B54] rounded-lg transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
            {uploading ? 'Extracting text...' : inputTab === 'upload' ? 'Upload & Extract Text' : 'Save Study Notes'}
          </button>
        </div>
      </form>

      {/* Library List */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#0F1E3D]">
            Your Study Library ({materials.length})
          </h2>
        </div>

        {materials.length === 0 ? (
          <div className="p-10 text-center">
            <FileText className="w-9 h-9 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-medium text-[#0F1E3D]">No materials uploaded yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Upload your first lecture document above to unlock AI summaries, flashcards, and quizzes.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {materials.map((m) => (
              <div key={m.id} className="p-5 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors">
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-lg bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#0F1E3D] truncate">{m.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {m.subject} <span aria-hidden="true">·</span> {m.fileName}{' '}
                        <span aria-hidden="true">·</span> {m.fileType.toUpperCase()}{' '}
                        <span aria-hidden="true">·</span>{' '}
                        <span className="tabular-nums">{m.wordCount.toLocaleString()} words</span>{' '}
                        <span aria-hidden="true">·</span> {formatDateShort(m.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onQuickGenerate('summaries', m)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#6D28D9] bg-[#F5F3FF] hover:bg-[#EDE9FE] rounded-lg cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Summary
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickGenerate('flashcards', m)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0284C7] bg-[#F0F9FF] hover:bg-[#E0F2FE] rounded-lg cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Flashcards
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickGenerate('quizzes', m)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F1E3D] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    <ListChecks className="w-3.5 h-3.5" />
                    Quiz
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMaterial(m)}
                    className="p-1.5 text-slate-500 hover:text-[#0F1E3D] hover:bg-slate-100 rounded-lg cursor-pointer"
                    title="Preview extracted text"
                    aria-label={`Preview ${m.title}`}
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(m.id, m.title)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                    title="Delete material"
                    aria-label={`Delete ${m.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Extracted Text Preview Drawer/Modal */}
      {previewMaterial && (
        <div className="fixed inset-0 z-50 bg-[#0F1E3D]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F1E3D]">
                  {previewMaterial.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {previewMaterial.fileName} · {previewMaterial.wordCount.toLocaleString()} extracted words
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewMaterial(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto text-sm text-slate-700 whitespace-pre-wrap leading-relaxed font-sans">
              {previewMaterial.extractedText}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
