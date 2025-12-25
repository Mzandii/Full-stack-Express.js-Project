import '@babel/polyfill';
import { login, logout } from './login';
import { update } from './updateSettings';
//import { update } from './updateSettings';
import { initMap } from './mapbox';
import { bookTour } from './stripe';

// Wait for DOM to be fully loaded before selecting elements
document.addEventListener('DOMContentLoaded', function () {
  const loginForm = document.querySelector('.form--login');
  const logOutBtn = document.querySelector('.nav__el--logout');
  const updateUserData = document.querySelector('.form-user-data');
  const userPasswordForm = document.querySelector('.form-user-password');
  const bookBtn = document.getElementById('book-tour');

  // .form-user-settings
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;

      login(email, password);
    });
  } else {
    console.log('No login form found on this page');
  }

  if (logOutBtn) {
    logOutBtn.addEventListener('click', logout);
  }

  if (updateUserData) {
    updateUserData.addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData();
      formData.append('name', document.getElementById('name').value);
      formData.append('email', document.getElementById('email').value);
      // Only append photo if a file is selected
      const photoFile = document.getElementById('photo').files[0];
      if (photoFile) {
        formData.append('photo', photoFile);
      }

      console.log('FormData entries:');
      for (let [key, value] of formData.entries()) {
        console.log(key, value);
      }
      // const name = document.getElementById('name').value;
      update(formData, 'data');
    });
  }

  if (userPasswordForm) {
    userPasswordForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      // Get the button element
      const saveButton = document.querySelector('.btn--save--password');

      // Change button text to "Updating..."
      saveButton.textContent = 'Updating...';

      // Optional: Disable the button to prevent multiple submissions
      saveButton.disabled = true;

      const currentPassword = document.getElementById('password-current').value;
      const password = document.getElementById('password-new').value;
      const passwordConfirm = document.getElementById('password-confirm').value;

      try {
        // Fix: Pass as an object and specify type
        await update({ currentPassword, password, passwordConfirm }, 'password');

        // Clear the form fields
        document.getElementById('password-current').value = '';
        document.getElementById('password-new').value = '';
        document.getElementById('password-confirm').value = '';
      } catch (error) {
        // If there's an error, reset the button
        saveButton.textContent = 'Save password';
        saveButton.disabled = false;
        return; // Exit early if there's an error
      }

      // Reset button text after successful update
      saveButton.textContent = 'Save password';
      saveButton.disabled = false;
    });
  }
  // Map initialization
  initMap();

  if (bookBtn) {
    bookBtn.addEventListener('click', (e) => {
      e.target.textContent = 'processing...';
      const { tourId } = e.target.dataset;
      bookTour(tourId);
    });
  }
});
