import api from '../api/axios';

/**
 * Downloads the PDF audit report blob from the backend.
 */
export const fetchAuditPdfBlob = async (complaintMongoId) => {
  const response = await api.get(`/management/complaints/${complaintMongoId}/pdf`, {
    responseType: 'blob',
  });
  return new Blob([response.data], { type: 'application/pdf' });
};

export const triggerPdfDownload = (blob, filename) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

/**
 * Shares the Audit Report via WhatsApp:
 * - On devices supporting Web Share API with files, shares the actual PDF file.
 * - On unsupported devices (most desktop browsers), downloads the PDF and opens
 *   WhatsApp Web/App with a pre-filled message, returning fallback instructions.
 */
export const shareAuditReportViaWhatsApp = async (complaint) => {
  const [shareMetaRes, pdfBlob] = await Promise.all([
    api.get(`/management/complaints/${complaint._id}/whatsapp`),
    fetchAuditPdfBlob(complaint._id),
  ]);

  const { filename, message } = shareMetaRes.data;
  const pdfFile = new File([pdfBlob], filename, { type: 'application/pdf' });

  if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
    try {
      await navigator.share({
        title: `StayCare Audit Report - ${complaint.complaintId}`,
        text: message,
        files: [pdfFile],
      });
      return { mode: 'native-share', filename };
    } catch (err) {
      if (err.name === 'AbortError') {
        return { mode: 'cancelled', filename };
      }
      // Fall through to download + WhatsApp URL fallback
    }
  }

  // Fallback: download the PDF and open WhatsApp with pre-filled summary
  triggerPdfDownload(pdfBlob, filename);
  const encodedText = encodeURIComponent(message);
  window.open(`https://wa.me/?text=${encodedText}`, '_blank', 'noopener,noreferrer');

  return {
    mode: 'fallback',
    filename,
  };
};
