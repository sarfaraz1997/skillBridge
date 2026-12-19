import React, { useState } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Modal } from './ui';

export function ReportModal({ isOpen, onClose, targetType, targetId, targetLabel }) {
  const { showToast } = useToast();
  const [reason, setReason] = useState('inappropriate_content');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/reports', { targetType, targetId, reason, details });
      showToast('Report submitted confidentially for moderator review.', 'success');
      setDetails('');
      setReason('inappropriate_content');
      onClose();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Report Safety or Conduct Concern"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" form="report-form" className="btn btn-danger" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Report'}
          </button>
        </>
      }
    >
      <form id="report-form" onSubmit={handleSubmit}>
        <div className="alert alert-info mb-4">
          <span>
            Reporting <strong>{targetLabel || targetType}</strong>. Your identity is kept private from the reported member by default.
          </span>
        </div>
        <div className="form-group">
          <label htmlFor="report-reason" className="form-label">
            Reason <span className="form-required">*</span>
          </label>
          <select
            id="report-reason"
            className="form-select"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
          >
            <option value="harassment">Harassment or disrespectful conduct</option>
            <option value="spam">Spam or unsolicited promotion</option>
            <option value="inappropriate_content">Inappropriate content</option>
            <option value="misleading_info">Misleading or inaccurate information</option>
            <option value="scam_or_fraud">Scam, payment request, or fraud</option>
            <option value="other">Other concern</option>
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="report-details" className="form-label">
            Additional details (optional)
          </label>
          <textarea
            id="report-details"
            className="form-textarea"
            maxLength={1000}
            placeholder="Briefly describe what happened so moderators can review fairly."
            value={details}
            onChange={(e) => setDetails(e.target.value)}
          />
          <span className="form-hint">{details.length}/1000 characters</span>
        </div>
      </form>
    </Modal>
  );
}
