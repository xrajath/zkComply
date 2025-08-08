// ZK-OFAC Compliance Portal JavaScript

// Application data from provided JSON
const appData = {
  sampleUsers: [
    {
      id: "user_001",
      name: "John Smith",
      address: "123 Main St, New York, NY",
      bankAccount: "****1234",
      walletAddress: "0x1234...5678",
      identityCommitment: "a1b2c3d4e5f6789...",
      complianceStatus: "verified",
      certificateId: "CERT-2025-001234",
      dateCommitted: "2025-01-15T10:30:00Z",
      lastVerified: "2025-01-15T10:35:00Z"
    }
  ],
  ofacDatabases: [
    {
      name: "OFAC SDN List",
      lastUpdated: "2025-01-15T08:00:00Z",
      totalEntries: 8456
    },
    {
      name: "EU Sanctions List", 
      lastUpdated: "2025-01-15T06:30:00Z",
      totalEntries: 3921
    },
    {
      name: "UN Security Council",
      lastUpdated: "2025-01-14T22:15:00Z", 
      totalEntries: 1284
    }
  ],
  systemMetrics: {
    totalUsers: 2847,
    certificatesIssued: 2456,
    successfulTransactions: 15420,
    fraudPrevented: "99.7%",
    averageVerificationTime: "3.2 seconds"
  },
  fraudPrevention: {
    totalAttempts: 47,
    blockedTransactions: 12,
    detectionRate: "98.3%",
    commonFraudTypes: [
      "Identity detail modification",
      "Certificate forgery attempts", 
      "Wallet address spoofing",
      "Bank account substitution"
    ]
  }
};

// Application state
let currentUser = {
  personalInfo: {},
  identityCommitment: null,
  complianceStatus: 'not_started',
  certificateId: null,
  transactions: [],
  isCommitted: false
};

let currentStep = 'home';
let transactionCounter = 0;

// Utility Functions
function hideAllSections() {
  const sections = document.querySelectorAll('.section');
  sections.forEach(section => section.classList.add('hidden'));
}

function showSection(sectionId) {
  console.log('Showing section:', sectionId);
  hideAllSections();
  const section = document.getElementById(sectionId);
  if (section) {
    section.classList.remove('hidden');
    updateProgressSteps();
    
    // Show progress tracker for process sections
    if (['registrationSection', 'commitmentSection', 'verificationSection', 'zkProofSection', 'certificateSection'].includes(sectionId)) {
      const progressTracker = document.getElementById('progressTracker');
      if (progressTracker) {
        progressTracker.classList.remove('hidden');
      }
    }
  } else {
    console.error('Section not found:', sectionId);
  }
}

function updateUserStatus(status) {
  const statusElement = document.getElementById('userStatus');
  if (!statusElement) return;
  
  const statusMap = {
    'not_started': { class: 'info', text: 'Not Started' },
    'registration': { class: 'warning', text: 'Registration' },
    'commitment': { class: 'warning', text: 'Committing' },
    'verification': { class: 'warning', text: 'Verifying' },
    'zk_proof': { class: 'warning', text: 'Generating Proof' },
    'verified': { class: 'success', text: 'Verified' },
    'active': { class: 'success', text: 'Active' }
  };
  
  const statusInfo = statusMap[status] || statusMap['not_started'];
  statusElement.innerHTML = `<span class="status status--${statusInfo.class}">${statusInfo.text}</span>`;
}

function updateProgressSteps() {
  const steps = document.querySelectorAll('.step');
  const stepMap = {
    'homeSection': 0,
    'registrationSection': 1,
    'commitmentSection': 2,
    'verificationSection': 3,
    'zkProofSection': 4,
    'certificateSection': 5,
    'p2pSection': 5,
    'historySection': 5
  };
  
  const currentSectionId = getCurrentSectionId();
  const currentStepIndex = stepMap[currentSectionId] || 0;
  
  steps.forEach((step, index) => {
    const stepNumber = parseInt(step.dataset.step);
    step.classList.remove('active', 'completed');
    
    if (stepNumber - 1 < currentStepIndex) {
      step.classList.add('completed');
    } else if (stepNumber - 1 === currentStepIndex) {
      step.classList.add('active');
    }
  });
}

