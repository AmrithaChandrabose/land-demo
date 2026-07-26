const adminService = require('../services/adminService');
const { asyncHandler } = require('../utils/helpers');

// GET /api/admin/users
const getUsers = asyncHandler(async (req, res) => {
  const result = await adminService.getUsers(req.query);
  res.json(result);
});

// GET /api/admin/users/:id
const getUserById = asyncHandler(async (req, res) => {
  const result = await adminService.getUserById(req.params.id);
  res.json(result);
});

// POST /api/admin/users
const createUser = asyncHandler(async (req, res) => {
  const result = await adminService.createUser(req.body);
  res.status(201).json(result);
});

// PUT /api/admin/users/:id
const updateUser = asyncHandler(async (req, res) => {
  const result = await adminService.updateUser(req.params.id, req.body);
  res.json(result);
});

// PUT /api/admin/users/:id/status
const updateUserStatus = asyncHandler(async (req, res) => {
  const result = await adminService.updateUserStatus(req.params.id, req.body.isActive);
  res.json(result);
});

// PUT /api/admin/users/:id/role
const updateUserRole = asyncHandler(async (req, res) => {
  const result = await adminService.updateUserRole(req.params.id, req.body.role);
  res.json(result);
});

// DELETE /api/admin/users/:id
const deleteUser = asyncHandler(async (req, res) => {
  const result = await adminService.deleteUser(req.user._id, req.params.id);
  res.json(result);
});

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  updateUserStatus,
  updateUserRole,
  deleteUser,
};
