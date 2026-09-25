import api from './api';

export const paymentService = {
  async createBakongPayment(orderId) {
    const { data } = await api.post('/v1/payment/bakong/create', {
      order_id: orderId,
    });
    return data;
  },

  async checkBakongPayment(paymentId) {
    const { data } = await api.post('/v1/payment/bakong/check', {
      payment_id: paymentId,
    });
    return data;
  },
};

export default paymentService;
