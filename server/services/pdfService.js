const PDFDocument = require('pdfkit');

const formatDateTime = (date) => {
  if (!date) return 'N/A';
  return new Date(date).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });
};

const formatDuration = (startDate, endDate) => {
  if (!startDate || !endDate) return 'Pending Completion';
  const diffMs = new Date(endDate).getTime() - new Date(startDate).getTime();
  if (diffMs < 0) return 'N/A';
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  parts.push(`${minutes}m`);
  return parts.join(' ');
};

const drawSectionHeader = (doc, title) => {
  if (doc.y > 680) {
    doc.addPage();
  }
  doc.moveDown(0.5);
  const y = doc.y;
  doc
    .rect(45, y, 505, 22)
    .fill('#1E293B');
  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(10)
    .text(title.toUpperCase(), 54, y + 6, { width: 485 });
  doc.y = y + 28;
  doc.fillColor('#0F172A');
};

const drawKeyValueGrid = (doc, rows) => {
  const startX = 45;
  const colWidth = 252;
  const labelWidth = 105;

  for (let i = 0; i < rows.length; i += 2) {
    if (doc.y > 710) doc.addPage();
    const rowY = doc.y;
    const left = rows[i];
    const right = rows[i + 1];

    doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#475569').text(left.label, startX, rowY, { width: labelWidth });
    doc.font('Helvetica').fontSize(9).fillColor('#0F172A').text(left.value || 'N/A', startX + labelWidth, rowY, { width: colWidth - labelWidth - 8 });

    const leftHeight = doc.y - rowY;

    if (right) {
      doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#475569').text(right.label, startX + colWidth, rowY, { width: labelWidth });
      doc.font('Helvetica').fontSize(9).fillColor('#0F172A').text(right.value || 'N/A', startX + colWidth + labelWidth, rowY, { width: colWidth - labelWidth - 8 });
    }

    const rightHeight = doc.y - rowY;
    doc.y = rowY + Math.max(leftHeight, rightHeight, 16) + 4;
    doc
      .moveTo(startX, doc.y - 2)
      .lineTo(550, doc.y - 2)
      .strokeColor('#E2E8F0')
      .lineWidth(0.5)
      .stroke();
  }
};

/**
 * Generates an official Maintenance Complaint Audit Report PDF Buffer.
 */
