const { query } = require("../config/db");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const USER_COLUMNS = `
  id,
  name,
  email,
  age,
  created_at AS "createdAt",
  updated_at AS "updatedAt"
`;

const parsePositiveId = (rawId) => {
  if (!/^\d+$/.test(String(rawId))) return null;
  const parsed = Number(rawId);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
};

const validateName = (name) => {
  if (typeof name !== "string") return "Field 'name' must be a string.";
  const trimmed = name.trim();
  if (trimmed.length < 2 || trimmed.length > 80) {
    return "Field 'name' must be between 2 and 80 characters.";
  }
  return null;
};

const validateEmail = (email) => {
  if (typeof email !== "string") return "Field 'email' must be a string.";
  const normalized = email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalized) || normalized.length > 120) {
    return "Field 'email' must be a valid email address.";
  }
  return null;
};

const validateAge = (age) => {
  if (typeof age !== "number" || !Number.isInteger(age)) {
    return "Field 'age' must be an integer.";
  }
  if (age < 1 || age > 120) {
    return "Field 'age' must be between 1 and 120.";
  }
  return null;
};

// GET /api/users
const getAllUsers = async (req, res, next) => {
  try {
    const { email } = req.query;

    if (email) {
      const queryEmail = String(email).trim().toLowerCase();
      const result = await query(
        `SELECT ${USER_COLUMNS} FROM users WHERE LOWER(email) = $1 ORDER BY id ASC`,
        [queryEmail]
      );
      return res.status(200).json({
        success: true,
        count: result.rows.length,
        data: result.rows,
      });
    }

    const result = await query(`SELECT ${USER_COLUMNS} FROM users ORDER BY id ASC`);
    return res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (err) {
    return next(err);
  }
};

// GET /api/users/:id
const getUserById = async (req, res, next) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID. Must be a positive integer.",
      });
    }

    const result = await query(
      `SELECT ${USER_COLUMNS} FROM users WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `User with id ${id} not found.`,
      });
    }

    return res.status(200).json({
      success: true,
      data: result.rows[0],
    });
  } catch (err) {
    return next(err);
  }
};

// POST /api/users
const createUser = async (req, res, next) => {
  try {
    const { name, email, age } = req.body || {};

    const nameError = validateName(name);
    if (nameError) {
      return res.status(400).json({ success: false, message: nameError });
    }

    const emailError = validateEmail(email);
    if (emailError) {
      return res.status(400).json({ success: false, message: emailError });
    }

    const ageError = validateAge(age);
    if (ageError) {
      return res.status(400).json({ success: false, message: ageError });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const duplicateCheck = await query(
      "SELECT id FROM users WHERE LOWER(email) = $1",
      [normalizedEmail]
    );

    if (duplicateCheck.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "A user with this email already exists.",
      });
    }

    const result = await query(
      `INSERT INTO users (name, email, age)
       VALUES ($1, $2, $3)
       RETURNING ${USER_COLUMNS}`,
      [name.trim(), normalizedEmail, age]
    );

    return res.status(201).json({
      success: true,
      message: "User created successfully.",
      data: result.rows[0],
    });
  } catch (err) {
    return next(err);
  }
};

// PUT /api/users/:id
const updateUser = async (req, res, next) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID. Must be a positive integer.",
      });
    }

    const existingResult = await query(
      `SELECT ${USER_COLUMNS} FROM users WHERE id = $1`,
      [id]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `User with id ${id} not found.`,
      });
    }

    const currentUser = existingResult.rows[0];
    const { name, email, age } = req.body || {};

    let nextName = currentUser.name;
    let nextEmail = currentUser.email;
    let nextAge = currentUser.age;

    if (name !== undefined) {
      const nameError = validateName(name);
      if (nameError) {
        return res.status(400).json({ success: false, message: nameError });
      }
      nextName = name.trim();
    }

    if (email !== undefined) {
      const emailError = validateEmail(email);
      if (emailError) {
        return res.status(400).json({ success: false, message: emailError });
      }
      nextEmail = email.trim().toLowerCase();

      const conflictResult = await query(
        "SELECT id FROM users WHERE LOWER(email) = $1 AND id <> $2",
        [nextEmail, id]
      );
      if (conflictResult.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: "Another user already uses this email.",
        });
      }
    }

    if (age !== undefined) {
      const ageError = validateAge(age);
      if (ageError) {
        return res.status(400).json({ success: false, message: ageError });
      }
      nextAge = age;
    }

    const updatedResult = await query(
      `UPDATE users
       SET name = $1, email = $2, age = $3, updated_at = NOW()
       WHERE id = $4
       RETURNING ${USER_COLUMNS}`,
      [nextName, nextEmail, nextAge, id]
    );

    return res.status(200).json({
      success: true,
      message: "User updated successfully.",
      data: updatedResult.rows[0],
    });
  } catch (err) {
    return next(err);
  }
};

// DELETE /api/users/:id
const deleteUser = async (req, res, next) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID. Must be a positive integer.",
      });
    }

    const deletedResult = await query(
      `DELETE FROM users WHERE id = $1 RETURNING ${USER_COLUMNS}`,
      [id]
    );

    if (deletedResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `User with id ${id} not found.`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "User deleted successfully.",
      data: deletedResult.rows[0],
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
};
