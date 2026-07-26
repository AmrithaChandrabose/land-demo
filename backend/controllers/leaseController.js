const leaseService = require('../services/leaseService');
const { asyncHandler } = require('../utils/helpers');

// GET /api/leases/seeker (seeker)
const getSeekerLeases = asyncHandler(async (req, res) => {
  const result = await leaseService.getSeekerLeases(req.user._id);
  res.json(result);
});

// GET /api/leases/owner (owner)
const getOwnerLeases = asyncHandler(async (req, res) => {
  const result = await leaseService.getOwnerLeases(req.user._id);
  res.json(result);
});

// GET /api/leases/:id (owner or seeker involved or admin)
const getLeaseById = asyncHandler(async (req, res) => {
  const result = await leaseService.getLeaseById(req.params.id, req.user);
  res.json(result);
});

module.exports = { getSeekerLeases, getOwnerLeases, getLeaseById };
