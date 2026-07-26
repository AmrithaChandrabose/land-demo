const settingsService = require('../services/settingsService');
const { asyncHandler } = require('../utils/helpers');

// GET /api/admin/settings
const getSettings = asyncHandler(async (req, res) => {
  const result = await settingsService.getSettings();
  res.json(result);
});

// GET /api/settings/public
const getPublicSettings = asyncHandler(async (req, res) => {
  const result = await settingsService.getPublicSettings();
  res.json(result);
});

// PUT /api/admin/settings
const updateSettings = asyncHandler(async (req, res) => {
  const result = await settingsService.updateSettings(req.body);
  res.json(result);
});

// PUT /api/admin/settings/:group
const updateSettingsGroup = asyncHandler(async (req, res) => {
  const result = await settingsService.updateSettingsGroup(req.params.group, req.body);
  res.json(result);
});

// POST /api/admin/settings/reset
const resetSettings = asyncHandler(async (req, res) => {
  const result = await settingsService.resetSettings();
  res.json(result);
});

module.exports = {
  getSettings,
  getPublicSettings,
  updateSettings,
  updateSettingsGroup,
  resetSettings,
};