const generateComplaintAuditPDF = ({ complaint, activityLogs }) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 45,
        bufferPages: true,
        info: {
          Title: `Maintenance Audit Report - ${complaint.complaintId}`,
          Author: 'StayCare PG Management System',
        },
      });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const property = complaint.propertyId || {};
      const student = complaint.studentId || {};
      const companyName = property.managementInfo?.companyName || 'StayCare Accommodations Pvt. Ltd.';

      // Top Branding Banner
      doc.rect(0, 0, 595.28, 92).fill('#0F172A');
      doc
        .fillColor('#FFFFFF')
        .font('Helvetica-Bold')
        .fontSize(18)
        .text(companyName, 45, 22);
      doc
        .fillColor('#93C5FD')
        .font('Helvetica-Bold')
        .fontSize(12)
        .text('MAINTENANCE COMPLAINT AUDIT REPORT', 45, 46);
      doc
        .fillColor('#CBD5E1')
        .font('Helvetica')
        .fontSize(8.5)
        .text(`Property: ${property.name || 'N/A'} (${property.code || 'PG'})`, 45, 66)
        .text(`Report Generated: ${formatDateTime(new Date())}`, 330, 66, { align: 'right', width: 220 });

      doc.y = 108;

      // Summary Status Strip
      doc.rect(45, doc.y, 505, 34).fill('#F8FAFC').strokeColor('#CBD5E1').lineWidth(0.8).stroke();
      const stripY = doc.y + 10;
      doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#0F172A').text(`Complaint ID: ${complaint.complaintId}`, 56, stripY);
      doc.text(`Status: ${complaint.currentStatus}`, 240, stripY);
      doc.text(`Priority: ${complaint.priority}`, 420, stripY);
      doc.y += 42;

      // Section 1: Student & Property Information
      drawSectionHeader(doc, '1. Resident & Property Information');
      const fullAddress = [
        property.address?.street,
        property.address?.city,
        property.address?.state,
        property.address?.pincode,
      ]
        .filter(Boolean)
        .join(', ');

      drawKeyValueGrid(doc, [
        { label: 'Student Name:', value: student.name },
        { label: 'PG Property:', value: property.name },
        { label: 'Student Email:', value: student.email },
        { label: 'Building / Block:', value: complaint.building || student.building || 'Main' },
        { label: 'Student Phone:', value: student.phone },
        { label: 'Room Number:', value: complaint.roomNumber },
        { label: 'Submitted At:', value: formatDateTime(complaint.createdAt) },
        { label: 'Property Address:', value: fullAddress || 'N/A' },
      ]);

      // Section 2: Complaint Details & Assignment
      drawSectionHeader(doc, '2. Complaint Details & Assignment');
      drawKeyValueGrid(doc, [
        { label: 'Category:', value: complaint.category },
        { label: 'Priority:', value: complaint.priority },
        { label: 'Assigned Person:', value: complaint.assignedPerson?.name || 'Unassigned' },
        { label: 'Assignee Contact:', value: complaint.assignedPerson?.phone || 'N/A' },
        { label: 'Work Started At:', value: formatDateTime(complaint.workStartedAt) },
        { label: 'Work Completed At:', value: formatDateTime(complaint.workCompletedAt) },
        { label: 'Total Resolution Time:', value: formatDuration(complaint.createdAt, complaint.workCompletedAt) },
        { label: 'Last Updated:', value: formatDateTime(complaint.updatedAt) },
      ]);

      doc.moveDown(0.4);
      doc.font('Helvetica-Bold').fontSize(9).fillColor('#334155').text('Complaint Title:', 45);
      doc.font('Helvetica').fontSize(9.5).fillColor('#0F172A').text(complaint.title, 45, doc.y + 2, { width: 505 });

      doc.moveDown(0.4);
      doc.font('Helvetica-Bold').fontSize(9).fillColor('#334155').text('Problem Description:', 45);
      doc.font('Helvetica').fontSize(9.5).fillColor('#0F172A').text(complaint.description, 45, doc.y + 2, { width: 505 });

      // Section 3: Management & Resolution Remarks
      drawSectionHeader(doc, '3. Management Remarks & Resolution Summary');
      const managementRemarks = activityLogs
        .filter((log) => log.remarks && log.performedByRole !== 'student')
        .map((log) => `[${formatDateTime(log.timestamp)}] ${log.performedByName}: ${log.remarks}`);

      doc.font('Helvetica-Bold').fontSize(9).fillColor('#334155').text('Resolution Details:', 45);
      doc
        .font('Helvetica')
        .fontSize(9.5)
        .fillColor('#0F172A')
        .text(complaint.resolutionRemarks || 'No final resolution remarks recorded yet.', 45, doc.y + 2, { width: 505 });

      doc.moveDown(0.4);
      doc.font('Helvetica-Bold').fontSize(9).fillColor('#334155').text('All Management Remarks:', 45);
      if (managementRemarks.length === 0) {
        doc.font('Helvetica').fontSize(9).fillColor('#64748B').text('No management remarks recorded.', 45, doc.y + 2);
      } else {
        managementRemarks.forEach((remark) => {
          if (doc.y > 720) doc.addPage();
          doc.font('Helvetica').fontSize(8.8).fillColor('#0F172A').text(`• ${remark}`, 50, doc.y + 2, { width: 495 });
        });
      }

      // Section 4: Chronological Activity Timeline
      drawSectionHeader(doc, '4. Complete Chronological Audit Timeline');

      // Table Header
      const drawTableHeader = () => {
        const y = doc.y;
        doc.rect(45, y, 505, 20).fill('#E2E8F0');
        doc.font('Helvetica-Bold').fontSize(8).fillColor('#1E293B');
        doc.text('DATE & TIME', 49, y + 6, { width: 92 });
        doc.text('ACTION', 143, y + 6, { width: 95 });
        doc.text('STATUS CHANGE', 240, y + 6, { width: 90 });
        doc.text('PERFORMED BY', 332, y + 6, { width: 85 });
        doc.text('REMARKS', 419, y + 6, { width: 128 });
        doc.y = y + 24;
      };

      drawTableHeader();

      if (!activityLogs || activityLogs.length === 0) {
        doc.font('Helvetica').fontSize(9).fillColor('#64748B').text('No audit events found.', 49, doc.y + 4);
      } else {
        activityLogs.forEach((log, idx) => {
          if (doc.y > 700) {
            doc.addPage();
            drawTableHeader();
          }

          const rowY = doc.y;
          const statusTransition =
            log.previousStatus && log.newStatus
              ? `${log.previousStatus} -> ${log.newStatus}`
              : log.newStatus || '-';
          const actor = `${log.performedByName} (${log.performedByRole})`;
          const remarksText = log.remarks || (log.assignedPersonName ? `Assigned to ${log.assignedPersonName}` : '-');

          // Compute row height
          const h1 = doc.heightOfString(formatDateTime(log.timestamp), { width: 92 });
          const h2 = doc.heightOfString(log.action, { width: 95 });
          const h3 = doc.heightOfString(statusTransition, { width: 90 });
          const h4 = doc.heightOfString(actor, { width: 85 });
          const h5 = doc.heightOfString(remarksText, { width: 128 });
          const rowHeight = Math.max(h1, h2, h3, h4, h5, 14) + 8;

          if (idx % 2 === 1) {
            doc.rect(45, rowY - 2, 505, rowHeight).fill('#F8FAFC');
          }

          doc.font('Helvetica').fontSize(7.8).fillColor('#0F172A');
          doc.text(formatDateTime(log.timestamp), 49, rowY + 2, { width: 92 });
          doc.font('Helvetica-Bold').text(log.action, 143, rowY + 2, { width: 95 });
          doc.font('Helvetica').text(statusTransition, 240, rowY + 2, { width: 90 });
          doc.text(actor, 332, rowY + 2, { width: 85 });
          doc.text(remarksText, 419, rowY + 2, { width: 128 });

          doc.y = rowY + rowHeight;
          doc
            .moveTo(45, doc.y - 2)
            .lineTo(550, doc.y - 2)
            .strokeColor('#E2E8F0')
            .lineWidth(0.4)
            .stroke();
        });
      }

      // Stamp Page Numbers & Footer on all pages
      const range = doc.bufferedPageRange();
      for (let i = range.start; i < range.start + range.count; i++) {
        doc.switchToPage(i);
        doc
          .moveTo(45, 785)
          .lineTo(550, 785)
          .strokeColor('#CBD5E1')
          .lineWidth(0.5)
          .stroke();
        doc
          .font('Helvetica')
          .fontSize(7.5)
          .fillColor('#64748B')
          .text(
            `StayCare PG Management & Maintenance System • Official System-Generated Audit Record (${complaint.complaintId})`,
            45,
            792,
            { width: 390 }
          )
          .text(`Page ${i + 1} of ${range.count}`, 445, 792, { width: 105, align: 'right' });
      }

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = { generateComplaintAuditPDF };
