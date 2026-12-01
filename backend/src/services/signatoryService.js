const db = require('../db');

/**
 * Fetch executive signatories (SuperAdmin and Admin) from the database.
 * Ordered so SuperAdmin appears first (left signature), Admin second (right signature).
 */
async function getExecutiveSignatories() {
  const result = await db.query(
    `SELECT id, name, email, role, designation, signature_title, signature_image
     FROM users
     WHERE role IN ('superadmin', 'admin')
     ORDER BY CASE WHEN role = 'superadmin' THEN 1 ELSE 2 END, id ASC
     LIMIT 2`
  );

  return result.rows.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    system_role: u.role,
    role: u.designation,
    signature_title: u.signature_title || u.designation,
    signature_image: u.signature_image || null,
    organization: 'Raventiq Technologies',
    status: 'Authorized & Digitally Verified'
  }));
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
  resolveClientUrl
};