function getCurrentSectionId() {
  const visibleSection = document.querySelector('.section:not(.hidden)');
  return visibleSection ? visibleSection.id : 'homeSection';
}

// Cryptographic Functions (Simulated)
async function generateSHA256Hash(data) {
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

function generateCertificateId() {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substr(2, 5);
  return `CERT-2025-${timestamp.toUpperCase()}${random.toUpperCase()}`;
}

function generateTransactionId() {
  const random = Math.random().toString(36).substr(2, 9);
  return `tx_${random}`;
}

// Step 1: Start Process
function initializeStartProcess() {
  const startButton = document.getElementById('startProcess');
  if (startButton) {
    console.log('Initializing start process button');
    startButton.addEventListener('click', (e) => {
      e.preventDefault();
      console.log('Start process button clicked');
      
      // Show loading state
      startButton.textContent = 'Starting...';
      startButton.disabled = true;
      
      setTimeout(() => {
        console.log('Navigating to registration');
        showSection('registrationSection');
        currentStep = 'registration';
        updateUserStatus('registration');
        
        // Reset button
        startButton.textContent = 'Start Compliance Process';
        startButton.disabled = false;
      }, 500);
    });
  } else {
    console.error('Start process button not found');
  }
}

// Step 2: Registration Form
function initializeRegistrationForm() {
  const form = document.getElementById('registrationForm');
  if (!form) {
    console.error('Registration form not found');
    return;
  }
  
  console.log('Initializing registration form');
  
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    console.log('Registration form submitted');
    
    // Collect form data
    const personalInfo = {
      fullName: document.getElementById('fullName').value,
      dateOfBirth: document.getElementById('dateOfBirth').value,
      nationality: document.getElementById('nationality').value,
      address: document.getElementById('address').value,
      bankAccount: document.getElementById('bankAccount').value,
      bankName: document.getElementById('bankName').value,
      routingNumber: document.getElementById('routingNumber').value,
      walletAddress: document.getElementById('walletAddress').value
    };
    
    // Validate form
    if (!validatePersonalInfo(personalInfo)) {
      alert('Please fill in all required fields');
      return;
    }
    
    // Store personal information
    currentUser.personalInfo = personalInfo;
    
    // Show loading state
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Processing...';
    submitBtn.disabled = true;
    
    // Simulate processing delay
    setTimeout(() => {
      console.log('Proceeding to commitment section');
      showSection('commitmentSection');
      currentStep = 'commitment';
      updateUserStatus('commitment');
      populateDetailsReview();
      
      // Reset button
      submitBtn.textContent = originalText;
      submitBtn.disabled = false;
    }, 1500);
  });
}

function validatePersonalInfo(info) {
  const requiredFields = ['fullName', 'dateOfBirth', 'nationality', 'address', 'bankAccount', 'bankName', 'routingNumber', 'walletAddress'];
  return requiredFields.every(field => info[field] && info[field].trim() !== '');
}

