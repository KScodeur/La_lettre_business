import React, { useState } from 'react';
import { X, Upload, FileSpreadsheet, Download, Check, AlertCircle, Loader2 } from 'lucide-react';

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (file: File) => Promise<void>;
  onDownloadTemplate: () => void;
  importing?: boolean;
  importResult?: { total: number; created: number; skipped: number; errors?: any[] } | null;
}

const CsvImportModal: React.FC<CsvImportModalProps> = ({
  isOpen,
  onClose,
  onImport,
  onDownloadTemplate,
  importing = false,
  importResult,
}) => {
  const [file, setFile] = useState<File | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected && selected.name.endsWith('.csv')) {
      setFile(selected);
    }
  };

  const handleImport = () => {
    if (file) {
      onImport(file);
    }
  };

  const handleClose = () => {
    setFile(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 rounded-lg">
              <FileSpreadsheet className="w-5 h-5 text-emerald-700" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-lg">Importer des Affiliations (CSV)</h3>
              <p className="text-xs text-slate-500">Créez plusieurs affiliations en une fois</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Template Download */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-blue-100 rounded-lg mt-1">
                <Download className="w-4 h-4 text-blue-700" />
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-slate-900 text-sm mb-1">Template CSV</h4>
                <p className="text-xs text-slate-600 mb-3">
                  Téléchargez le template pour voir le format attendu
                </p>
                <button
                  onClick={onDownloadTemplate}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 flex items-center gap-2"
                >
                  <Download className="w-3 h-3" />
                  Télécharger le template
                </button>
              </div>
            </div>
          </div>

          {/* File Upload */}
          {!importResult && (
            <div className="space-y-3">
              <label className="block">
                <span className="text-sm font-bold text-slate-900">Fichier CSV</span>
                <span className="text-slate-500 text-xs ml-2">(Max 5MB)</span>
              </label>
              <div className="border-2 border-dashed border-slate-200 rounded-xl p-8 text-center hover:border-emerald-300 transition-colors bg-slate-50/50">
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="hidden"
                  id="csv-upload"
                  disabled={importing}
                />
                <label
                  htmlFor="csv-upload"
                  className={`cursor-pointer flex flex-col items-center gap-3 ${importing ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <div className="p-4 bg-emerald-100 rounded-xl">
                    <Upload className="w-8 h-8 text-emerald-700" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {file ? file.name : 'Cliquez pour sélectionner un fichier'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">ou glissez-déposez un fichier CSV ici</p>
                  </div>
                </label>
              </div>

              {/* File Format Info */}
              <div className="bg-slate-50 rounded-lg p-3 text-xs space-y-1">
                <p className="font-bold text-slate-700 mb-2">Colonnes requises :</p>
                <ul className="text-slate-600 space-y-1">
                  <li><code className="bg-slate-200 px-1 rounded">title</code> - Titre de l'offre (min 3 caractères)</li>
                  <li><code className="bg-slate-200 px-1 rounded">body</code> - Description (min 10 caractères)</li>
                  <li><code className="bg-slate-200 px-1 rounded">url</code> - URL de destination (obligatoire)</li>
                  <li><code className="bg-slate-200 px-1 rounded">cta</code> - Texte du bouton (défaut: "En savoir plus")</li>
                  <li><code className="bg-slate-200 px-1 rounded">image</code> - URL de l'image (optionnel)</li>
                  <li><code className="bg-slate-200 px-1 rounded">countries</code> - Pays séparés par virgule (défaut: "All")</li>
                  <li><code className="bg-slate-200 px-1 rounded">departments</code> - Départements séparés par virgule (défaut: "All")</li>
                  <li><code className="bg-slate-200 px-1 rounded">priority</code> - Priorité 1-10 (défaut: 5)</li>
                  <li><code className="bg-slate-200 px-1 rounded">active</code> - true/false (défaut: true)</li>
                  <li><code className="bg-slate-200 px-1 rounded">rotation</code> - true/false (défaut: true)</li>
                </ul>
              </div>
            </div>
          )}

          {/* Import Result */}
          {importResult && (
            <div className="space-y-4">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-emerald-100 rounded-lg">
                    <Check className="w-5 h-5 text-emerald-700" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">Import terminé !</h4>
                    <p className="text-xs text-slate-600">
                      {importResult.created} créée(s) / {importResult.total} totale(s)
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-white rounded-lg p-3">
                    <p className="text-2xl font-extrabold text-emerald-600">{importResult.created}</p>
                    <p className="text-xs text-slate-600">Créées</p>
                  </div>
                  <div className="bg-white rounded-lg p-3">
                    <p className="text-2xl font-extrabold text-amber-600">{importResult.skipped}</p>
                    <p className="text-xs text-slate-600">Ignorées</p>
                  </div>
                  <div className="bg-white rounded-lg p-3">
                    <p className="text-2xl font-extrabold text-slate-700">{importResult.total}</p>
                    <p className="text-xs text-slate-600">Total</p>
                  </div>
                </div>
              </div>

              {importResult.errors && importResult.errors.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 bg-amber-100 rounded-lg">
                      <AlertCircle className="w-5 h-5 text-amber-700" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900">Erreurs ({importResult.errors.length})</h4>
                    </div>
                  </div>
                  <div className="max-h-40 overflow-y-auto space-y-2">
                    {importResult.errors.map((error, idx) => (
                      <div key={idx} className="bg-white rounded-lg p-2 text-xs">
                        <p className="font-bold text-amber-700">Ligne {error.row}</p>
                        <p className="text-slate-600">{error.error}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
          {importResult ? (
            <>
              <button
                onClick={handleClose}
                className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold hover:bg-slate-800"
              >
                Fermer
              </button>
              <button
                onClick={() => {
                  setFile(null);
                  onImport(new Promise(() => {})); // Reset by passing empty promise
                }}
                className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-bold hover:bg-slate-50"
              >
                Nouvel import
              </button>
            </>
          ) : (
            <>
              <button
                onClick={handleClose}
                className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-bold hover:bg-slate-50"
                disabled={importing}
              >
                Annuler
              </button>
              <button
                onClick={handleImport}
                disabled={!file || importing}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-bold hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {importing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Import en cours...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    Importer
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CsvImportModal;
