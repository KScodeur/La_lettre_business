import React, { useState, useEffect } from 'react';
import { Editor } from '@tinymce/tinymce-react';
import { Code, Eye, HelpCircle, Book, Type, Image as ImageIcon, Layout, Palette } from 'lucide-react';

// Types des variables disponibles dans les templates
export interface TemplateVariable {
  name: string;
  description: string;
  example: string;
  category: 'job' | 'content' | 'items' | 'subscriber';
}

const TEMPLATE_VARIABLES: TemplateVariable[] = [
  // Variables Job
  {
    name: '{{job.id}}',
    description: 'ID unique du job newsletter',
    example: '123e4567-e89b-12d3-a456-426614174000',
    category: 'job',
  },
  {
    name: '{{job.scheduledAt}}',
    description: 'Date programmée d\'envoi',
    example: '2026-01-29T10:00:00.000Z',
    category: 'job',
  },
  {
    name: '{{job.status}}',
    description: 'Statut du job (PENDING, SENDING, SENT)',
    example: 'SENT',
    category: 'job',
  },
  // Variables Config
  {
    name: '{{job.config.country}}',
    description: 'Pays de la newsletter',
    example: 'France',
    category: 'job',
  },
  // Variables Content
  {
    name: '{{content}}',
    description: 'Contenu HTML par défaut (fallback)',
    example: '<div>Contenu par défaut...</div>',
    category: 'content',
  },
  // Variables Items
  {
    name: '{{#each items}}',
    description: 'Boucle sur les items (annonces/affiliations)',
    example: '{{#each items}}...{{/each}}',
    category: 'items',
  },
  {
    name: '{{title}}',
    description: 'Titre de l\'item (dans la boucle each)',
    example: 'Vente appartement Paris 15ème',
    category: 'items',
  },
  {
    name: '{{body}}',
    description: 'Description de l\'item (dans la boucle each)',
    example: 'Bel appartement T3...',
    category: 'items',
  },
  {
    name: '{{link}}',
    description: 'Lien de tracking de l\'item (dans la boucle each)',
    example: 'https://tracking.com/abc123',
    category: 'items',
  },
  {
    name: '{{cta}}',
    description: 'Texte du bouton CTA (dans la boucle each)',
    example: 'En savoir plus',
    category: 'items',
  },
  {
    name: '{{imageUrl}}',
    description: 'URL de l\'image de l\'item (dans la boucle each)',
    example: 'https://cdn.com/image.jpg',
    category: 'items',
  },
  {
    name: '{{type}}',
    description: 'Type d\'item (CLIENT ou AFFILIATE)',
    example: 'CLIENT',
    category: 'items',
  },
  // Variables Subscriber
  {
    name: '{{subscriberId}}',
    description: 'ID de l\'abonné (pour tracking)',
    example: 'sub_123abc',
    category: 'subscriber',
  },
];

const VARIABLE_CATEGORIES = {
  job: { label: 'Job', icon: Book, color: 'bg-blue-50 text-blue-700 border-blue-200' },
  content: { label: 'Contenu', icon: Layout, color: 'bg-purple-50 text-purple-700 border-purple-200' },
  items: { label: 'Items', icon: Type, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  subscriber: { label: 'Abonné', icon: Palette, color: 'bg-amber-50 text-amber-700 border-amber-200' },
};

interface TemplateEditorProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
}