function populateDetailsReview() {
  const reviewContainer = document.getElementById('detailsReview');
  if (!reviewContainer) return;
  
  const info = currentUser.personalInfo;
  const detailsHtml = `
    <div class="detail-item">
      <span class="detail-label">Full Name:</span>
      <span class="detail-value">${info.fullName}</span>
    </div>
    <div class="detail-item">
      <span class="detail-label">Date of Birth:</span>
      <span class="detail-value">${info.dateOfBirth}</span>
    </div>
    <div class="detail-item">
      <span class="detail-label">Nationality:</span>
      <span class="detail-value">${info.nationality}</span>
    </div>
    <div class="detail-item">
      <span class="detail-label">Address:</span>
      <span class="detail-value">${info.address}</span>
    </div>
    <div class="detail-item">
      <span class="detail-label">Bank Account:</span>
      <span class="detail-value">****${info.bankAccount.slice(-4)}</span>
    </div>
    <div class="detail-item">
      <span class="detail-label">Bank Name:</span>
      <span class="detail-value">${info.bankName}</span>
    </div>
    <div class="detail-item">
      <span class="detail-label">Routing Number:</span>
      <span class="detail-value">****${info.routingNumber.slice(-4)}</span>
    </div>
    <div class="detail-item">
      <span class="detail-label">Wallet Address:</span>
      <span class="detail-value">${info.walletAddress}</span>
    </div>
  `;
  
  reviewContainer.innerHTML = detailsHtml;
}

// Step 3: Identity Commitment
function initializeIdentityCommitment() {
  const backBtn = document.getElementById('backToForm');
  const confirmBtn = document.getElementById('confirmCommitment');
  
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      showSection('registrationSection');
      currentStep = 'registration';
      updateUserStatus('registration');
    });
  }
  
  if (confirmBtn) {
    confirmBtn.addEventListener('click', async () => {
      await createIdentityCommitment();
    });
  }
}

async function createIdentityCommitment() {
  const confirmBtn = document.getElementById('confirmCommitment');
  const statusElement = document.getElementById('commitmentStatus');
  
  // Show loading state
  confirmBtn.textContent = 'Creating Commitment...';
  confirmBtn.disabled = true;
  
  if (statusElement) {
    statusElement.innerHTML = `
      <div class="status status--warning">Creating Commitment</div>
      <p>Generating cryptographic hash of your details...</p>
    `;
  }
  
  try {
    // Create commitment hash from all personal info
    const dataString = JSON.stringify(currentUser.personalInfo, Object.keys(currentUser.personalInfo).sort());
    const commitmentHash = await generateSHA256Hash(dataString);
    const timestamp = new Date().toISOString();
    
    // Store commitment
    currentUser.identityCommitment = commitmentHash;
    currentUser.commitmentTimestamp = timestamp;
    currentUser.isCommitted = true;
    
    // Show result
    setTimeout(() => {
      showCommitmentResult(commitmentHash, timestamp);
    }, 2500);
    
  } catch (error) {
    console.error('Error creating commitment:', error);
    
    if (statusElement) {
      statusElement.innerHTML = `
        <div class="status status--error">Error</div>
        <p>Failed to create commitment. Please try again.</p>
      `;
    }
    
    confirmBtn.textContent = 'Confirm & Create Commitment';
    confirmBtn.disabled = false;
  }
}

function showCommitmentResult(hash, timestamp) {
  const resultElement = document.getElementById('commitmentResult');
  const hashElement = document.getElementById('commitmentHash');
  const timestampElement = document.getElementById('commitmentTimestamp');
  
  if (hashElement) hashElement.textContent = hash;
  if (timestampElement) timestampElement.textContent = new Date(timestamp).toLocaleString();
  
  if (resultElement) {
    resultElement.classList.remove('hidden');
  }
  
  // Initialize proceed button
  const proceedBtn = document.getElementById('proceedToVerification');
  if (proceedBtn) {
    proceedBtn.addEventListener('click', () => {
      showSection('verificationSection');
      currentStep = 'verification';
      updateUserStatus('verification');
      startOFACVerification();
    });
  }
}

// Step 4: OFAC Verification
function startOFACVerification() {
  const databases = ['ofac', 'eu', 'un'];
  let completedChecks = 0;
  
  databases.forEach((db, index) => {
    setTimeout(() => {
      animateDBCheck(db, () => {
        completedChecks++;
        if (completedChecks === databases.length) {
          setTimeout(() => {
            showVerificationResult();
          }, 1000);
        }
      });
    }, index * 1500);
  });
}

