const requestService = require('../services/requestService');
const { asyncHandler } = require('../utils/helpers');

// POST /api/requests (seeker)
const createRequest = asyncHandler(async (req, res) => {
  const result = await requestService.createRequest(req.user, req.body);
  res.status(201).json(result);
});

// GET /api/requests/seeker (seeker)
const getSeekerRequests = asyncHandler(async (req, res) => {
  const result = await requestService.getSeekerRequests(req.user._id);
  res.json(result);
});

// GET /api/requests/owner (owner)
const getOwnerRequests = asyncHandler(async (req, res) => {
  const result = await requestService.getOwnerRequests(req.user._id);
  res.json(result);
});

// PUT /api/requests/:id/status (owner) - approve/reject
const updateRequestStatus = asyncHandler(async (req, res) => {
  const result = await requestService.updateRequestStatus(
    req.user._id,
    req.params.id,
    req.body
  );
  res.json(result);
});

module.exports = {
  createRequest,
  getSeekerRequests,
  getOwnerRequests,
  updateRequestStatus,
};
