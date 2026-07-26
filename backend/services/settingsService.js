const settingsRepository = require('../repositories/settingsRepository');
const Settings = require('../models/Settings');

const GROUPS = ['general', 'ui', 'platform', 'payment', 'notifications'];

class SettingsService {
  async getSettings() {
    return settingsRepository.getSettings();
  }

  async getPublicSettings() {
    const s = await settingsRepository.getSettings();
    return {
      general: {
        siteName: s.general.siteName,
        supportEmail: s.general.supportEmail,
        supportPhone: s.general.supportPhone,
        currency: s.general.currency,
        currencySymbol: s.general.currencySymbol,
        maintenanceMode: s.general.maintenanceMode,
        maintenanceMessage: s.general.maintenanceMode ? s.general.maintenanceMessage : '',
      },
      ui: s.ui,
      platform: {
        allowRegistration: s.platform.allowRegistration,
        allowOwnerRegistration: s.platform.allowOwnerRegistration,
        minLeaseDurationMonths: s.platform.minLeaseDurationMonths,
        maxImagesPerLand: s.platform.maxImagesPerLand,
      },
      payment: {
        mode: s.payment.mode,
        enabledMethods: s.payment.enabledMethods,
      },
    };
  }

  async updateSettings(body) {
    const settings = await settingsRepository.getSettings();

    GROUPS.forEach((group) => {
      if (body[group] && typeof body[group] === 'object') {
        Object.keys(body[group]).forEach((key) => {
          settings[group][key] = body[group][key];
        });
        settings.markModified(group);
      }
    });

    return settings.save();
  }

  async updateSettingsGroup(group, body) {
    if (!GROUPS.includes(group)) {
      const err = new Error(`Invalid settings group. Must be one of: ${GROUPS.join(', ')}`);
      err.statusCode = 400;
      throw err;
    }

    const settings = await settingsRepository.getSettings();
    Object.keys(body || {}).forEach((key) => {
      settings[group][key] = body[key];
    });
    settings.markModified(group);

    const updated = await settings.save();
    return { [group]: updated[group] };
  }

  async resetSettings() {
    await Settings.deleteOne({ key: 'global' });
    const settings = await settingsRepository.getSettings();
    return { message: 'Settings reset to defaults', settings };
  }
}

module.exports = new SettingsService();
