const requestRepository = require('../repositories/requestRepository');
const landRepository = require('../repositories/landRepository');
const leaseRepository = require('../repositories/leaseRepository');
const LeaseRequest = require('../models/LeaseRequest');
const { parseLeadingNumber } = require('../utils/helpers');
const { createNotification } = require('../utils/notify');

class RequestService {
  async createRequest(seeker, { landId, requestedDuration, message }) {
    if (!landId || !requestedDuration) {
      const err = new Error('landId and requestedDuration are required');
      err.statusCode = 400;
      throw err;
    }

    const land = await landRepository.findRawById(landId);
    if (!land) {
      const err = new Error('Land not found');
      err.statusCode = 404;
      throw err;
    }
    if (land.status !== 'available') {
      const err = new Error('This land is not available for lease');
      err.statusCode = 400;
      throw err;
    }
    if (land.ownerId.toString() === seeker._id.toString()) {
      const err = new Error('You cannot request your own land');
      err.statusCode = 400;
      throw err;
    }

    const existing = await LeaseRequest.findOne({
      landId,
      seekerId: seeker._id,
      status: 'pending',
    });
    if (existing) {
      const err = new Error('You already have a pending request for this land');
      err.statusCode = 400;
      throw err;
    }

    const request = await requestRepository.create({
      landId,
      seekerId: seeker._id,
      ownerId: land.ownerId,
      requestedDuration,
      requestedDurationInMonths: parseLeadingNumber(requestedDuration),
      message: message || '',
    });

    await createNotification({
      userId: land.ownerId,
      title: 'New Lease Request',
      message: `${seeker.fullName} requested to lease "${land.title}".`,
      type: 'lease_request',
    });

    return request;
  }

  async getSeekerRequests(seekerId) {
    return requestRepository.findBySeekerId(seekerId, 0, 1000);
  }

  async getOwnerRequests(ownerId) {
    return requestRepository.findByOwnerId(ownerId, 0, 1000);
  }

  async updateRequestStatus(ownerId, requestId, { status, startDate, endDate }) {
    if (!['approved', 'rejected'].includes(status)) {
      const err = new Error("status must be 'approved' or 'rejected'");
      err.statusCode = 400;
      throw err;
    }

    const request = await requestRepository.findById(requestId);
    if (!request) {
      const err = new Error('Request not found');
      err.statusCode = 404;
      throw err;
    }
    if (request.ownerId.toString() !== ownerId.toString()) {
      const err = new Error('Not authorized to update this request');
      err.statusCode = 403;
      throw err;
    }
    if (request.status !== 'pending') {
      const err = new Error(`Request already ${request.status}`);
      err.statusCode = 400;
      throw err;
    }

    request.status = status;
    await request.save();

    let activeLease = null;

    if (status === 'approved') {
      const land = await landRepository.findRawById(request.landId);

      const start = startDate ? new Date(startDate) : new Date();
      let end;
      if (endDate) {
        end = new Date(endDate);
      } else {
        const months = request.requestedDurationInMonths || 12;
        end = new Date(start);
        end.setMonth(end.getMonth() + months);
      }

      activeLease = await leaseRepository.create({
        requestId: request._id,
        landId: request.landId,
        seekerId: request.seekerId,
        ownerId: request.ownerId,
        startDate: start,
        endDate: end,
        rentAmount: land ? land.price : 0,
        nextPaymentDueDate: start,
        paidMonthsCount: 0,
      });

      if (land) {
        land.status = 'leased';
        await land.save();
      }

      await LeaseRequest.updateMany(
        {
          landId: request.landId,
          _id: { $ne: request._id },
          status: 'pending',
        },
        { $set: { status: 'rejected' } }
      );

      await createNotification({
        userId: request.seekerId,
        title: 'Lease Request Approved',
        message: 'Your lease request was approved. Proceed to payment to confirm.',
        type: 'lease_request',
      });
    } else {
      await createNotification({
        userId: request.seekerId,
        title: 'Lease Request Rejected',
        message: 'Your lease request was rejected by the owner.',
        type: 'lease_request',
      });
    }

    return { request, activeLease };
  }
}

module.exports = new RequestService();
