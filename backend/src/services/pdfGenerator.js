const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');

const PUBLIC_DIR = path.resolve(__dirname, '../../../frontend/public');
const LOGO_PATH = path.join(PUBLIC_DIR, 'raven_logo.jpeg');

/**
 * Generate a professional landscape A4 internship certificate for Raventiq Technologies.
 * @param {Object} cert Certificate details
 * @param {string} verifyUrl URL for QR code verification
 * @param {Array} signatories Executive signatories loaded from database
 * @returns {Promise<Buffer>}
 */
async function generateCertificatePdf(cert, verifyUrl, signatories = []) {
  return new Promise(async (resolve, reject) => {
    try {
      // Create landscape A4 PDF: 841.89 x 595.28 points
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        info: {
          Title: `Certificate - ${cert.student_name} - Raventiq Technologies`,
          Author: 'Raventiq Technologies',
          Subject: `Internship Completion Certificate for ${cert.program_name}`,
          Keywords: 'Raventiq Technologies, Internship, Certificate, Verification',
          Creator: 'Raventiq Technologies Credential Engine'
        }
      });

      const buffers = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => {
        const pdfData = Buffer.concat(buffers);
        resolve(pdfData);
      });

      const width = 841.89;
      const height = 595.28;

      // Generate QR Code Buffer
      const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
        errorCorrectionLevel: 'H',
        margin: 1,
        width: 140,
        color: {
          dark: '#0f172a',
          light: '#ffffff'
        }
      });
      const qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');

      // 1. Background Fill (Subtle warm off-white cream)
      doc.rect(0, 0, width, height).fill('#fafbfc');

      // 2. Elegant Double Border Frame
      doc.rect(20, 20, width - 40, height - 40)
        .lineWidth(4)
        .stroke('#0f2b48'); // Rich navy

      doc.rect(28, 28, width - 56, height - 56)
        .lineWidth(1.5)
        .stroke('#b45309'); // Amber gold

      doc.rect(34, 34, width - 68, height - 68)
        .lineWidth(0.5)
        .dash(4, { space: 3 })
        .stroke('#94a3b8');
      doc.undash();

      // Corner ornamental accents
      const drawCorner = (x, y, flipX = 1, flipY = 1) => {
        doc.save();
        doc.translate(x, y);
        doc.scale(flipX, flipY);
        doc.lineWidth(1.5).strokeColor('#b45309');
        doc.moveTo(0, 0).lineTo(25, 0).stroke();
        doc.moveTo(0, 0).lineTo(0, 25).stroke();
        doc.circle(8, 8, 3).fillAndStroke('#0f2b48', '#b45309');
        doc.restore();
      };
      drawCorner(38, 38, 1, 1);
      drawCorner(width - 38, 38, -1, 1);
      drawCorner(38, height - 38, 1, -1);
      drawCorner(width - 38, height - 38, -1, -1);

      // 3. Company Logo Medallion at Top Center
      const logoCx = width / 2;
      const logoCy = 64;
      const logoRadius = 24;

      if (fs.existsSync(LOGO_PATH)) {
        doc.save();
        doc.circle(logoCx, logoCy, logoRadius).clip();
        doc.image(LOGO_PATH, logoCx - logoRadius, logoCy - logoRadius, {
          width: logoRadius * 2,
          height: logoRadius * 2
        });
        doc.restore();

        // Crisp navy & gold medallion border around the circular logo
        doc.circle(logoCx, logoCy, logoRadius).lineWidth(2).stroke('#0f2b48');
        doc.circle(logoCx, logoCy, logoRadius + 2.5).lineWidth(1).stroke('#b45309');
      } else {
        doc.circle(logoCx, logoCy, 20).fill('#0f2b48');
        doc.circle(logoCx, logoCy, 16).lineWidth(1).stroke('#d97706');
        doc.font('Helvetica-Bold').fillColor('#fbbf24').fontSize(16).text('R', logoCx - 6, logoCy - 7);
      }

      // 4. Company Name & Subtitle
      doc.font('Helvetica-Bold')
        .fontSize(22)
        .fillColor('#0f2b48')
        .text('RAVENTIQ TECHNOLOGIES', 0, 96, { width, align: 'center', characterSpacing: 2 });

      doc.font('Helvetica')
        .fontSize(9.5)
        .fillColor('#64748b')
        .text('EXCELLENCE IN ENGINEERING, RESEARCH & DIGITAL INNOVATION', 0, 122, { width, align: 'center', characterSpacing: 1.5 });

      // Gold divider line
      doc.lineWidth(1.5)
        .strokeColor('#b45309')
        .moveTo(width / 2 - 140, 137)
        .lineTo(width / 2 + 140, 137)
        .stroke();

      // 5. Certificate Title
      doc.font('Helvetica-Bold')
        .fontSize(19)
        .fillColor('#1e3a8a')
        .text('CERTIFICATE OF INTERNSHIP COMPLETION', 0, 148, { width, align: 'center', characterSpacing: 1 });

      // 6. Presentation Text
      doc.font('Helvetica')
        .fontSize(11)
        .fillColor('#475569')
        .text('This is proudly presented to', 0, 178, { width, align: 'center' });

      // 7. Student Name
      doc.font('Helvetica-Bold')
        .fontSize(26)
        .fillColor('#0f172a')
        .text((cert.student_name || '').toUpperCase(), 0, 196, { width, align: 'center', characterSpacing: 1 });

      // Name underline
      doc.lineWidth(1)
        .strokeColor('#cbd5e1')
        .moveTo(width / 2 - 180, 228)
        .lineTo(width / 2 + 180, 228)
        .stroke();

      // 8. Body Text
      const completionDateFormatted = new Date(cert.completion_date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
      const issueDateFormatted = new Date(cert.issue_date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

      const bodyText = `for successfully completing the comprehensive online internship in ` +
        `"${cert.program_name}" (${cert.certificate_type}) from Raventiq Technologies on ${completionDateFormatted}. ` +
        `During the training, the candidate displayed commendable dedication, technical proficiency, and active problem-solving skills under the mentorship of executive leadership.`;

      doc.font('Helvetica')
        .fontSize(11)
        .fillColor('#334155')
        .text(bodyText, 110, 242, {
          align: 'center',
          lineGap: 4,
          width: width - 220
        });

      // 9. Certificate Credential Bar
      const credBoxY = 328;
      const credBoxW = 420;
      const credBoxX = width / 2 - credBoxW / 2;
      doc.roundedRect(credBoxX, credBoxY, credBoxW, 26, 4)
        .fillAndStroke('#f1f5f9', '#cbd5e1');

      const statusText = (cert.status || 'valid').toUpperCase();
      doc.font('Helvetica-Bold')
        .fontSize(8.5)
        .fillColor('#1e293b')
        .text(`Certificate No: ${cert.certificate_number}   |   Issued: ${issueDateFormatted}   |   Status: ${statusText}`, credBoxX, credBoxY + 8, { width: credBoxW, align: 'center' });

      // 10. Dynamic Executive Signatures (Left & Right)
      const sigY = 385;
      const drawSignatory = (sig, xPos) => {
        if (!sig) return;

        const safeFile = sig.signature_image ? path.basename(sig.signature_image) : null;
        const sigImgPath = safeFile ? path.join(PUBLIC_DIR, safeFile) : null;

        if (sigImgPath && fs.existsSync(sigImgPath)) {
          doc.image(sigImgPath, xPos + 15, sigY - 6, {
            fit: [150, 44],
            align: 'center',
            valign: 'bottom'
          });
        } else {
          doc.font('Times-Italic')
            .fontSize(22)
            .fillColor('#1e40af')
            .text(sig.name, xPos, sigY + 5, { width: 180, align: 'center' });
        }

        doc.lineWidth(1)
          .strokeColor('#0f2b48')
          .moveTo(xPos, sigY + 40)
          .lineTo(xPos + 180, sigY + 40)
          .stroke();

        doc.font('Helvetica-Bold')
          .fontSize(11)
          .fillColor('#0f172a')
          .text(sig.name, xPos, sigY + 46, { width: 180, align: 'center' });

        doc.font('Helvetica-Bold')
          .fontSize(8.5)
          .fillColor('#b45309')
          .text(sig.role || sig.designation || '', xPos - 15, sigY + 60, { width: 210, align: 'center' });

        doc.font('Helvetica')
          .fontSize(8)
          .fillColor('#64748b')
          .text(sig.organization || 'Raventiq Technologies', xPos, sigY + 73, { width: 180, align: 'center' });
      };

      const leftSig = signatories[0];
      const rightSig = signatories[1];
      if (leftSig) {
        drawSignatory(leftSig, 105);
      }
      if (rightSig) {
        drawSignatory(rightSig, width - 105 - 180);
      }

      // 11. Center QR Code & Digital Verification Stamp
      const qrSize = 76;
      const qrX = width / 2 - qrSize / 2;
      const qrY = sigY - 8;
      doc.image(qrBuffer, qrX, qrY, { width: qrSize, height: qrSize });

      doc.font('Helvetica-Bold')
        .fontSize(7.5)
        .fillColor('#0f2b48')
        .text('SCAN TO VERIFY', qrX - 30, qrY + qrSize + 6, { width: qrSize + 60, align: 'center' });

      // 12. Footer Notice
      const signatoryLabel = signatories.length > 0
        ? `Authorized Signatories: ${signatories.map((s) => `${s.name} (${s.signature_title || s.role})`).join(' & ')}`
        : 'Authorized Raventiq Technologies Executive Leadership';

      doc.font('Helvetica')
        .fontSize(7)
        .fillColor('#94a3b8')
        .text(
          `Official Raventiq Technologies Credential • Tamper-Evident Digital Security • ${signatoryLabel}`,
          0,
          height - 48,
          { width, align: 'center' }
        );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = { generateCertificatePdf };
