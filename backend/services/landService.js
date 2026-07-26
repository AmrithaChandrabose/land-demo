const landRepository = require('../repositories/landRepository');
const { parseLeadingNumber, paginatedResponse } = require('../utils/helpers');

class LandService {
  async getLands(queryParams) {
    const {
      location,
      minPrice,
      maxPrice,
      minArea,
      maxArea,
      status,
      search,
      page = 1,
      limit = 20,
      sort = '-createdAt',
    } = queryParams;

    const filter = {};
    filter.status = status || 'available';

    if (location) filter.location = { $regex: location, $options: 'i' };

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
      ];
    }

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    if (minArea || maxArea) {
      filter.areaInAcres = {};
      if (minArea) filter.areaInAcres.$gte = Number(minArea);
      if (maxArea) filter.areaInAcres.$lte = Number(maxArea);
    }

    const pageNum = Number(page) || 1;
    const limitNum = Number(limit) || 20;
    const skip = (pageNum - 1) * limitNum;

    const [lands, total] = await Promise.all([
      landRepository.findPaginated(filter, sort, skip, limitNum),
      landRepository.count(filter),
    ]);

    return paginatedResponse(lands, total, pageNum, limitNum);
  }

  async getLandById(id) {
    const land = await landRepository.findById(id);
    if (!land) {
      const err = new Error('Land not found');
      err.statusCode = 404;
      throw err;
    }
    return land;
  }

  async createLand(ownerId, { title, description, location, area, minLeaseDuration, price, images, status }) {
    if (!title || !location || !area || !minLeaseDuration || price === undefined) {
      const err = new Error('title, location, area, minLeaseDuration and price are required');
      err.statusCode = 400;
      throw err;
    }

    return landRepository.create({
      ownerId,
      title,
      description,
      location,
      area,
      areaInAcres: parseLeadingNumber(area),
      minLeaseDuration,
      minLeaseDurationInMonths: parseLeadingNumber(minLeaseDuration),
      price: Number(price),
      images: Array.isArray(images) ? images : [],
      status: status || 'available',
    });
  }

  async updateLand(landId, userId, updateBody) {
    const land = await landRepository.findRawById(landId);
    if (!land) {
      const err = new Error('Land not found');
      err.statusCode = 404;
      throw err;
    }
    if (land.ownerId.toString() !== userId.toString()) {
      const err = new Error('Not authorized to edit this land');
      err.statusCode = 403;
      throw err;
    }

    const fields = ['title', 'description', 'location', 'price', 'images', 'status'];
    fields.forEach((f) => {
      if (updateBody[f] !== undefined) land[f] = updateBody[f];
    });

    if (updateBody.area !== undefined) {
      land.area = updateBody.area;
      land.areaInAcres = parseLeadingNumber(updateBody.area);
    }
    if (updateBody.minLeaseDuration !== undefined) {
      land.minLeaseDuration = updateBody.minLeaseDuration;
      land.minLeaseDurationInMonths = parseLeadingNumber(updateBody.minLeaseDuration);
    }

    return land.save();
  }

  async deleteLand(landId, userId) {
    const land = await landRepository.findRawById(landId);
    if (!land) {
      const err = new Error('Land not found');
      err.statusCode = 404;
      throw err;
    }
    if (land.ownerId.toString() !== userId.toString()) {
      const err = new Error('Not authorized to delete this land');
      err.statusCode = 403;
      throw err;
    }
    await land.deleteOne();
    return { message: 'Land removed' };
  }

  async getMyLands(ownerId) {
    return landRepository.findByOwnerId(ownerId, 0, 1000);
  }
}

module.exports = new LandService();
