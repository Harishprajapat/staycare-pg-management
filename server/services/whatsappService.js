/**
 * WhatsApp Sharing & Future Business Cloud API Integration Service
 *
 * When WHATSAPP_CLOUD_API_ENABLED=true and credentials are configured in .env,
 * this service can be used to send document messages directly via Meta's Cloud API.
 * Otherwise, the frontend uses Web Share API (with actual PDF file) or downloads
 * the PDF and opens WhatsApp Web/App with a pre-filled summary message.
 */

const isCloudApiConfigured = () => {
  return (
    process.env.WHATSAPP_CLOUD_API_ENABLED === 'true' &&
    Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID) &&
    Boolean(process.env.WHATSAPP_ACCESS_TOKEN)
  );
};

const buildShareSummaryMessage = (complaint) => {
  const propertyName = complaint.propertyId?.name || 'StayCare PG';
  const studentName = complaint.studentId?.name || 'Resident';
  return [
    `*StayCare Maintenance Audit Report*`,
    `Complaint ID: ${complaint.complaintId}`,
    `Property: ${propertyName} (${complaint.building || 'Main'}, Room ${complaint.roomNumber})`,
    `Student: ${studentName}`,
    `Category: ${complaint.category} | Priority: ${complaint.priority}`,
    `Current Status: ${complaint.currentStatus}`,
    complaint.assignedPerson?.name ? `Assigned To: ${complaint.assignedPerson.name}` : null,
    complaint.resolutionRemarks ? `Resolution: ${complaint.resolutionRemarks}` : null,
    ``,
    `Please find the official PDF audit report attached.`,
  ]
    .filter(Boolean)
    .join('\n');
};

const sendViaCloudApi = async ({ recipientPhone, mediaUrl, caption }) => {
  if (!isCloudApiConfigured()) {
    return {
      sent: false,
      reason: 'WhatsApp Business Cloud API is not configured. Using client-side sharing.',
    };
  }

  const version = process.env.WHATSAPP_API_VERSION || 'v21.0';
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const endpoint = `https://graph.facebook.com/${version}/${phoneNumberId}/messages`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: recipientPhone,
      type: 'document',
      document: {
        link: mediaUrl,
        caption,
      },
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message || 'Failed to send WhatsApp Cloud API message');
  }

  return { sent: true, data };
};

module.exports = {
  isCloudApiConfigured,
  buildShareSummaryMessage,
  sendViaCloudApi,
};
