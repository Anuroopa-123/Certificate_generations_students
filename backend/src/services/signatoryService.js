const db = require('../db');

/**
 * Fetch executive signatories (SuperAdmin and Admin) from the database.
 * Ordered so SuperAdmin appears first (left signature), Admin second (right signature).
 */
async function getExecutiveSignatories() {
  const result = await db.query(
    `SELECT id, name, email, role, designation, phone, signature_title, signature_image
     FROM users
     WHERE role IN ('superadmin', 'admin')
     ORDER BY CASE WHEN role = 'superadmin' THEN 1 ELSE 2 END, id ASC
     LIMIT 2`
  );

  return result.rows.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone || '',
    system_role: u.role,
    role: u.designation,
    signature_title: u.signature_title || u.designation,
    signature_image: u.signature_image || null,
    organization: 'Raventiq Technologies',
    status: 'Authorized & Digitally Verified'
  }));
}

/**
 * Resolve contact phone dynamically from DB users based on instructor_name or issued_by.
 * Matches Anu/Anuroopa -> Anu's DB phone, Dinesh -> Dinesh's DB phone, or falls back to issuer's phone.
 */
async function resolveContactPhone(record, signatories = []) {
  const list = signatories.length > 0 ? signatories : await getExecutiveSignatories();
  const instructor = (record && record.instructor_name ? record.instructor_name : '').trim().toLowerCase();

  if (instructor) {
    const matchedByInstructor = list.find((s) => {
      const sigName = s.name.trim().toLowerCase();
      return instructor === sigName || instructor.includes(sigName) || sigName.includes(instructor);
    });
    if (matchedByInstructor && matchedByInstructor.phone) {
      return matchedByInstructor.phone;
    }
  }

  if (record && record.issued_by) {
    const matchedByIssuer = list.find((s) => String(s.id) === String(record.issued_by));
    if (matchedByIssuer && matchedByIssuer.phone) {
      return matchedByIssuer.phone;
    }
    const issuerQuery = await db.query('SELECT phone FROM users WHERE id = $1', [record.issued_by]);
    if (issuerQuery.rows.length > 0 && issuerQuery.rows[0].phone) {
      return issuerQuery.rows[0].phone;
    }
  }

  const fallback = list.find((s) => s.phone);
  return fallback ? fallback.phone : (process.env.COMPANY_PHONE || '');
}

/**
 * Resolve frontend base URL for QR verification links.
 */
function resolveClientUrl(req) {
  if (process.env.CLIENT_URL) {
    return process.env.CLIENT_URL.replace(/\/+$/, '');
  }
  if (req && req.headers && req.headers.origin) {
    return req.headers.origin.replace(/\/+$/, '');
  }
  return 'http://localhost:4200';
}

module.exports = {
  getExecutiveSignatories,
  resolveContactPhone,
  resolveClientUrl
};