function animateDBCheck(dbType, callback) {
  const checkElement = document.querySelector(`.database-check[data-db="${dbType}"]`);
  if (!checkElement) return;
  
  const iconElement = checkElement.querySelector('.check-icon');
  const progressBar = checkElement.querySelector('.progress-bar__fill');
  
  // Start animation
  iconElement.textContent = '🔄';
  iconElement.classList.add('spinning');
  
  // Animate progress bar
  let progress = 0;
  const interval = setInterval(() => {
    progress += Math.random() * 15 + 5;
    if (progress >= 100) {
      progress = 100;
      clearInterval(interval);
      
      // Complete check
      iconElement.textContent = '✅';
      iconElement.classList.remove('spinning');
      callback();
    }
    
    if (progressBar) {
      progressBar.style.width = `${progress}%`;
    }
  }, 100);
}

function showVerificationResult() {
  const resultElement = document.getElementById('verificationResult');
  if (!resultElement) return;
  
  // Simulate verification result (95% success rate)
  const isClean = Math.random() < 0.95;
  
  if (isClean) {
    currentUser.complianceStatus = 'verified';
    resultElement.innerHTML = `
      <div class="status status--success">✅ Verification Complete</div>
      <h3>No Sanctions Matches Found</h3>
      <p>Your details have been successfully verified against all international sanctions databases. No matches were found.</p>
      <div class="verification-summary">
        <p><strong>Databases Checked:</strong></p>
        <ul>
          <li>OFAC SDN List - ${appData.ofacDatabases[0].totalEntries} entries</li>
          <li>EU Sanctions List - ${appData.ofacDatabases[1].totalEntries} entries</li>
          <li>UN Security Council - ${appData.ofacDatabases[2].totalEntries} entries</li>
        </ul>
      </div>
      <button id="proceedToZKProof" class="btn btn--primary">Generate Zero-Knowledge Proof</button>
    `;
    resultElement.classList.remove('failed');
    
    // Initialize next step button
    const proceedBtn = document.getElementById('proceedToZKProof');
    if (proceedBtn) {
      proceedBtn.addEventListener('click', () => {
        showSection('zkProofSection');
        currentStep = 'zk_proof';
        updateUserStatus('zk_proof');
        startZKProofGeneration();
      });
    }
  } else {
    currentUser.complianceStatus = 'rejected';
    resultElement.innerHTML = `
      <div class="status status--error">❌ Verification Failed</div>
      <h3>Sanctions List Match Found</h3>
      <p>Your details matched one or more entries in the sanctions databases. You cannot proceed with the verification process.</p>
      <div class="verification-summary">
        <p><strong>Match Details:</strong></p>
        <p>Potential match found in OFAC SDN List. Please contact compliance support for manual review.</p>
      </div>
      <button id="contactSupport" class="btn btn--outline">Contact Support</button>
    `;
    resultElement.classList.add('failed');
  }
  
  resultElement.classList.remove('hidden');
}

// Step 5: ZK Proof Generation
function startZKProofGeneration() {
  const stages = ['circuit', 'witness', 'proof'];
  let completedStages = 0;
  
  stages.forEach((stage, index) => {
    setTimeout(() => {
      animateProofStage(stage, () => {
        completedStages++;
        if (completedStages === stages.length) {
          setTimeout(() => {
            showZKProofResult();
          }, 1000);
        }
      });
    }, index * 2000);
  });
}

function animateProofStage(stageType, callback) {
  const stageElement = document.querySelector(`.proof-stage[data-stage="${stageType}"]`);
  if (!stageElement) return;
  
  const iconElement = stageElement.querySelector('.stage-icon');
  const progressBar = stageElement.querySelector('.progress-bar__fill');
  
  // Start animation
  iconElement.classList.add('pulsing');
  
  // Animate progress bar
  let progress = 0;
  const interval = setInterval(() => {
    progress += Math.random() * 10 + 5;
    if (progress >= 100) {
      progress = 100;
      clearInterval(interval);
      
      // Complete stage
      iconElement.classList.remove('pulsing');
      callback();
    }
    
    if (progressBar) {
      progressBar.style.width = `${progress}%`;
    }
  }, 150);
}

