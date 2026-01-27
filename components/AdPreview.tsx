import React from 'react';
import { Globe, Image as ImageIcon } from 'lucide-react';
import { resolveAssetUrl } from '../services/apiService';

type AdPreviewProps = {
  campaignName?: string;
  body?: string;
  imageUrl?: string;
  price?: string;
  currency?: string;
  cta?: string;
  targetUrl?: string;
  country?: string;
  deviceMode?: 'mobile' | 'desktop';
};

const resolveHostname = (url?: string) => {
  if (!url) return 'business-letter.com';
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
};

const AdPreview: React.FC<AdPreviewProps> = ({
  campaignName,
  body,
  imageUrl,
  price,
  currency,
  cta,
  targetUrl,
  country,
  deviceMode = 'mobile',
}) => (
  <div
    className={`bg-white shadow-2xl border-4 border-slate-900 overflow-hidden transition-all duration-500 mx-auto ${
      deviceMode === 'mobile' ? 'w-[375px] min-h-[667px] rounded-[2rem]' : 'w-[600px] min-h-[400px] rounded-xl'
    }`}
  >
    <div className="bg-slate-50 h-full overflow-y-auto pb-10">
      <div className="bg-white p-4 border-b border-slate-200 flex justify-between items-center mb-4">
        <span className="font-bold text-indigo-600">BusinessFeed</span>
        <div className="w-8 h-8 bg-slate-200 rounded-full"></div>
      </div>

      <div className="bg-white mb-4 border-y border-slate-200">
        <div className="p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold">
            {campaignName ? campaignName.charAt(0) : 'B'}
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-sm leading-none">
              {campaignName || 'Votre Entreprise'}
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Sponsored - <Globe className="w-3 h-3 inline" /> {country || 'France'}
            </p>
          </div>
        </div>

        <div className="px-4 pb-3">
          <p className="text-sm text-slate-800 whitespace-pre-line">
            {body || 'Ad text will appear here.'}
          </p>
        </div>

        <div className="relative bg-slate-100 aspect-[1.91/1] overflow-hidden group cursor-pointer">
          {imageUrl ? (
            <img
              src={resolveAssetUrl(imageUrl)}
              alt="Ad Creative"
              className="w-full h-full object-cover transition duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-300">
              <ImageIcon className="w-12 h-12 mb-2" />
            </div>
          )}

          {price ? (
            <div className="absolute bottom-4 left-4 bg-slate-900/90 backdrop-blur text-white px-3 py-1.5 rounded-lg font-bold text-sm shadow-lg flex items-center gap-1">
              <span>{price}</span>
              <span className="text-xs text-slate-300">{currency}</span>
            </div>
          ) : null}
        </div>

        <div className="p-4 bg-slate-50 flex justify-between items-center border-t border-slate-100">
          <div className="text-xs text-slate-500 uppercase tracking-wide font-bold truncate max-w-[200px]">
            {resolveHostname(targetUrl)}
          </div>
          <button className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2 rounded-lg text-sm font-bold transition">
            {cta || 'En savoir plus'}
          </button>
        </div>
      </div>
    </div>
  </div>
);

export default AdPreview;
