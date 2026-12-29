const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');

const PUBLIC_DIR = path.resolve(__dirname, '../../../frontend/public');
const LOGO_PATH = path.join(PUBLIC_DIR, 'raven_logo.jpeg');

function formatDate(dateVal) {
  if (!dateVal) return '';
  return new Date(dateVal).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

/**
 * Generate a professional A4 Portrait letterhead PDF for:
 * - 'offer_training' (Welcome internship offer letter, no stipend mentioned)
 * - 'offer_stipend'  (Separate stipend internship offer letter)
 * - 'experience'     (Formal internship experience letter)
 *
 * @param {Object} letter Letter record from DB
 * @param {string} verifyUrl QR verification URL
 * @param {Array} signatories Executive signatories from DB
 * @returns {Promise<Buffer>}
 */
async function generateLetterPdf(letter, verifyUrl, signatories = []) {
  return new Promise(async (resolve, reject) => {
    try {
      // A4 Portrait: 595.28 x 841.89 points
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'portrait',
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        info: {
          Title: `${letter.letter_number} - ${letter.student_name} - Raventiq Technologies`,
          Author: 'Raventiq Technologies',
          Subject: `${letter.letter_type} - ${letter.program_name}`,
          Creator: 'Raventiq Technologies Credential Engine'
        }
      });

      const buffers = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const width = 595.28;
      const height = 841.89;
      const marginX = 50;
      const contentWidth = width - marginX * 2;

      const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
        errorCorrectionLevel: 'H',
        margin: 1,
        width: 128,
        color: { dark: '#0f172a', light: '#ffffff' }
      });
      const qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');

      // 1. Clean white letterhead canvas with subtle outer frame
      doc.rect(0, 0, width, height).fill('#ffffff');
      doc.rect(0, 0, width, 10).fill('#0f2b48');
      doc.rect(0, 10, width, 3).fill('#b45309');

      // Subtle border frame
      doc.rect(18, 22, width - 36, height - 40)
        .lineWidth(0.75)
        .stroke('#e2e8f0');

      // 2. Company Header with Circular Logo
      const logoCx = marginX + 26;
      const logoCy = 66;
      const logoRadius = 24;

      if (fs.existsSync(LOGO_PATH)) {
        doc.save();
        doc.circle(logoCx, logoCy, logoRadius).clip();
        doc.image(LOGO_PATH, logoCx - logoRadius, logoCy - logoRadius, {
          width: logoRadius * 2,
          height: logoRadius * 2
        });
        doc.restore();
        doc.circle(logoCx, logoCy, logoRadius).lineWidth(1.5).stroke('#0f2b48');
        doc.circle(logoCx, logoCy, logoRadius + 2).lineWidth(0.75).stroke('#b45309');
      } else {
        doc.circle(logoCx, logoCy, 22).fill('#0f2b48');
        doc.font('Helvetica-Bold').fillColor('#fbbf24').fontSize(16).text('R', logoCx - 6, logoCy - 7);
      }

      const brandTextX = marginX + 64;
      doc.font('Helvetica-Bold')
        .fontSize(19)
        .fillColor('#0f2b48')
        .text('RAVENTIQ TECHNOLOGIES', brandTextX, 46, { width: contentWidth - 64, characterSpacing: 1.5 });

      doc.font('Helvetica')
        .fontSize(8.5)
        .fillColor('#64748b')
        .text('EXCELLENCE IN ENGINEERING, RESEARCH & DIGITAL INNOVATION', brandTextX, 70, { width: contentWidth - 64, characterSpacing: 1 });

      doc.font('Helvetica')
        .fontSize(8)
        .fillColor('#94a3b8')
        .text('Online Internship & Executive Credential Authority', brandTextX, 83, { width: contentWidth - 64 });

      // Header divider
      doc.lineWidth(1.5)
        .strokeColor('#0f2b48')
        .moveTo(marginX, 108)
        .lineTo(width - marginX, 108)
        .stroke();

      doc.lineWidth(0.75)
        .strokeColor('#b45309')
        .moveTo(marginX, 111)
        .lineTo(width - marginX, 111)
        .stroke();

      // 3. Reference Number & Issue Date Row
      const issueFormatted = formatDate(letter.issue_date);
      doc.font('Helvetica-Bold')
        .fontSize(9.5)
        .fillColor('#1e293b')
        .text(`Ref: ${letter.letter_number}`, marginX, 126, { width: contentWidth / 2 });

      doc.font('Helvetica-Bold')
        .fontSize(9.5)
        .fillColor('#1e293b')
        .text(`Date: ${issueFormatted}`, marginX + contentWidth / 2, 126, { width: contentWidth / 2, align: 'right' });

      // 4. Document Title
      let titleText = 'INTERNSHIP OFFER LETTER';
      let subtitleText = '';
      if (letter.letter_type === 'offer_stipend') {
        titleText = 'INTERNSHIP OFFER LETTER';
        subtitleText = 'STIPEND-SUPPORTED ENGAGEMENT';
      } else if (letter.letter_type === 'experience') {
        titleText = 'EXPERIENCE LETTER';
        subtitleText = 'TO WHOMSOEVER IT MAY CONCERN';
      }

      doc.font('Helvetica-Bold')
        .fontSize(16)
        .fillColor('#1e3a8a')
        .text(titleText, 0, 160, { width, align: 'center', characterSpacing: 1 });

      let cursorY = 182;
      if (subtitleText) {
        doc.font('Helvetica-Bold')
          .fontSize(9)
          .fillColor('#b45309')
          .text(subtitleText, 0, cursorY, { width, align: 'center', characterSpacing: 1 });
        cursorY += 18;
      }

      doc.lineWidth(1)
        .strokeColor('#cbd5e1')
        .moveTo(width / 2 - 90, cursorY)
        .lineTo(width / 2 + 90, cursorY)
        .stroke();

      cursorY += 22;

      // 5. Recipient Address Block (for offer letters) or Direct Body (for experience letter)
      if (letter.letter_type !== 'experience') {
        doc.font('Helvetica-Bold')
          .fontSize(10.5)
          .fillColor('#334155')
          .text('To,', marginX, cursorY);
        cursorY += 16;

        doc.font('Helvetica-Bold')
          .fontSize(12)
          .fillColor('#0f172a')
          .text(letter.student_name, marginX, cursorY);
        cursorY += 16;

        if (letter.college_name) {
          doc.font('Helvetica')
            .fontSize(10)
            .fillColor('#475569')
            .text(letter.college_name, marginX, cursorY);
          cursorY += 14;
        }
        if (letter.student_email) {
          doc.font('Helvetica')
            .fontSize(10)
            .fillColor('#475569')
            .text(letter.student_email, marginX, cursorY);
          cursorY += 14;
        }

        cursorY += 14;
      }

      const startFormatted = formatDate(letter.start_date);
      const endFormatted = letter.end_date ? formatDate(letter.end_date) : '';
      const instructorClause = letter.instructor_name
        ? ` under the direct mentorship of ${letter.instructor_name}`
        : '';

      // 6. Letter Body Content by Type
      if (letter.letter_type === 'offer_training') {
        // TRAINING OFFER LETTER (STRICTLY NO STIPEND MENTIONED)
        doc.font('Helvetica-Bold')
          .fontSize(10.5)
          .fillColor('#0f2b48')
          .text(`Subject: Welcome to Raventiq Technologies – Online Internship Offer (${letter.duration_label})`, marginX, cursorY, { width: contentWidth });
        cursorY += 24;

        doc.font('Helvetica')
          .fontSize(10.8)
          .fillColor('#1e293b')
          .text(`Dear ${letter.student_name},`, marginX, cursorY);
        cursorY += 22;

        const p1 = `We are delighted to welcome you to Raventiq Technologies! Following our review of your interest and enrollment, we are pleased to offer you an online internship training position in "${letter.program_name}" for a training duration of ${letter.duration_label}, commencing on ${startFormatted}${endFormatted ? ` and concluding on ${endFormatted}` : ''}.`;
        doc.font('Helvetica').fontSize(10.5).fillColor('#334155').text(p1, marginX, cursorY, {
          width: contentWidth,
          align: 'justify',
          lineGap: 4
        });
        cursorY = doc.y + 14;

        const p2 = `During this ${letter.duration_label} online training program${instructorClause}, you will receive structured technical sessions, guided hands-on assignments, and real-world project exposure designed to strengthen your engineering capabilities.`;
        doc.font('Helvetica').fontSize(10.5).fillColor('#334155').text(p2, marginX, cursorY, {
          width: contentWidth,
          align: 'justify',
          lineGap: 4
        });
        cursorY = doc.y + 14;

        // Summary Highlight Box (No Stipend field!)
        doc.roundedRect(marginX, cursorY, contentWidth, 68, 6).fillAndStroke('#f8fafc', '#cbd5e1');
        doc.rect(marginX, cursorY, 4, 68).fill('#0f2b48');

        doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#0f2b48')
          .text('INTERNSHIP PROGRAM DETAILS', marginX + 16, cursorY + 10);
        doc.font('Helvetica').fontSize(9.5).fillColor('#334155')
          .text(`Program / Domain:  ${letter.program_name}`, marginX + 16, cursorY + 28)
          .text(`Training Duration:  ${letter.duration_label}   |   Mode: Online   |   Start Date: ${startFormatted}`, marginX + 16, cursorY + 44);
        cursorY += 86;

        const p3 = `We look forward to your active participation, curiosity, and commitment throughout the program. Upon successful completion of your training and project deliverables, Raventiq Technologies will issue your official Internship Completion Certificate.`;
        doc.font('Helvetica').fontSize(10.5).fillColor('#334155').text(p3, marginX, cursorY, {
          width: contentWidth,
          align: 'justify',
          lineGap: 4
        });
        cursorY = doc.y + 18;

        doc.font('Helvetica').fontSize(10.5).fillColor('#1e293b')
          .text('Welcome aboard, and wishing you a rewarding learning journey with us!', marginX, cursorY, { width: contentWidth });
      } else if (letter.letter_type === 'offer_stipend') {
        // STIPEND OFFER LETTER (SEPARATE WITH STIPEND DETAILS)
        doc.font('Helvetica-Bold')
          .fontSize(10.5)
          .fillColor('#0f2b48')
          .text(`Subject: Internship Offer & Stipend Confirmation – ${letter.program_name}`, marginX, cursorY, { width: contentWidth });
        cursorY += 24;

        doc.font('Helvetica')
          .fontSize(10.8)
          .fillColor('#1e293b')
          .text(`Dear ${letter.student_name},`, marginX, cursorY);
        cursorY += 22;

        const p1 = `We are pleased to extend an offer of internship to you at Raventiq Technologies in the role/domain of "${letter.program_name}". Your engagement is scheduled for a duration of ${letter.duration_label}, commencing on ${startFormatted}${endFormatted ? ` through ${endFormatted}` : ''}${instructorClause}.`;
        doc.font('Helvetica').fontSize(10.5).fillColor('#334155').text(p1, marginX, cursorY, {
          width: contentWidth,
          align: 'justify',
          lineGap: 4
        });
        cursorY = doc.y + 14;

        // Stipend & Engagement Box
        doc.roundedRect(marginX, cursorY, contentWidth, 86, 6).fillAndStroke('#fffbeb', '#fcd34d');
        doc.rect(marginX, cursorY, 4, 86).fill('#b45309');

        doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#92400e')
          .text('ENGAGEMENT & STIPEND SUMMARY', marginX + 16, cursorY + 10);
        const safeStipendAmount = (letter.stipend_amount || 'As Agreed').replace(/₹\s*/g, 'INR ');
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#0f172a')
          .text(`Stipend:  ${safeStipendAmount} (${letter.stipend_cycle || 'Monthly'})`, marginX + 16, cursorY + 28);
        doc.font('Helvetica').fontSize(9.5).fillColor('#334155')
          .text(`Duration:  ${letter.duration_label}   |   Mode: Online   |   Start Date: ${startFormatted}`, marginX + 16, cursorY + 46)
          .text(`Program / Role:  ${letter.program_name}`, marginX + 16, cursorY + 62);
        cursorY += 104;

        const p2 = `During this tenure, you are expected to uphold high standards of technical delivery, punctuality, and confidentiality regarding company projects and intellectual property. Stipend disbursement will follow the schedule stated above, subject to active participation and milestone completion.`;
        doc.font('Helvetica').fontSize(10.5).fillColor('#334155').text(p2, marginX, cursorY, {
          width: contentWidth,
          align: 'justify',
          lineGap: 4
        });
        cursorY = doc.y + 18;

        doc.font('Helvetica').fontSize(10.5).fillColor('#1e293b')
          .text('We are excited to have you join Raventiq Technologies and look forward to your contributions.', marginX, cursorY, { width: contentWidth });
      } else {
        // EXPERIENCE LETTER
        doc.font('Helvetica-Bold')
          .fontSize(10.5)
          .fillColor('#0f2b48')
          .text(`Subject: Internship Experience Letter – ${letter.student_name}`, marginX, cursorY, { width: contentWidth });
        cursorY += 26;

        const collegeClause = letter.college_name ? ` (${letter.college_name})` : '';
        const p1 = `This is to certify that ${letter.student_name}${collegeClause} has successfully completed an online internship with Raventiq Technologies in "${letter.program_name}" for a duration of ${letter.duration_label}, from ${startFormatted} to ${endFormatted || issueFormatted}${instructorClause}.`;
        doc.font('Helvetica').fontSize(10.8).fillColor('#1e293b').text(p1, marginX, cursorY, {
          width: contentWidth,
          align: 'justify',
          lineGap: 5
        });
        cursorY = doc.y + 16;

        const defaultPerformance = `Throughout the tenure, ${letter.student_name} demonstrated strong technical aptitude, sincere dedication, timely task completion, and commendable professional conduct while contributing to practical assignments and collaborative engineering tasks.`;
        const p2 = letter.performance_summary && letter.performance_summary.trim()
          ? letter.performance_summary.trim()
          : defaultPerformance;

        doc.font('Helvetica').fontSize(10.5).fillColor('#334155').text(p2, marginX, cursorY, {
          width: contentWidth,
          align: 'justify',
          lineGap: 5
        });
        cursorY = doc.y + 16;

        // Tenure Details Summary Box
        doc.roundedRect(marginX, cursorY, contentWidth, 68, 6).fillAndStroke('#f8fafc', '#cbd5e1');
        doc.rect(marginX, cursorY, 4, 68).fill('#0f2b48');

        doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#0f2b48')
          .text('VERIFIED TENURE SUMMARY', marginX + 16, cursorY + 10);
        doc.font('Helvetica').fontSize(9.5).fillColor('#334155')
          .text(`Role / Domain:  ${letter.program_name}   |   Duration: ${letter.duration_label}`, marginX + 16, cursorY + 28)
          .text(`Tenure Period:  ${startFormatted}  to  ${endFormatted || issueFormatted}`, marginX + 16, cursorY + 44);
        cursorY += 86;

        const p3 = `We appreciate the contributions made during this association and wish ${letter.student_name} every success in all future academic and professional endeavors.`;
        doc.font('Helvetica').fontSize(10.5).fillColor('#334155').text(p3, marginX, cursorY, {
          width: contentWidth,
          align: 'justify',
          lineGap: 4
        });
      }

      // 7. Bottom Executive Signatures & QR Code Verification
      const sigY = 660;
      const drawSignatory = (sig, xPos) => {
        if (!sig) return;

        const safeFile = sig.signature_image ? path.basename(sig.signature_image) : null;
        const sigImgPath = safeFile ? path.join(PUBLIC_DIR, safeFile) : null;

        if (sigImgPath && fs.existsSync(sigImgPath)) {
          doc.image(sigImgPath, xPos + 10, sigY - 8, {
            fit: [140, 42],
            align: 'center',
            valign: 'bottom'
          });
        } else {
          doc.font('Times-Italic')
            .fontSize(20)
            .fillColor('#1e40af')
            .text(sig.name, xPos, sigY + 4, { width: 160, align: 'center' });
        }

        doc.lineWidth(1)
          .strokeColor('#0f2b48')
          .moveTo(xPos, sigY + 38)
          .lineTo(xPos + 160, sigY + 38)
          .stroke();

        doc.font('Helvetica-Bold')
          .fontSize(10.5)
          .fillColor('#0f172a')
          .text(sig.name, xPos, sigY + 44, { width: 160, align: 'center' });

        doc.font('Helvetica-Bold')
          .fontSize(7.8)
          .fillColor('#b45309')
          .text(sig.role || sig.designation || '', xPos - 15, sigY + 58, { width: 190, align: 'center' });

        doc.font('Helvetica')
          .fontSize(7.5)
          .fillColor('#64748b')
          .text(sig.organization || 'Raventiq Technologies', xPos, sigY + 78, { width: 160, align: 'center' });
      };

      if (signatories[0]) {
        drawSignatory(signatories[0], marginX);
      }
      if (signatories[1]) {
        drawSignatory(signatories[1], width - marginX - 160);
      }

      // Centered QR Code between signatures
      const qrSize = 64;
      const qrX = width / 2 - qrSize / 2;
      const qrY = sigY - 4;
      doc.image(qrBuffer, qrX, qrY, { width: qrSize, height: qrSize });

      doc.font('Helvetica-Bold')
        .fontSize(7)
        .fillColor('#0f2b48')
        .text('SCAN TO VERIFY', qrX - 25, qrY + qrSize + 5, { width: qrSize + 50, align: 'center' });

      // 8. Footer Notice
      doc.lineWidth(0.5)
        .strokeColor('#e2e8f0')
        .moveTo(marginX, height - 44)
        .lineTo(width - marginX, height - 44)
        .stroke();

      doc.font('Helvetica')
        .fontSize(7.5)
        .fillColor('#94a3b8')
        .text(
          'Raventiq Technologies  •  Official Digitally Signed Document  •  Verify Authenticity via QR Code or Reference Number',
          0,
          height - 34,
          { width, align: 'center' }
        );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = { generateLetterPdf };