function showZKProofResult() {
  const resultElement = document.getElementById('zkProofResult');
  if (!resultElement) return;
  
  const proofId = 'zkp_' + Math.random().toString(36).substr(2, 9);
  
  resultElement.innerHTML = `
    <div class="status status--success">✅ Zero-Knowledge Proof Generated</div>
    <h3>Compliance Proof Created Successfully</h3>
    <p>A cryptographic proof of your compliance status has been generated without revealing any personal information.</p>
    <div class="proof-details">
      <div class="detail-item">
        <span class="detail-label">Proof ID:</span>
        <span class="detail-value">${proofId}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Verification Method:</span>
        <span class="detail-value">zk-SNARKs</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Proof Size:</span>
        <span class="detail-value">192 bytes</span>
      </div>
    </div>
    <button id="issueCertificate" class="btn btn--primary">Issue Compliance Certificate</button>
  `;
  
  resultElement.classList.remove('hidden');
  
  // Store proof info
  currentUser.zkProofId = proofId;
  
  // Initialize certificate button
  const certificateBtn = document.getElementById('issueCertificate');
  if (certificateBtn) {
    certificateBtn.addEventListener('click', () => {
      issueCertificate();
    });
  }
}

// Step 6: Certificate Issuance
function issueCertificate() {
  const certificateId = generateCertificateId();
  const issueDate = new Date();
  const expiryDate = new Date();
  expiryDate.setFullYear(expiryDate.getFullYear() + 1);
  
  currentUser.certificateId = certificateId;
  currentUser.issueDate = issueDate.toISOString();
  currentUser.expiryDate = expiryDate.toISOString();
  currentUser.complianceStatus = 'active';
  
  // Update certificate display
  document.getElementById('certificateId').textContent = certificateId;
  document.getElementById('certCommitmentHash').textContent = currentUser.identityCommitment;
  document.getElementById('issueDate').textContent = issueDate.toLocaleDateString();
  document.getElementById('expiryDate').textContent = expiryDate.toLocaleDateString();
  
  showSection('certificateSection');
  currentStep = 'certificate';
  updateUserStatus('active');
}

// Step 7: P2P Transactions
function initializeP2PTransactions() {
  const accessBtn = document.getElementById('accessP2P');
  if (accessBtn) {
    accessBtn.addEventListener('click', () => {
      showSection('p2pSection');
      currentStep = 'p2p';
    });
  }
  
  const p2pForm = document.getElementById('p2pForm');
  if (p2pForm) {
    p2pForm.addEventListener('submit', handleP2PTransaction);
  }
}

async function handleP2PTransaction(e) {
  e.preventDefault();
  
  const form = e.target;
  const formData = {
    recipientWallet: document.getElementById('recipientWallet').value,
    recipientName: document.getElementById('recipientName').value,
    amount: document.getElementById('amount').value,
    currency: document.getElementById('currency').value,
    memo: document.getElementById('memo').value
  };
  
  // Show loading state
  const submitBtn = form.querySelector('button[type="submit"]');
  submitBtn.textContent = 'Processing Transaction...';
  submitBtn.disabled = true;
  
  // Verify sender identity against committed details
  const verificationPassed = await verifySenderIdentity();
  
  setTimeout(() => {
    if (verificationPassed) {
      processSuccessfulTransaction(formData);
    } else {
      processFailedTransaction(formData, 'Identity verification failed - details do not match committed identity');
    }
    
    submitBtn.textContent = 'Send Payment';
    submitBtn.disabled = false;
  }, 3000);
}

