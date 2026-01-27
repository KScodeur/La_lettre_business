import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { apiService } from '../services/apiService';
import AdEditor, { AdEditorData, AdEditorMode } from '../components/AdEditor';
import { AffiliateOffer } from '../types';

const CreateAffiliate: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { editAffiliate?: AffiliateOffer; returnTab?: string } | null;
  const editingAffiliate = state?.editAffiliate;
  const returnTab = state?.returnTab || 'newsletters';

  const [isPublishing, setIsPublishing] = useState(false);

  useEffect(() => {
    if (!editingAffiliate) {
      // Reset if navigating to create new
      window.history.replaceState({}, document.title);
    }
  }, [editingAffiliate]);

  const handleSave = async (data: AdEditorData) => {
    setIsPublishing(true);
    try {
      const newAff: Record<string, unknown> = {
        title: data.title,
        body: data.body,
        ctaText: data.cta,
        targetUrl: data.targetUrl,
        imageUrl: data.imageUrl || undefined,
        countries: data.selectedDepartments.includes('All') ? ['All'] : [data.country],
        departments: data.selectedDepartments.includes('All') ? ['All'] : data.selectedDepartments,
        active: data.active ?? true,
        priority: data.priority ?? 5,
        rotationEnabled: data.rotationEnabled ?? true,
      };

      if (editingAffiliate) {
        await apiService.affiliates.update(editingAffiliate.id, newAff);
      } else {
        await apiService.affiliates.save(newAff);
      }

      // Show success message
      const successMessage = editingAffiliate
        ? 'Affiliation mise à jour avec succès !'
        : 'Affiliation créée avec succès !';

      sessionStorage.setItem(
        'flash',
        JSON.stringify({
          type: 'success',
          message: successMessage,
        })
      );

      navigate(`/admin?tab=${returnTab}`);
    } catch (error) {
      console.error('Error saving affiliate:', error);
      setIsPublishing(false);
    }
  };

  const handleCancel = () => {
    navigate(`/admin?tab=${returnTab}`);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <AdEditor
        mode="AFFILIATE"
        initialData={editingAffiliate
          ? {
              campaignName: editingAffiliate.title,
              title: editingAffiliate.title,
              body: editingAffiliate.body,
              country: editingAffiliate.countries[0] || 'France',
              selectedDepartments: editingAffiliate.departments || ['All'],
              cta: editingAffiliate.ctaText,
              targetUrl: editingAffiliate.targetUrl,
              imageUrl: editingAffiliate.imageUrl || '',
              priority: editingAffiliate.priority,
              rotationEnabled: editingAffiliate.rotationEnabled,
              active: editingAffiliate.active,
            }
          : undefined
        }
        onSave={handleSave}
        onCancel={handleCancel}
        saveLabel={editingAffiliate ? 'Mettre à jour' : 'Créer l\'affiliation'}
        isEditing={!!editingAffiliate}
        isPublishing={isPublishing}
      />
    </div>
  );
};

export default CreateAffiliate;
