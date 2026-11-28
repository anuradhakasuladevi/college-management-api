const Role = require('../models/Role');
const User = require('../models/User');
const env = require('../config/env');
const { ROLES, ROLE_VALUES, ROLE_PERMISSIONS } = require('../utils/constants');

/**
 * Ensures predefined roles exist in the Roles collection with up-to-date permissions.
 * @returns {Promise<void>}
 */
async function seedRoles() {
  const operations = ROLE_VALUES.map((roleName) =>
    Role.findOneAndUpdate(
      { name: roleName },
      { name: roleName, permissions: ROLE_PERMISSIONS[roleName] || [] },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
  );
  await Promise.all(operations);
}

/**
 * Ensures the default admin account from environment variables exists.
 * @returns {Promise<{ created: boolean, admin: import('mongoose').Document } | null>}
 */
async function seedDefaultAdmin() {
  const { name, email, password } = env.adminSeed;
  if (!name || !email || !password) {
    return null;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return { created: false, admin: existing };
  }

  const admin = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: ROLES.ADMIN,
    isActive: true,
  });

  return { created: true, admin };
}

module.exports = {
  seedRoles,
  seedDefaultAdmin,
};
