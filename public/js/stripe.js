import axios from 'axios';
import { showAlert } from './alerts';
const stripe = Stripe(
  'pk_test_51SVm3wQjAiUiTZ5n1Z2dgvWO3oGr56sRoEJBk5kfjJjvRDY7faLsEqEMxaUQ3Vhva5MxZyzFR8nFkNKg3dXevMuX00WbKPqbNX',
);

export const bookTour = async (tourID) => {
  //1. Get checkout session from API/endpoint
  try {
    // 1. Get checkout session from API
    const { data } = await axios.get(
      `http://127.0.0.1:3000/api/v1/bookings/checkout-session/${tourID}`,
      { withCredentials: true }, // Important for sending cookies
    );
    await stripe.redirectToCheckout({
      session: session.data.session.id,
    });

    console.log('Session data:', data);
  } catch (error) {
    console.error('Error fetching session:', error);
    showAlert('error', error);
  }
  //2. create a checkout form and charge the credit card
};
