const bcrypt = require('bcryptjs');
const db = require('../db');

async function seedDatabase() {
  console.log('--- Seeding Raventiq Technologies Database ---');
  try {
    // 1. Seed Users
    const anuPassword = await bcrypt.hash('Anu@CTO2026', 10);
    const dineshPassword = await bcrypt.hash('Dinesh@CBO2026', 10);

    const userCheck = await db.query('SELECT COUNT(*) FROM users');
    if (parseInt(userCheck.rows[0].count, 10) === 0) {
      await db.query(
        `INSERT INTO users (name, email, password_hash, role, designation, phone, signature_title, signature_image)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          'Anu',
          'anu@raventiq.com',
          anuPassword,
          'superadmin',
          'Co-Founder & Chief Technology Officer (CTO)',
          '+91 98765 43210',
          'Co-Founder & CTO',
          'anu-signature.png'
        ]
      );

      await db.query(
        `INSERT INTO users (name, email, password_hash, role, designation, phone, signature_title, signature_image)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          'Dinesh',
          'dinesh@raventiq.com',
          dineshPassword,
          'admin',
          'Co-Founder & Chief Business Officer (CBO)',
          '+91 98765 43211',
          'Co-Founder & CBO',
          'dinesh-signature.png'
        ]
      );

      console.log('Created Users: Anu (SuperAdmin/CTO) and Dinesh (Admin/CBO)');
    } else {
      console.log('Users already exist in database, skipping user seed.');
    }

    // 2. Seed Default Instructors
    await db.query(
      `INSERT INTO instructors (name, designation)
       VALUES
         ('Anuroopa', 'Co-Founder & Chief Technology Officer (CTO)'),
         ('Dinesh', 'Co-Founder & Chief Business Officer (CBO)')
       ON CONFLICT (name) DO NOTHING`
    );
    console.log('Instructors seeded successfully.');

    // 3. Seed Program Durations
    await db.query(
      `INSERT INTO program_durations (label, sort_order)
       VALUES
         ('1 Week', 1),
         ('2 Weeks', 2),
         ('3 Weeks', 3),
         ('1 Month', 4),
         ('2 Months', 5),
         ('6 Months', 6)
       ON CONFLICT (label) DO NOTHING`
    );
    console.log('Program durations seeded successfully.');

    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
}

seedDatabase();
