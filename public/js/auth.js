function switchTab(tab) {
  const loginTab = document.getElementById('loginTab');
  const registerTab = document.getElementById('registerTab');
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');

  if (tab === 'login') {
    loginTab.classList.add('active');
    registerTab.classList.remove('active');
    loginForm.classList.add('active');
    registerForm.classList.remove('active');
  } else {
    registerTab.classList.add('active');
    loginTab.classList.remove('active');
    registerForm.classList.add('active');
    loginForm.classList.remove('active');
  }
}

function showMsg(id, text, type = 'error') {
  const el = document.getElementById(id);
  el.textContent = text;
  el.className = `msg ${type}`;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function togglePassword(fieldId, button) {
  const field = document.getElementById(fieldId);
  if (!field) return;
  const hidden = field.type === 'password';
  field.type = hidden ? 'text' : 'password';
  button.textContent = hidden ? 'Hide' : 'Show';
}

function validateRegisterPasswords() {
  const password = document.getElementById('regPassword').value;
  const confirm = document.getElementById('regConfirm').value;
  const passwordHint = document.getElementById('regPasswordHint');
  const confirmHint = document.getElementById('regConfirmHint');

  if (!password.length) {
    passwordHint.textContent = 'Use at least 8 characters.';
    passwordHint.className = 'password-hint';
  } else if (password.length < 8) {
    passwordHint.textContent = 'Password must be at least 8 characters.';
    passwordHint.className = 'password-hint warning';
  } else {
    passwordHint.textContent = 'Good password length.';
    passwordHint.className = 'password-hint success';
  }

  if (!confirm.length) {
    confirmHint.textContent = 'Re-enter your password.';
    confirmHint.className = 'password-hint';
  } else if (password !== confirm) {
    confirmHint.textContent = 'Passwords do not match.';
    confirmHint.className = 'password-hint warning';
  } else {
    confirmHint.textContent = 'Passwords match.';
    confirmHint.className = 'password-hint success';
  }
}

async function generateRSAKeyPair() {
  return window.crypto.subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256'
    },
    true,
    ['encrypt', 'decrypt']
  );
}

async function exportKeyToBase64(key, format) {
  const exported = await window.crypto.subtle.exportKey(format, key);
  return btoa(String.fromCharCode(...new Uint8Array(exported)));
}

async function handleRegister() {
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  const confirm = document.getElementById('regConfirm').value;

  validateRegisterPasswords();

  if (!name) return showMsg('regMsg', 'Full name is required.');
  if (!isValidEmail(email)) return showMsg('regMsg', 'Enter a valid email address.');
  if (password.length < 8) return showMsg('regMsg', 'Password must be at least 8 characters.');
  if (password !== confirm) return showMsg('regMsg', 'Passwords do not match.');

  const btn = document.querySelector('#registerForm .btn-primary');
  btn.disabled = true;
  btn.querySelector('span').textContent = 'Creating account...';

  try {
    const cred = await auth.createUserWithEmailAndPassword(email, password);
    const uid = cred.user.uid;
    await cred.user.updateProfile({ displayName: name });

    showMsg('regMsg', 'Generating RSA-2048 keys...', 'success');
    const keyPair = await generateRSAKeyPair();
    const publicKeyB64 = await exportKeyToBase64(keyPair.publicKey, 'spki');
    const privateKeyB64 = await exportKeyToBase64(keyPair.privateKey, 'pkcs8');

    await db.collection('users').doc(uid).set({
      name,
      email,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      publicKey: publicKeyB64,
      privateKey: privateKeyB64
    });

    sessionStorage.setItem('rsaPublicKey', publicKeyB64);
    sessionStorage.setItem('rsaPrivateKey', privateKeyB64);
    sessionStorage.setItem('userId', uid);
    sessionStorage.setItem('userEmail', email);

    showMsg('regMsg', 'Account created. Redirecting...', 'success');
    setTimeout(() => { window.location.href = 'dashboard.html'; }, 900);
  } catch (err) {
    const messages = {
      'auth/email-already-in-use': 'An account with this email already exists.',
      'auth/weak-password': 'Password is too weak. Use 8+ characters.',
      'auth/invalid-email': 'Invalid email format.'
    };
    showMsg('regMsg', messages[err.code] || err.message);
  } finally {
    btn.disabled = false;
    btn.querySelector('span').textContent = 'Create Account';
  }
}

async function handleLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;

  if (!email || !password) return showMsg('loginMsg', 'Please fill in all fields.');

  const btn = document.querySelector('#loginForm .btn-primary');
  btn.disabled = true;
  btn.querySelector('span').textContent = 'Authenticating...';

  try {
    const cred = await auth.signInWithEmailAndPassword(email, password);
    const uid = cred.user.uid;

    const userDoc = await db.collection('users').doc(uid).get();
    if (!userDoc.exists) throw new Error('User profile not found.');

    const data = userDoc.data();
    sessionStorage.setItem('rsaPublicKey', data.publicKey);
    sessionStorage.setItem('rsaPrivateKey', data.privateKey);
    sessionStorage.setItem('userId', uid);
    sessionStorage.setItem('userEmail', email);

    showMsg('loginMsg', 'Authenticated. Loading vault...', 'success');
    setTimeout(() => { window.location.href = 'dashboard.html'; }, 700);
  } catch (err) {
    const messages = {
      'auth/user-not-found': 'No account found with this email.',
      'auth/wrong-password': 'Incorrect password.',
      'auth/invalid-credential': 'Invalid email or password.',
      'auth/too-many-requests': 'Too many failed attempts. Try again later.'
    };
    showMsg('loginMsg', messages[err.code] || err.message);
  } finally {
    btn.disabled = false;
    btn.querySelector('span').textContent = 'Authenticate';
  }
}

auth.onAuthStateChanged((user) => {
  if (user && window.location.pathname.includes('index')) {
    window.location.href = 'dashboard.html';
  }
});

document.addEventListener('keypress', (e) => {
  if (e.key !== 'Enter') return;
  const activePanel = document.querySelector('.form-panel.active');
  if (!activePanel) return;
  if (activePanel.id === 'loginForm') handleLogin();
  if (activePanel.id === 'registerForm') handleRegister();
});
