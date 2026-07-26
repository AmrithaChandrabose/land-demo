const landService = require('../services/landService');
const { asyncHandler } = require('../utils/helpers');

// GET /api/lands (public, with filters)
const getLands = asyncHandler(async (req, res) => {
  const result = await landService.getLands(req.query);
  res.json(result);
});

// GET /api/lands/:id (public)
const getLandById = asyncHandler(async (req, res) => {
  const result = await landService.getLandById(req.params.id);
  res.json(result);
});

// POST /api/lands (owner)
const createLand = asyncHandler(async (req, res) => {
  const result = await landService.createLand(req.user._id, req.body);
  res.status(201).json(result);
});

// PUT /api/lands/:id (owner - own listing only)
const updateLand = asyncHandler(async (req, res) => {
  const result = await landService.updateLand(req.params.id, req.user._id, req.body);
  res.json(result);
});

// DELETE /api/lands/:id (owner - own listing only)
const deleteLand = asyncHandler(async (req, res) => {
  const result = await landService.deleteLand(req.params.id, req.user._id);
  res.json(result);
});

// GET /api/lands/owner/my-lands (owner)
const getMyLands = asyncHandler(async (req, res) => {
  const result = await landService.getMyLands(req.user._id);
  res.json(result);
});

module.exports = {
  getLands,
  getLandById,
  createLand,
  updateLand,
  deleteLand,
  getMyLands,
};
