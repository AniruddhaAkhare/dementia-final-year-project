import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { vaultApi } from '@/api/vault';
import type { VaultItem } from '@/types';
import { Card, SectionHeader, LoadingState, EmptyState, Modal, Input, Select } from '@/components/ui';
import { Shield, Upload, Plus, FileText, Download, Trash2, Search } from 'lucide-react';
import { toast } from '@/store/toast';

export default function PatientVault() {
  const [items, setItems] = useState<VaultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Upload Form
  const [name, setName] = useState('');
  const [category, setCategory] = useState('MRI_SCAN');
  const [doctorName, setDoctorName] = useState('');
  const [hospitalName, setHospitalName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    loadVaultItems();
  }, []);

  const loadVaultItems = async () => {
    try {
      const data = await vaultApi.list();
      setItems(data);
    } catch {
      toast.error('Failed to load Medical Vault documents');
    }
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document from your Vault?')) return;
    try {
      await vaultApi.delete(id);
      toast.success('Document deleted');
      setItems((prev) => prev.filter((i) => i.id !== id));
    } catch {
      toast.error('Failed to delete document');
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error('Please select a file to upload');
      return;
    }
    setUploading(true);
    try {
      await vaultApi.upload(selectedFile, {
        name,
        category,
        doctor_name: doctorName,
        hospital_name: hospitalName,
        tags: [category, 'PATIENT_UPLOAD'],
      });

      toast.success('Document encrypted & stored in Medical Vault');
      setShowUploadModal(false);
      setName('');
      setSelectedFile(null);
      loadVaultItems();
    } catch {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const filteredItems = items.filter(
    (item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppShell title="Medical Vault">
      <div className="max-w-6xl mx-auto space-y-6">
        <SectionHeader
          title="Encrypted Medical Document Vault"
          subtitle="Secure cloud storage for prescriptions, lab reports, MRI scans, and medical history"
          action={
            <button onClick={() => setShowUploadModal(true)} className="btn-primary">
              <Plus size={16} /> Add Document
            </button>
          }
        />

        {/* Search Bar */}
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              value={search}
              onChange={(e: any) => setSearch(e.target.value)}
              placeholder="Search medical documents by name, category..."
              className="input pl-10"
            />
          </div>
        </div>

        {loading ? (
          <LoadingState text="Loading encrypted vault items..." />
        ) : filteredItems.length === 0 ? (
          <EmptyState
            icon={<Shield size={32} />}
            title="No Documents Found"
            description="Store lab reports, hospital discharge summaries, or prescriptions securely."
            action={
              <button onClick={() => setShowUploadModal(true)} className="btn-primary">
                <Upload size={16} /> Upload First Document
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredItems.map((item) => (
              <Card key={item.id} hover className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="badge badge-blue">{item.category.replace('_', ' ')}</span>
                    <span className="text-xs text-text-muted">
                      {new Date(item.upload_date).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary flex items-center justify-center shrink-0">
                      <FileText size={20} />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-text-primary line-clamp-1">{item.name}</h4>
                      {item.hospital_name && (
                        <p className="text-xs text-text-muted mt-0.5">{item.hospital_name}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border-t border-border pt-3 flex items-center justify-between">
                  <a
                    href={vaultApi.getFileUrl(item.file_url || '')}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-ghost text-xs text-primary flex items-center gap-1"
                  >
                    <Download size={14} /> Download
                  </a>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="btn-ghost text-xs text-danger-600 hover:text-danger hover:bg-danger-50"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Upload Modal */}
        <Modal open={showUploadModal} onClose={() => setShowUploadModal(false)} title="Add Document to Medical Vault">
          <form onSubmit={handleUploadSubmit} className="space-y-4">
            <Input
              label="Document Name *"
              value={name}
              onChange={(e: any) => setName(e.target.value)}
              placeholder="e.g. Brain MRI Report July 2026"
              required
            />

            <Select
              label="Category *"
              value={category}
              onChange={(e: any) => setCategory(e.target.value)}
              options={[
                { value: 'MRI_SCAN', label: 'MRI Scan File / DICOM' },
                { value: 'LAB_REPORT', label: 'Laboratory Blood Report' },
                { value: 'PRESCRIPTION', label: 'Doctor Prescription' },
                { value: 'DOCTOR_REPORT', label: 'Neurologist Clinical Summary' },
                { value: 'COGNITIVE_ASSESSMENT', label: 'MMSE / MoCA Score Sheet' },
                { value: 'OTHER', label: 'Other Record' },
              ]}
            />

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Prescribing Doctor (Optional)"
                value={doctorName}
                onChange={(e: any) => setDoctorName(e.target.value)}
                placeholder="Dr. Smith"
              />
              <Input
                label="Hospital / Clinic (Optional)"
                value={hospitalName}
                onChange={(e: any) => setHospitalName(e.target.value)}
                placeholder="City General Hospital"
              />
            </div>

            <div>
              <label className="label">File Document (PDF, Image, DICOM) *</label>
              <input
                type="file"
                onChange={(e: any) => setSelectedFile(e.target.files?.[0] || null)}
                className="input cursor-pointer"
                required
              />
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button type="button" onClick={() => setShowUploadModal(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={uploading} className="btn-primary">
                {uploading ? 'Encrypting & Storing...' : 'Save to Vault'}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}