async function verifySenderIdentity() {
  // Simulate identity verification against committed hash
  // In a real system, this would verify current form inputs against the committed hash
  const currentWallet = document.getElementById('recipientWallet').value;
  
  // For demo purposes, simulate 90% success rate for identity verification
  // In production, this would verify that sender details haven't changed from committed values
  return Math.random() < 0.9;
}

function processSuccessfulTransaction(formData) {
  const transactionId = generateTransactionId();
  const timestamp = new Date().toISOString();
  
  const transaction = {
    id: transactionId,
    from: currentUser.personalInfo.walletAddress,
    to: formData.recipientWallet,
    recipientName: formData.recipientName || 'Unknown',
    amount: formData.amount,
    currency: formData.currency,
    memo: formData.memo,
    status: 'completed',
    timestamp: timestamp,
    complianceVerified: true
  };
  
  currentUser.transactions.push(transaction);
  transactionCounter++;
  
  const resultElement = document.getElementById('transactionResult');
  resultElement.className = 'transaction-result success';
  resultElement.innerHTML = `
    <div class="status status--success">✅ Transaction Successful</div>
    <h3>Payment Sent Successfully</h3>
    <p>Your payment has been processed and sent to the recipient.</p>
    <div class="transaction-details">
      <div class="transaction-field">
        <label>Transaction ID:</label>
        <span>${transactionId}</span>
      </div>
      <div class="transaction-field">
        <label>Amount:</label>
        <span>${formData.amount} ${formData.currency}</span>
      </div>
      <div class="transaction-field">
        <label>Recipient:</label>
        <span>${formData.recipientWallet}</span>
      </div>
      <div class="transaction-field">
        <label>Compliance Check:</label>
        <span>✅ Passed</span>
      </div>
      <div class="transaction-field">
        <label>Timestamp:</label>
        <span>${new Date(timestamp).toLocaleString()}</span>
      </div>
    </div>
  `;
  resultElement.classList.remove('hidden');
}

function processFailedTransaction(formData, reason) {
  const transactionId = generateTransactionId();
  const timestamp = new Date().toISOString();
  
  const transaction = {
    id: transactionId,
    from: currentUser.personalInfo.walletAddress,
    to: formData.recipientWallet,
    amount: formData.amount,
    currency: formData.currency,
    status: 'blocked',
    timestamp: timestamp,
    complianceVerified: false,
    blockReason: reason
  };
  
  currentUser.transactions.push(transaction);
  
  const resultElement = document.getElementById('transactionResult');
  resultElement.className = 'transaction-result failed';
  resultElement.innerHTML = `
    <div class="status status--error">❌ Transaction Blocked</div>
    <h3>Payment Blocked for Compliance</h3>
    <p>This transaction has been blocked due to a compliance issue.</p>
    <div class="transaction-details">
      <div class="transaction-field">
        <label>Transaction ID:</label>
        <span>${transactionId}</span>
      </div>
      <div class="transaction-field">
        <label>Block Reason:</label>
        <span>${reason}</span>
      </div>
      <div class="transaction-field">
        <label>Compliance Check:</label>
        <span>❌ Failed</span>
      </div>
      <div class="transaction-field">
        <label>Timestamp:</label>
        <span>${new Date(timestamp).toLocaleString()}</span>
      </div>
    </div>
    <p><strong>Fraud Prevention:</strong> This system prevents identity tampering by verifying all transactions against your original committed details.</p>
  `;
  resultElement.classList.remove('hidden');
}

