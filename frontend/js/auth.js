document.querySelectorAll('.password-toggle').forEach((button) => {
  button.addEventListener('click', () => {
    const input = button.parentElement.querySelector('input');
    input.type = input.type === 'password' ? 'text' : 'password';
    button.setAttribute('aria-label', input.type === 'password' ? 'Show password' : 'Hide password');
  });
});

function setError(id, message) {
  const error = document.getElementById(id);
  if (error) error.textContent = message;
  const input = error?.previousElementSibling?.querySelector?.('input') || document.querySelector(`#${id.replace('Error','')}`);
  if (input) input.classList.toggle('invalid', Boolean(message));
}

function showAlert(message) {
  const alert = document.getElementById('authAlert');
  alert.textContent = message;
  alert.classList.add('visible');
}

function setSubmitting(form, submitting, label) {
  const button = form.querySelector('button[type="submit"]');
  button.disabled = submitting;
  button.textContent = submitting ? label : button.dataset.label;
}

const loginForm = document.getElementById('loginForm');
if (loginForm) {
  const submitButton = loginForm.querySelector('button[type="submit"]');
  submitButton.dataset.label = submitButton.textContent;
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    setError('emailError',''); setError('passwordError','');
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    let valid = true;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError('emailError','Enter a valid email address.'); valid = false; }
    if (!password) { setError('passwordError','Password is required.'); valid = false; }
    if (!valid) return;
    setSubmitting(loginForm, true, 'Signing in…');
    try {
      const result = await AeroInspectApi.post('/auth/login', { email, password });
      AeroInspectApi.setToken(result.token, document.getElementById('remember').checked);
      window.location.href = 'dashboard.html';
    } catch (error) {
      showAlert(error.message);
      setSubmitting(loginForm, false);
    }
  });
}

const registerForm = document.getElementById('registerForm');
if (registerForm) {
  const submitButton = registerForm.querySelector('button[type="submit"]');
  submitButton.dataset.label = submitButton.textContent;
  const password = document.getElementById('password');
  password.addEventListener('input', () => {
    const value = password.value;
    let score = 0;
    if (value.length >= 8) score++;
    if (/[A-Z]/.test(value)) score++;
    if (/[a-z]/.test(value)) score++;
    if (/[0-9]/.test(value)) score++;
    document.querySelectorAll('#passwordStrength i').forEach((bar,index) => bar.classList.toggle('on', index < score));
  });
  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    ['name','email','phone','password','confirmPassword'].forEach((name) => setError(`${name}Error`, ''));
    const data = {
      name: document.getElementById('name').value.trim(),
      email: document.getElementById('email').value.trim(),
      phone: document.getElementById('phone').value.trim(),
      password: password.value,
      confirmPassword: document.getElementById('confirmPassword').value
    };
    let valid = true;
    if (data.name.length < 2) { setError('nameError','Enter your full name.'); valid=false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) { setError('emailError','Enter a valid email address.'); valid=false; }
    if (!data.phone) { setError('phoneError','Phone number is required.'); valid=false; }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(data.password)) { setError('passwordError','Password does not meet the requirements.'); valid=false; }
    if (data.password !== data.confirmPassword) { setError('confirmPasswordError','Passwords do not match.'); valid=false; }
    if (!valid) return;
    setSubmitting(registerForm, true, 'Creating account…');
    try {
      const result = await AeroInspectApi.post('/auth/register', {
        name: data.name,
        email: data.email,
        phone: data.phone,
        password: data.password
      });
      AeroInspectApi.setToken(result.token);
      const success = document.getElementById('authSuccess');
      success.textContent = 'Account created. Opening your workspace…';
      success.classList.add('visible');
      setTimeout(() => window.location.href = 'dashboard.html', 500);
    } catch (error) {
      showAlert(error.message);
      setSubmitting(registerForm, false);
    }
  });
}