const TemplateEditor: React.FC<TemplateEditorProps> = ({ value, onChange, label = 'Contenu HTML' }) => {
  const [showPreview, setShowPreview] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [activeTab, setActiveTab] = useState<keyof typeof VARIABLE_CATEGORIES>('job');

  const insertVariable = (variableName: string) => {
    const editor = (window as any).tinymce?.activeEditor;
    if (editor) {
      editor.insertContent(variableName);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header avec actions */}
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-slate-700">{label}</label>
        <div className="flex items-center gap-2">
          {/* Bouton Aide Variables */}
          <button
            type="button"
            onClick={() => setShowHelp(!showHelp)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 transition"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Variables
          </button>

          {/* Bouton Prévisualisation */}
          <button
            type="button"
            onClick={() => setShowPreview(!showPreview)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 transition"
          >
            {showPreview ? <Code className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showPreview ? 'Code' : 'Aperçu'}
          </button>
        </div>
      </div>

      {/* Panneau d'aide des variables */}
      {showHelp && (
        <div className="bg-gradient-to-br from-slate-50 to-slate-100 border border-slate-200 rounded-xl p-4 space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
            <Book className="w-4 h-4 text-slate-600" />
            <h4 className="text-sm font-bold text-slate-900">Variables disponibles</h4>
          </div>

          {/* Onglets de catégories */}
          <div className="flex flex-wrap gap-2">
            {Object.entries(VARIABLE_CATEGORIES).map(([key, { label, icon: Icon, color }]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key as keyof typeof VARIABLE_CATEGORIES)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition ${
                  activeTab === key
                    ? color
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>

          {/* Liste des variables */}
          <div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto">
            {TEMPLATE_VARIABLES
              .filter((v) => v.category === activeTab)
              .map((variable) => (
                <div
                  key={variable.name}
                  className="bg-white border border-slate-200 rounded-lg p-3 hover:shadow-sm transition cursor-pointer group"
                  onClick={() => insertVariable(variable.name)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 space-y-1">
                      <code className="text-xs font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                        {variable.name}
                      </code>
                      <p className="text-xs text-slate-600">{variable.description}</p>
                    </div>
                    <button
                      type="button"
                      className="opacity-0 group-hover:opacity-100 transition text-xs font-medium text-indigo-600 hover:text-indigo-700"
                    >
                      Insérer
                    </button>
                  </div>
                </div>
              ))}
          </div>

          <div className="pt-2 border-t border-slate-200">
            <p className="text-xs text-slate-500">
              💡 <strong>Astuce :</strong> Cliquez sur une variable pour l'insérer à la position du curseur dans l'éditeur.
            </p>
          </div>
        </div>
      )}

      {/* Éditeur TinyMCE */}
      <div className="rounded-xl overflow-hidden border border-slate-200 shadow-sm">
        <Editor
          apiKey={import.meta.env.VITE_TINYMCE_API_KEY || 'no-api-key'} // fallback pour l'environnement de développement
          value={value}
          onEditorChange={(newValue) => onChange(newValue)}
          init={{
            height: 500,
            menubar: true,
            language: 'fr_FR',
            plugins: [
              'advlist', 'autolink', 'lists', 'link', 'image', 'charmap', 'preview',
              'anchor', 'searchreplace', 'visualblocks', 'code', 'fullscreen',
              'insertdatetime', 'media', 'table', 'help', 'wordcount', 'template',
              'codesample', 'toc', 'directionality', 'emoticons', 'hr', 'pagebreak',
              'nonbreaking', 'visualchars', 'quickbars', 'print', 'save',
            ],
            toolbar:
              'undo redo | blocks | ' +
              'bold italic underline strikethrough forecolor backcolor | alignleft aligncenter ' +
              'alignright alignjustify | bullist numlist outdent indent | ' +
              'link image media table codesample template | ' +
              'removeformat code fullscreen preview help | ' +
              'styleselect fontselect fontsizeselect',
            toolbar_mode: 'sliding',
            quickbars_selection_toolbar: 'bold italic | quicklink h2 h3 blockquote',
            quickbars_insert_toolbar: 'quickimage quicktable',
            content_style: `
              body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
                font-size: 14px;
                line-height: 1.6;
                padding: 20px;
              }
              table { border-collapse: collapse; }
              td, th { border: 1px solid #ddd; padding: 8px; }
            `,
            templates: [
              {
                title: 'Newsletter Template de Base',
                description: 'Template avec header, contenu et footer',
                content: `
                  <table style="width: 100%; max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
                    <tr>
                      <td style="background: #4F46E5; color: white; padding: 20px; text-align: center;">
                        <h1 style="margin: 0;">Newsletter Business 2.0</h1>
                        <p style="margin: 5px 0 0 0;">{{job.config.country}}</p>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 20px;">
                        <h2>Bonjour !</h2>
                        <p>Voici les dernières opportunités :</p>
                        {{#each items}}
                        <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 12px;">
                          <h3 style="margin: 0 0 8px;">{{title}}</h3>
                          <p style="margin: 0 0 12px;">{{body}}</p>
                          {{#if imageUrl}}
                          <img src="{{imageUrl}}" style="max-width: 100%; height: auto; border-radius: 6px; margin-bottom: 12px;" />
                          {{/if}}
                          <a href="{{link}}" style="display: inline-block; padding: 8px 16px; background: #4F46E5; color: white; text-decoration: none; border-radius: 6px;">{{cta}}</a>
                        </div>
                        {{/each}}
                      </td>
                    </tr>
                    <tr>
                      <td style="background: #f8fafc; padding: 20px; text-align: center; font-size: 12px; color: #64748b;">
                        <p style="margin: 0;">Vous ne souhaitez plus recevoir nos emails ? <a href="#" style="color: #64748b;">Se désabonner</a></p>
                      </td>
                    </tr>
                  </table>
                `,
              },
              {
                title: 'Grille 2 Colonnes',
                description: 'Template avec contenu sur 2 colonnes',
                content: `
                  <table style="width: 100%; max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
                    <tr>
                      <td style="padding: 20px;">
                        <h2>Opportunités du jour</h2>
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <table style="width: 100%; border-collapse: collapse;">
                          <tr>
                            <td style="width: 50%; padding: 10px; vertical-align: top;">
                              {{#each items}}
                                <div style="margin-bottom: 16px;">
                                  <h3>{{title}}</h3>
                                  <p>{{body}}</p>
                                  <a href="{{link}}">{{cta}}</a>
                                </div>
                              {{/each}}
                            </td>
                            <td style="width: 50%; padding: 10px; vertical-align: top;">
                              <p>Contenu supplémentaire...</p>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                `,
              },
            ],
            style_formats: [
              { title: 'Headers', items: [
                { title: 'Heading 1', format: 'h1' },
                { title: 'Heading 2', format: 'h2' },
                { title: 'Heading 3', format: 'h3' },
              ]},
              { title: 'Inline', items: [
                { title: 'Bold', icon: 'bold', format: 'bold' },
                { title: 'Italic', icon: 'italic', format: 'italic' },
                { title: 'Underline', icon: 'underline', format: 'underline' },
                { title: 'Strikethrough', icon: 'strikethrough', format: 'strikethrough' },
                { title: 'Superscript', icon: 'superscript', format: 'superscript' },
                { title: 'Subscript', icon: 'subscript', format: 'subscript' },
                { title: 'Code', icon: 'code', format: 'code' },
              ]},
              { title: 'Blocks', items: [
                { title: 'Paragraph', format: 'p' },
                { title: 'Blockquote', format: 'blockquote' },
                { title: 'Div', format: 'div' },
                { title: 'Pre', format: 'pre' },
              ]},
              { title: 'Alignment', items: [
                { title: 'Left', icon: 'alignleft', format: 'alignleft' },
                { title: 'Center', icon: 'aligncenter', format: 'aligncenter' },
                { title: 'Right', icon: 'alignright', format: 'alignright' },
                { title: 'Justify', icon: 'alignjustify', format: 'alignjustify' },
              ]},
            ],
            font_size_formats: '10px 11px 12px 13px 14px 15px 16px 18px 20px 24px 28px 32px 36px',
            formats: {
              bold: { inline: 'strong' },
              italic: { inline: 'em' },
            },
          }}
        />
      </div>

      {/* Mode Code (alternative à TinyMCE) */}
      {showPreview && (
        <div className="rounded-xl border border-slate-200 overflow-hidden">
          <div className="bg-slate-900 px-4 py-2 flex items-center gap-2">
            <Code className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-medium text-slate-300">Code source HTML</span>
          </div>
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full h-96 p-4 font-mono text-sm bg-slate-50 text-slate-900 resize-none focus:outline-none"
            spellCheck={false}
          />
        </div>
      )}

      {/* Indicateur de statistiques */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <span>{value.length} caractères</span>
        <span>{value.split(/\s+/).filter((w) => w.length > 0).length} mots</span>
      </div>
    </div>
  );
};

export default TemplateEditor;