// Step 8: Transaction History
function initializeTransactionHistory() {
  const historyBtn = document.getElementById('viewHistory');
  if (historyBtn) {
    historyBtn.addEventListener('click', () => {
      showSection('historySection');
      currentStep = 'history';
      updateTransactionHistory();
    });
  }
  
  const backToP2PBtn = document.getElementById('backToP2P');
  const backToCertBtn = document.getElementById('backToCertificate');
  
  if (backToP2PBtn) {
    backToP2PBtn.addEventListener('click', () => {
      showSection('p2pSection');
      currentStep = 'p2p';
    });
  }
  
  if (backToCertBtn) {
    backToCertBtn.addEventListener('click', () => {
      showSection('certificateSection');
      currentStep = 'certificate';
    });
  }
}

function updateTransactionHistory() {
  const totalTransactionsElement = document.getElementById('totalTransactions');
  const transactionListElement = document.getElementById('transactionList');
  
  if (totalTransactionsElement) {
    totalTransactionsElement.textContent = currentUser.transactions.length;
  }
  
  if (transactionListElement) {
    if (currentUser.transactions.length === 0) {
      transactionListElement.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📄</div>
          <h4>No Transactions Yet</h4>
          <p>Your transaction history will appear here</p>
        </div>
      `;
    } else {
      const transactionsHtml = currentUser.transactions.map(tx => `
        <div class="transaction-item">
          <div class="transaction-info">
            <h4>${tx.status === 'completed' ? 'Payment Sent' : 'Payment Blocked'}</h4>
            <p>To: ${tx.recipientName} (${tx.to})</p>
            <p>${new Date(tx.timestamp).toLocaleDateString()} • ${tx.complianceVerified ? '✅ Verified' : '❌ Blocked'}</p>
          </div>
          <div class="transaction-amount">
            <div class="amount">${tx.amount} ${tx.currency}</div>
            <div class="timestamp">${new Date(tx.timestamp).toLocaleTimeString()}</div>
          </div>
        </div>
      `).join('');
      
      transactionListElement.innerHTML = transactionsHtml;
    }
  }
}

// Initialize all functionality
function initializeApp() {
  console.log('Initializing ZK-OFAC Compliance Portal...');
  
  // Wait for DOM to be fully loaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setupApp();
    });
  } else {
    setupApp();
  }
}

function setupApp() {
  console.log('Setting up ZK-OFAC Portal...');
  
  // Initialize all components
  initializeStartProcess();
  initializeRegistrationForm();
  initializeIdentityCommitment();
  initializeP2PTransactions();
  initializeTransactionHistory();
  
  // Set initial state
  updateUserStatus('not_started');
  showSection('homeSection');
  
  console.log('ZK-OFAC Compliance Portal initialized successfully');
}

// Auto-initialize when script loads
initializeApp();

// Keyboard shortcuts and additional UX improvements
document.addEventListener('keydown', function(event) {
  // ESC key to go back
  if (event.key === 'Escape') {
    const currentSectionId = getCurrentSectionId();
    
    switch (currentSectionId) {
      case 'registrationSection':
        showSection('homeSection');
        currentStep = 'home';
        updateUserStatus('not_started');
        break;
      case 'commitmentSection':
        if (!currentUser.isCommitted) {
          showSection('registrationSection');
          currentStep = 'registration';
          updateUserStatus('registration');
        }
        break;
      case 'p2pSection':
      case 'historySection':
        showSection('certificateSection');
        currentStep = 'certificate';
        break;
    }
  }
});

// Utility functions for demo data
function populateDemoData() {
  // Fill form with sample data for testing
  const fields = {
    fullName: 'John Doe',
    dateOfBirth: '1990-05-15',
    nationality: 'US',
    address: '123 Main Street, Anytown, NY 12345',
    bankAccount: '1234567890',
    bankName: 'Demo Bank',
    routingNumber: '021000021',
    walletAddress: '0x742d35Cc7fF2b9D7a4e4d78f3c3BEaA9e7E2F8D3'
  };
  
  Object.entries(fields).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) {
      element.value = value;
    }
  });
}

// Export functions for debugging
window.zkofac = {
  currentUser,
  populateDemoData,
  showSection,
  updateUserStatus,
  appData
};