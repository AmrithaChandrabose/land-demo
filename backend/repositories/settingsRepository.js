const Settings = require('../models/Settings');

class SettingsRepository {
  async getSettings() {
    return Settings.getSettings();
  }

  async updateSettings(updateData) {
    let settings = await Settings.findOne({ key: 'global' });
    if (!settings) {
      settings = new Settings({ key: 'global' });
    }

    if (updateData.general) Object.assign(settings.general, updateData.general);
    if (updateData.ui) Object.assign(settings.ui, updateData.ui);
    if (updateData.platform) Object.assign(settings.platform, updateData.platform);
    if (updateData.payment) Object.assign(settings.payment, updateData.payment);
    if (updateData.notifications) Object.assign(settings.notifications, updateData.notifications);

    return settings.save();
  }
}

module.exports = new SettingsRepository();
