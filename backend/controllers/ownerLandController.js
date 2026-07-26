const ownerService = require('../services/ownerService');
const landService = require('../services/landService');
const { asyncHandler } = require('../utils/helpers');

// GET /api/owner/lands
const getMyLands = asyncHandler(async (req, res) => {
  const result = await ownerService.getMyLands(req.user._id, req.query);
  res.json(result);
});

// GET /api/owner/lands/:id
const getMyLandById = asyncHandler(async (req, res) => {
  const result = await ownerService.getMyLandById(req.user._id, req.params.id);
  res.json(result);
});

// POST /api/owner/lands
const createLand = asyncHandler(async (req, res) => {
  const result = await landService.createLand(req.user._id, req.body);
  res.status(201).json(result);
});

// PUT /api/owner/lands/:id
const updateLand = asyncHandler(async (req, res) => {
  const result = await landService.updateLand(req.params.id, req.user._id, req.body);
  res.json(result);
});

// PUT /api/owner/lands/:id/status
const updateLandStatus = asyncHandler(async (req, res) => {
  const result = await ownerService.updateLandStatus(
    req.user._id,
    req.params.id,
    req.body.status
  );
  res.json(result);
});

// DELETE /api/owner/lands/:id
const deleteLand = asyncHandler(async (req, res) => {
  const result = await ownerService.deleteOwnerLand(req.user._id, req.params.id);
  res.json(result);
});

module.exports = {
  getMyLands,
  getMyLandById,
  createLand,
  updateLand,
  updateLandStatus,
  deleteLand,
};
