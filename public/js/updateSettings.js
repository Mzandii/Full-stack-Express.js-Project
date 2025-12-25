import axios from 'axios';
import { showAlert } from './alerts';

export const update = async (data, type) => {
  try {
    const url =
      type === 'password'
        ? 'http://localhost:3000/api/v1/users/updateMyPassword'
        : 'http://localhost:3000/api/v1/users/updateMe';

    // For FormData, let browser set Content-Type automatically
    const config = {
      method: 'PATCH',
      url,
      data,
      withCredentials: true,
    };

    // If it's FormData (for file upload), don't set Content-Type header
    if (data instanceof FormData) {
      // Let the browser set the Content-Type with boundary
      // No need to set headers manually
    } else {
      // For JSON data, set Content-Type
      config.headers = {
        'Content-Type': 'application/json',
      };
    }

    const res = await axios(config);

    if (res.data.status === 'success') {
      const message =
        type === 'password' ? 'Password updated successfully!' : 'Profile updated successfully!';
      showAlert('success', message);
      window.setTimeout(() => {
        location.reload();
      }, 1500);
    }
  } catch (err) {
    showAlert('error', err.response?.data?.message || err.message);
  }
};

export const updateSecondVersion = async (data) => {
  const { name, email, photo, currentPassword, newPassword, passwordConfirm } = data;

  try {
    let res;

    if (currentPassword && newPassword && passwordConfirm) {
      // Update password
      res = await axios.patch(
        'http://localhost:3000/api/v1/users/updateMyPassword',
        { currentPassword, newPassword, passwordConfirm },
        { withCredentials: true },
      );
    } else if (name || email || photo) {
      // Update profile (with FormData if photo is a file)
      const formData = new FormData();
      if (name) formData.append('name', name);
      if (email) formData.append('email', email);
      if (photo) formData.append('photo', photo);

      res = await axios.patch('http://localhost:3000/api/v1/users/updateMe', formData, {
        withCredentials: true,
      });
    } else {
      throw new Error('Invalid update parameters');
    }

    if (res.data.status === 'success') {
      const message = currentPassword
        ? 'Password updated successfully!'
        : 'Profile updated successfully!';
      showAlert('success', message);
      window.setTimeout(() => location.reload(), 1500);
    }
  } catch (err) {
    showAlert('error', err.response?.data?.message || err.message);
  }
};

// type is either data or password
export const updateThirdVersion = async (data, type) => {
  try {
    const url =
      type === 'password'
        ? 'http://localhost:3000/api/v1/users/updateMyPassword'
        : 'http://localhost:3000/api/v1/users/updateMe';

    const res = await axios({
      method: 'PATCH',
      url,
      data,
      withCredentials: true,
    });

    if (res.data.status === 'success') {
      const message =
        type === 'password' ? 'Password updated successfully!' : 'Profile updated successfully!';
      showAlert('success', message);
      window.setTimeout(() => {
        location.reload();
      }, 1500);
    }
  } catch (err) {
    showAlert('error', err.response?.data?.message || err.message);
  }
};
