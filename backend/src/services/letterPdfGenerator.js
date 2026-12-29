const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');

const PUBLIC_DIR = path.resolve(__dirname, '../../../frontend/public');
const LOGO_PATH = path.join(PUBLIC_DIR, 'raven_logo.jpeg');

function formatShortDate(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function formatLongDate(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  const day = d.getDate();
  const suffix =
    day % 10 === 1 && day !== 11 ? 'st' :
    day % 10 === 2 && day !== 12 ? 'nd' :
    day % 10 === 3 && day !== 13 ? 'rd' : 'th';
  const monthYear = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  return `${day}${suffix} ${monthYear}`;
}

/**
 * Draw modern corporate letterhead header & footer waves on the current page.
 */
function drawLetterheadChrome(doc, width, height, marginX, company) {
  // 1. Clean pure white background
  doc.rect(0, 0, width, height).fill('#ffffff');

  // 2. Top-right flowing geometric wave accents (Raventiq Navy + Cyan + Slate)
  doc.save();
  doc.moveTo(width * 0.56, 0)
    .bezierCurveTo(width * 0.72, 24, width * 0.86, 12, width, 42)
    .lineTo(width, 0)
    .closePath()
    .fill('#e2e8f0');

  doc.moveTo(width * 0.66, 0)
    .bezierCurveTo(width * 0.78, 18, width * 0.90, 20, width, 34)
    .lineTo(width, 0)
    .closePath()
    .fill('#0284c7');

  doc.moveTo(width * 0.76, 0)
    .bezierCurveTo(width * 0.86, 10, width * 0.94, 14, width, 22)
    .lineTo(width, 0)
    .closePath()
    .fill('#0f2b48');
  doc.restore();

  // 3. Top-left Brand Logo + Wordmark
  const logoCx = marginX + 20;
  const logoCy = 46;
  const logoRadius = 20;

  if (fs.existsSync(LOGO_PATH)) {
    doc.save();
    doc.circle(logoCx, logoCy, logoRadius).clip();
    doc.image(LOGO_PATH, logoCx - logoRadius, logoCy - logoRadius, {
      width: logoRadius * 2,
      height: logoRadius * 2
    });
    doc.restore();
    doc.circle(logoCx, logoCy, logoRadius).lineWidth(1.25).stroke('#0284c7');
  } else {
    doc.circle(logoCx, logoCy, 18).fill('#0f2b48');
    doc.font('Helvetica-Bold').fillColor('#38bdf8').fontSize(14).text('R', logoCx - 5, logoCy - 6);
  }

  doc.font('Helvetica-Bold')
    .fontSize(17)
    .fillColor('#0f2b48')
    .text('raventiq', marginX + 48, 33, { continued: true })
    .fillColor('#64748b')
    .font('Helvetica')
    .text(' technologies');

  doc.font('Helvetica')
    .fontSize(7.5)
    .fillColor('#64748b')
    .text('ENGINEERING, RESEARCH & DIGITAL INNOVATION', marginX + 49, 53, { characterSpacing: 0.8 });

  // 4. Bottom-left / bottom-wide layered geometric wave footer
  doc.save();
  // Soft light-cyan wave sweeping across bottom
  doc.moveTo(0, height - 38)
    .bezierCurveTo(width * 0.25, height - 12, width * 0.65, height - 16, width, height - 46)
    .lineTo(width, height)
    .lineTo(0, height)
    .closePath()
    .fill('#38bdf8');

  // Deep teal/cyan mid polygon
  doc.moveTo(0, height - 32)
    .lineTo(width * 0.54, height - 4)
    .lineTo(width, height - 34)
    .lineTo(width, height)
    .lineTo(0, height)
    .closePath()
    .fill('#0284c7');

  // Deep navy corner triangle
  doc.moveTo(0, height - 24)
    .lineTo(width * 0.42, height)
    .lineTo(0, height)
    .closePath()
    .fill('#0f2b48');

  doc.moveTo(width * 0.55, height)
    .lineTo(width, height - 26)
    .lineTo(width, height)
    .closePath()
    .fill('#0f2b48');
  doc.restore();

  // 5. Company Contact Info above bottom wave (right-aligned two-column block)
  const contactY = height - 66;
  const col1X = width * 0.34;
  const col2X = width * 0.62;

  doc.font('Helvetica').fontSize(8).fillColor('#334155');
  if (company.phone) {
    doc.text(company.phone, col1X, contactY, { width: 145 });
  }
  if (company.website) {
    doc.text(company.website, col1X, contactY + 12, { width: 145 });
  }

  doc.font('Helvetica-Bold').fontSize(8).fillColor('#0f172a')
    .text(company.name, col2X, contactY, { width: 185 });
  if (company.address) {
    doc.font('Helvetica').fontSize(7.8).fillColor('#475569')
      .text(company.address, col2X, contactY + 11, { width: 185 });
  }
}

/**
 * Draw executive signatures + compact centered QR verification block.
 */
function drawSignaturesAndQr(doc, width, marginX, sigY, verifyUrl, qrBuffer, signatories) {
  const drawSigBlock = (sig, xPos, blockW) => {
    if (!sig) return;

    const safeFile = sig.signature_image ? path.basename(sig.signature_image) : null;
    const sigImgPath = safeFile ? path.join(PUBLIC_DIR, safeFile) : null;

    if (sigImgPath && fs.existsSync(sigImgPath)) {
      doc.image(sigImgPath, xPos, sigY, {
        fit: [125, 36],
        align: 'left',
        valign: 'bottom'
      });
    } else {
      doc.font('Times-Italic')
        .fontSize(19)
        .fillColor('#1e40af')
        .text(sig.name, xPos, sigY + 10, { width: blockW });
    }

    doc.lineWidth(0.75)
      .strokeColor('#64748b')
      .moveTo(xPos, sigY + 40)
      .lineTo(xPos + 135, sigY + 40)
      .stroke();

    doc.font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor('#0f172a')
      .text(sig.name, xPos, sigY + 45, { width: blockW });

    doc.font('Helvetica')
      .fontSize(8)
      .fillColor('#475569')
      .text(sig.role || sig.designation || '', xPos, sigY + 58, { width: blockW });
  };

  if (signatories[0]) {
    drawSigBlock(signatories[0], marginX, 175);
  }
  if (signatories[1]) {
    drawSigBlock(signatories[1], marginX + 195, 175);
  }

  // Compact QR verification stamp on the right side aligned with signatures
  const qrSize = 54;
  const qrX = width - marginX - qrSize;
  const qrY = sigY + 2;
  doc.image(qrBuffer, qrX, qrY, { width: qrSize, height: qrSize });

  doc.font('Helvetica-Bold')
    .fontSize(6.5)
    .fillColor('#0f2b48')
    .text('SCAN TO VERIFY', qrX - 15, qrY + qrSize + 4, { width: qrSize + 30, align: 'center' });
}

/**
 * Generate a sleek corporate 2-page Offer Letter (with Annexure-A) or 1-page Experience Letter PDF.
 */
async function generateLetterPdf(letter, verifyUrl, signatories = [], contactPhone = '') {
  return new Promise(async (resolve, reject) => {
    try {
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
      const marginX = 56;
      const contentWidth = width - marginX * 2;

      const company = {
        name: process.env.COMPANY_NAME || 'Raventiq Technologies',
        phone: contactPhone || process.env.COMPANY_PHONE || '',
        website: process.env.COMPANY_WEBSITE || 'www.raventiq.com',
        address: process.env.COMPANY_ADDRESS || 'Chennai, Tamil Nadu, India'
      };

      const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
        errorCorrectionLevel: 'H',
        margin: 1,
        width: 120,
        color: { dark: '#0f172a', light: '#ffffff' }
      });
      const qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');

      // ================= PAGE 1 =================
      drawLetterheadChrome(doc, width, height, marginX, company);

      // Top classification label (like "Personal & Confidential")
      const classification = letter.letter_type === 'experience'
        ? 'TO WHOMSOEVER IT MAY CONCERN'
        : 'Personal & Confidential';

      doc.font('Helvetica-BoldOblique')
        .fontSize(10.5)
        .fillColor('#0f172a')
        .text(classification, 0, 92, { width, align: 'center' });

      // Ref & Date row
      doc.font('Helvetica')
        .fontSize(9.5)
        .fillColor('#475569')
        .text(`Ref: ${letter.letter_number}`, marginX, 120, { width: contentWidth / 2 });

      doc.font('Helvetica-Bold')
        .fontSize(9.5)
        .fillColor('#0f172a')
        .text(`Date: ${formatShortDate(letter.issue_date)}`, marginX + contentWidth / 2, 120, {
          width: contentWidth / 2,
          align: 'right'
        });

      const startLong = formatLongDate(letter.start_date);
      const endLong = letter.end_date ? formatLongDate(letter.end_date) : '';
      const instructorClause = letter.instructor_name
        ? ` under the mentorship of ${letter.instructor_name}`
        : '';

      let cursorY = 148;

      if (letter.letter_type === 'offer_training') {
        // OFFER LETTER (TRAINING — STRICTLY NO STIPEND MENTIONED)
        doc.font('Helvetica-Bold')
          .fontSize(10.5)
          .fillColor('#0f172a')
          .text(`Dear ${letter.student_name},`, marginX, cursorY);
        cursorY += 24;

        const p1 = `We would like to congratulate and welcome you on being selected for an online internship with Raventiq Technologies. Your internship training is scheduled to start effective from ${startLong} for a duration of ${letter.duration_label}${endLong ? ` (concluding on ${endLong})` : ''}. At Raventiq Technologies, you will focus on learning and building practical solutions in ${letter.program_name}${instructorClause}.`;
        doc.font('Helvetica').fontSize(10.3).fillColor('#1e293b').text(p1, marginX, cursorY, {
          width: contentWidth,
          align: 'justify',
          lineGap: 4
        });
        cursorY = doc.y + 16;

        const p2 = `Training Structure & Schedule: This ${letter.duration_label} online internship is structured as a guided practical learning phase featuring live technical sessions, hands-on assignments, and project reviews. Trainees are expected to maintain regular attendance, complete assigned modules on schedule, and uphold professional conduct throughout the program.`;
        doc.font('Helvetica').fontSize(10.3).fillColor('#1e293b').text(p2, marginX, cursorY, {
          width: contentWidth,
          align: 'justify',
          lineGap: 4
        });
        cursorY = doc.y + 16;

        const p3 = `Upon successful completion of the internship program and final project assessment, Raventiq Technologies will award you an official digitally verifiable Internship Completion Certificate and Experience Letter.`;
        doc.font('Helvetica').fontSize(10.3).fillColor('#1e293b').text(p3, marginX, cursorY, {
          width: contentWidth,
          align: 'justify',
          lineGap: 4
        });
        cursorY = doc.y + 16;

        const p4 = `The documents listed in Annexure-A are required to be submitted along with your acceptance of this offer letter prior to onboarding.`;
        doc.font('Helvetica').fontSize(10.3).fillColor('#1e293b').text(p4, marginX, cursorY, {
          width: contentWidth,
          align: 'justify',
          lineGap: 4
        });
        cursorY = doc.y + 24;
      } else if (letter.letter_type === 'offer_stipend') {
        // STIPEND OFFER LETTER (SEPARATE WITH STIPEND)
        const safeStipend = (letter.stipend_amount || 'As Agreed').replace(/₹\s*/g, 'Rs. ');
        const cycleLabel = (letter.stipend_cycle || 'Monthly').toLowerCase();

        doc.font('Helvetica-Bold')
          .fontSize(10.5)
          .fillColor('#0f172a')
          .text(`Dear ${letter.student_name},`, marginX, cursorY);
        cursorY += 24;

        const p1 = `We would like to congratulate you on being selected for an internship with Raventiq Technologies. Your internship is scheduled to start effective from ${startLong} for a period of ${letter.duration_label}${endLong ? ` (concluding on ${endLong})` : ''}. At Raventiq Technologies, you will spend your internship period working on ${letter.program_name}${instructorClause}. During the internship, your stipend will be ${safeStipend} (${cycleLabel}).`;
        doc.font('Helvetica').fontSize(10.3).fillColor('#1e293b').text(p1, marginX, cursorY, {
          width: contentWidth,
          align: 'justify',
          lineGap: 4
        });
        cursorY = doc.y + 16;

        const p2 = `Engagement Terms: The trainee must actively participate in all scheduled sessions, project sprints, and assessments throughout the ${letter.duration_label} engagement. Stipend disbursement is subject to satisfactory attendance, adherence to company confidentiality standards, and timely completion of assigned project deliverables.`;
        doc.font('Helvetica').fontSize(10.3).fillColor('#1e293b').text(p2, marginX, cursorY, {
          width: contentWidth,
          align: 'justify',
          lineGap: 4
        });
        cursorY = doc.y + 16;

        const p3 = `Upon successful completion of the internship assessment, Raventiq Technologies will issue your official digitally verifiable Internship Completion Certificate and Experience Letter.`;
        doc.font('Helvetica').fontSize(10.3).fillColor('#1e293b').text(p3, marginX, cursorY, {
          width: contentWidth,
          align: 'justify',
          lineGap: 4
        });
        cursorY = doc.y + 16;

        const p4 = `The documents listed in Annexure-A are required to be submitted along with your acceptance of this offer letter within 2 business days of receiving this letter.`;
        doc.font('Helvetica').fontSize(10.3).fillColor('#1e293b').text(p4, marginX, cursorY, {
          width: contentWidth,
          align: 'justify',
          lineGap: 4
        });
        cursorY = doc.y + 24;
      } else {
        // EXPERIENCE LETTER (1 PAGE)
        doc.font('Helvetica-Bold')
          .fontSize(13)
          .fillColor('#0f2b48')
          .text('EXPERIENCE LETTER', 0, cursorY, { width, align: 'center', characterSpacing: 1 });
        cursorY += 32;

        const collegeClause = letter.college_name ? ` (${letter.college_name})` : '';
        const p1 = `This is to certify that ${letter.student_name}${collegeClause} has successfully completed an online internship with Raventiq Technologies in the domain of ${letter.program_name} for a duration of ${letter.duration_label}, effective from ${startLong} to ${endLong || formatLongDate(letter.issue_date)}${instructorClause}.`;
        doc.font('Helvetica').fontSize(10.5).fillColor('#1e293b').text(p1, marginX, cursorY, {
          width: contentWidth,
          align: 'justify',
          lineGap: 5
        });
        cursorY = doc.y + 18;

        const defaultPerf = `During this tenure at Raventiq Technologies, ${letter.student_name} exhibited strong technical proficiency, sincere dedication, and commendable professional conduct while delivering assigned project milestones on schedule.`;
        const p2 = letter.performance_summary && letter.performance_summary.trim()
          ? letter.performance_summary.trim()
          : defaultPerf;

        doc.font('Helvetica').fontSize(10.5).fillColor('#1e293b').text(p2, marginX, cursorY, {
          width: contentWidth,
          align: 'justify',
          lineGap: 5
        });
        cursorY = doc.y + 18;

        const p3 = `We appreciate the contributions made during this internship and wish ${letter.student_name} continued success in all future academic and professional endeavors.`;
        doc.font('Helvetica').fontSize(10.5).fillColor('#1e293b').text(p3, marginX, cursorY, {
          width: contentWidth,
          align: 'justify',
          lineGap: 5
        });
        cursorY = doc.y + 36;
      }

      // Sign-off Block ("For Raventiq Technologies")
      const sigBlockTop = Math.max(cursorY, letter.letter_type === 'experience' ? 540 : 495);
      doc.font('Helvetica-Bold')
        .fontSize(10)
        .fillColor('#0f172a')
        .text(`For ${company.name}`, marginX, sigBlockTop);

      drawSignaturesAndQr(doc, width, marginX, sigBlockTop + 18, verifyUrl, qrBuffer, signatories);

      // Candidate Acceptance Block (on Offer Letters only)
      if (letter.letter_type !== 'experience') {
        const acceptY = sigBlockTop + 104;
        doc.font('Helvetica-Bold')
          .fontSize(9.5)
          .fillColor('#0f172a')
          .text('I agree to the terms of internship set forth above.', marginX, acceptY);

        doc.font('Helvetica-Bold')
          .fontSize(9.5)
          .fillColor('#1e293b')
          .text('Signature: ________________________', marginX, acceptY + 20)
          .text('Name: ____________________________', marginX, acceptY + 36)
          .text('Date Accepted: ____________________', marginX, acceptY + 52);

        // ================= PAGE 2 (ANNEXURE - A) =================
        doc.addPage({ size: 'A4', layout: 'portrait', margins: { top: 0, bottom: 0, left: 0, right: 0 } });
        drawLetterheadChrome(doc, width, height, marginX, company);

        doc.font('Helvetica-Bold')
          .fontSize(11.5)
          .fillColor('#0f172a')
          .text('Annexure - A', 0, 128, { width, align: 'center' });

        const docsList = letter.letter_type === 'offer_stipend'
          ? [
              'Copy of College ID Card / Bonafide Certificate from your current institution.',
              'Copy of latest Semester Marksheet / Academic Transcript.',
              'Updated Resume / Curriculum Vitae (CV).',
              'Copy of PAN Card (Both sides) for stipend processing.',
              'Copy of Aadhaar Card / Passport / Driving License for identity verification.',
              'Recent Passport-size Photograph (digital copy).'
            ]
          : [
              'Copy of College ID Card / Bonafide Certificate from your current institution.',
              'Copy of latest Semester Marksheet / Academic Transcript, if applicable.',
              'Updated Resume / Curriculum Vitae (CV).',
              'Copy of Government Photo ID (Aadhaar Card / Passport / Driving License) for identity verification.',
              'Recent Passport-size Photograph (digital copy).'
            ];

        const tableX = marginX;
        let tableY = 164;
        const snoColW = 64;
        const descColW = contentWidth - snoColW;
        const headerH = 34;

        // Table Header
        doc.rect(tableX, tableY, snoColW, headerH).lineWidth(0.8).stroke('#334155');
        doc.rect(tableX + snoColW, tableY, descColW, headerH).lineWidth(0.8).stroke('#334155');

        doc.font('Helvetica-Bold').fontSize(9.8).fillColor('#0f172a')
          .text('S no', tableX, tableY + 11, { width: snoColW, align: 'center' })
          .text('Documents to be provided', tableX + snoColW, tableY + 11, { width: descColW, align: 'center' });

        tableY += headerH;

        // Table Rows
        docsList.forEach((docText, idx) => {
          doc.font('Helvetica').fontSize(9.8);
          const textH = doc.heightOfString(docText, { width: descColW - 24, lineGap: 3 });
          const rowH = Math.max(46, textH + 22);

          doc.rect(tableX, tableY, snoColW, rowH).lineWidth(0.8).stroke('#334155');
          doc.rect(tableX + snoColW, tableY, descColW, rowH).lineWidth(0.8).stroke('#334155');

          doc.font('Helvetica').fontSize(9.8).fillColor('#1e293b')
            .text(String(idx + 1), tableX, tableY + (rowH - 10) / 2, { width: snoColW, align: 'center' })
            .text(docText, tableX + snoColW + 12, tableY + 11, { width: descColW - 24, lineGap: 3 });

          tableY += rowH;
        });
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = { generateLetterPdf };
