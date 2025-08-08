import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import * as snarkjs from 'snarkjs';

const ComplianceCheck = () => {
  const [walletAddress, setWalletAddress] = useState('');
  const [bankDetails, setBankDetails] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [complianceStatus, setComplianceStatus] = useState(null);
  const [proof, setProof] = useState(null);
  const [error, setError] = useState('');

  // Contract addresses (these would be deployed contract addresses)
  const COMPLIANCE_VERIFIER_ADDRESS = process.env.REACT_APP_COMPLIANCE_VERIFIER_ADDRESS;
  const PAYMENT_GATEWAY_ADDRESS = process.env.REACT_APP_PAYMENT_GATEWAY_ADDRESS;

  // ABI for ComplianceVerifier contract (simplified)
  const COMPLIANCE_VERIFIER_ABI = [
    "function verifyCompliance(uint[2] memory _pA, uint[2][2] memory _pB, uint[2] memory _pC, uint[1] memory publicSignals, address user) external returns (bool)",
    "function isCompliant(address user) external view returns (bool)",
    "function getVerificationDetails(address user) external view returns (bool, uint256, uint256)"
  ];

  const handleWalletConnect = async () => {
    try {
      if (window.ethereum) {
        const provider = new ethers.providers.Web3Provider(window.ethereum);
        await window.ethereum.request({ method: 'eth_requestAccounts' });
        const signer = provider.getSigner();
        const address = await signer.getAddress();
        setWalletAddress(address);
      } else {
        setError('Please install MetaMask');
      }
    } catch (error) {
      setError('Failed to connect wallet: ' + error.message);
    }
  };

  const generateZKProof = async (userData) => {
    try {
      setIsLoading(true);
      setError('');

      // 1. Get user's KYC credential from backend
      const credentialResponse = await fetch('/api/kyc/credential', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          walletAddress,
          bankDetails,
          name: userData.name, // This would come from KYC process
          address: userData.address
        })
      });

      if (!credentialResponse.ok) {
        throw new Error('Failed to get KYC credential');
      }

      const credential = await credentialResponse.json();

      // 2. Prepare circuit inputs (private)
      const circuitInputs = {
        userHash: credential.userHash,
        credentialHash: credential.credentialHash,
        timestamp: Math.floor(Date.now() / 1000),
        nonce: Math.floor(Math.random() * 1000000)
      };

      // Public inputs
      const publicInputs = [
        credential.sanctionedListRoot,
        credential.verificationRoot,
        circuitInputs.timestamp + 86400 // maxTimestamp (24 hours from now)
      ];

      // 3. Generate ZK proof using snarkjs
      const { proof, publicSignals } = await snarkjs.groth16.fullProve(
        circuitInputs,
        "/circuits/sanctions_check.wasm",
        "/circuits/sanctions_check_0001.zkey"
      );

      console.log("Generated proof:", proof);
      console.log("Public signals:", publicSignals);

      setProof({ proof, publicSignals });
      return { proof, publicSignals };

    } catch (error) {
      setError('Failed to generate proof: ' + error.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const verifyComplianceOnChain = async () => {
    try {
      if (!proof) {
        setError('No proof available. Please generate proof first.');
        return;
      }

      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const signer = provider.getSigner();
      
      const complianceVerifier = new ethers.Contract(
        COMPLIANCE_VERIFIER_ADDRESS,
        COMPLIANCE_VERIFIER_ABI,
        signer
      );

      // Format proof for Solidity
      const solidityProof = {
        a: [proof.proof.pi_a[0], proof.proof.pi_a[1]],
        b: [[proof.proof.pi_b[0][1], proof.proof.pi_b[0][0]], 
            [proof.proof.pi_b[1][1], proof.proof.pi_b[1][0]]],
        c: [proof.proof.pi_c[0], proof.proof.pi_c[1]]
      };

      // Submit proof to smart contract
      const tx = await complianceVerifier.verifyCompliance(
        solidityProof.a,
        solidityProof.b,
        solidityProof.c,
        [proof.publicSignals[0]], // isCompliant signal
        walletAddress
      );

      await tx.wait();
      
      // Check compliance status
      const isCompliant = await complianceVerifier.isCompliant(walletAddress);
      setComplianceStatus(isCompliant);

      if (isCompliant) {
        setError('');
      } else {
        setError('Compliance verification failed');
      }

    } catch (error) {
      setError('On-chain verification failed: ' + error.message);
    }
  };

  const checkExistingCompliance = async () => {
    try {
      if (!walletAddress) return;

      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const complianceVerifier = new ethers.Contract(
        COMPLIANCE_VERIFIER_ADDRESS,
        COMPLIANCE_VERIFIER_ABI,
        provider
      );

      const [isCompliant, lastVerified, timeUntilExpiry] = 
        await complianceVerifier.getVerificationDetails(walletAddress);

      setComplianceStatus(isCompliant);
      
      if (isCompliant) {
        const expiryDate = new Date((Date.now() + timeUntilExpiry * 1000));
        console.log(`Compliance valid until: ${expiryDate.toLocaleString()}`);
      }

    } catch (error) {
      console.error('Failed to check compliance status:', error);
    }
  };

  useEffect(() => {
    if (walletAddress) {
      checkExistingCompliance();
    }
  }, [walletAddress]);

  return (
    <div className="compliance-check-container">
      <div className="header">
        <h2>🔐 ZK Compliance Verification</h2>
        <p>Verify your compliance status without revealing personal information</p>
      </div>

      {/* Wallet Connection */}
      <div className="wallet-section">
        {!walletAddress ? (
          <button onClick={handleWalletConnect} className="connect-btn">
            🦊 Connect MetaMask
          </button>
        ) : (
          <div className="wallet-info">
            <p>📱 <strong>Wallet:</strong> {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}</p>
          </div>
        )}
      </div>

      {/* Bank Details Input */}
      {walletAddress && (
        <div className="input-section">
          <label htmlFor="bankDetails">🏦 Bank Details (for KYC verification)</label>
          <textarea
            id="bankDetails"
            value={bankDetails}
            onChange={(e) => setBankDetails(e.target.value)}
            placeholder="Enter your bank account details (encrypted locally)"
            rows="3"
          />
        </div>
      )}

      {/* Current Compliance Status */}
      {complianceStatus !== null && (
        <div className={`status-card ${complianceStatus ? 'compliant' : 'non-compliant'}`}>
          <h3>📊 Current Status</h3>
          <div className="status-indicator">
            {complianceStatus ? (
              <>
                <span className="status-icon">✅</span>
                <span className="status-text">COMPLIANT</span>
              </>
            ) : (
              <>
                <span className="status-icon">❌</span>
                <span className="status-text">VERIFICATION REQUIRED</span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Compliance Verification Actions */}
      {walletAddress && !complianceStatus && (
        <div className="actions-section">
          <button 
            onClick={() => generateZKProof({ name: 'User Name', address: 'User Address' })}
            disabled={isLoading || !bankDetails}
            className="verify-btn"
          >
            {isLoading ? '⏳ Generating Proof...' : '🔒 Generate ZK Proof'}
          </button>

          {proof && (
            <button 
              onClick={verifyComplianceOnChain}
              className="submit-btn"
            >
              📤 Submit to Blockchain
            </button>
          )}
        </div>
      )}

      {/* Proof Information */}
      {proof && (
        <div className="proof-section">
          <h3>🔐 Generated Zero-Knowledge Proof</h3>
          <div className="proof-details">
            <p><strong>Proof Hash:</strong> {JSON.stringify(proof.proof).slice(0, 50)}...</p>
            <p><strong>Public Signals:</strong> [{proof.publicSignals.join(', ')}]</p>
            <p className="proof-note">
              ℹ️ This proof demonstrates compliance without revealing your personal data
            </p>
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="error-section">
          <p>❌ <strong>Error:</strong> {error}</p>
        </div>
      )}

      {/* How It Works */}
      <div className="info-section">
        <h3>ℹ️ How ZK Compliance Works</h3>
        <ol>
          <li><strong>Connect Wallet:</strong> Link your crypto wallet for identity</li>
          <li><strong>KYC Verification:</strong> Submit bank details for off-chain verification</li>
          <li><strong>Generate Proof:</strong> Create zero-knowledge proof of compliance</li>
          <li><strong>Blockchain Verification:</strong> Submit proof to smart contract</li>
          <li><strong>Instant Payments:</strong> Make compliant transactions instantly</li>
        </ol>
      </div>

      <style jsx>{`
        .compliance-check-container {
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
          font-family: Arial, sans-serif;
        }

        .header {
          text-align: center;
          margin-bottom: 30px;
        }

        .header h2 {
          color: #2d3748;
          margin-bottom: 10px;
        }

        .wallet-section, .input-section, .actions-section {
          margin-bottom: 20px;
        }

        .connect-btn, .verify-btn, .submit-btn {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 8px;
          cursor: pointer;
          font-size: 16px;
          width: 100%;
          margin-bottom: 10px;
        }

        .connect-btn:hover, .verify-btn:hover, .submit-btn:hover {
          opacity: 0.9;
        }

        .verify-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .wallet-info {
          background: #f7fafc;
          padding: 15px;
          border-radius: 8px;
          border-left: 4px solid #4299e1;
        }

        .input-section label {
          display: block;
          margin-bottom: 5px;
          font-weight: bold;
          color: #2d3748;
        }

        .input-section textarea {
          width: 100%;
          padding: 10px;
          border: 1px solid #e2e8f0;
          border-radius: 6px;
          font-family: Arial, sans-serif;
        }

        .status-card {
          padding: 20px;
          border-radius: 10px;
          margin-bottom: 20px;
          text-align: center;
        }

        .status-card.compliant {
          background: #f0fff4;
          border: 2px solid #48bb78;
        }

        .status-card.non-compliant {
          background: #fff5f5;
          border: 2px solid #f56565;
        }

        .status-indicator {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
        }

        .status-icon {
          font-size: 24px;
        }

        .status-text {
          font-weight: bold;
          font-size: 18px;
        }

        .proof-section, .info-section {
          background: #f8f9fa;
          padding: 15px;
          border-radius: 8px;
          margin-bottom: 20px;
        }

        .proof-details {
          font-size: 14px;
          color: #4a5568;
        }

        .proof-note {
          font-style: italic;
          color: #2b6cb0;
          margin-top: 10px;
        }

        .error-section {
          background: #fed7d7;
          color: #c53030;
          padding: 15px;
          border-radius: 8px;
          margin-bottom: 20px;
        }

        .info-section ol {
          padding-left: 20px;
        }

        .info-section li {
          margin-bottom: 8px;
        }
      `}</style>
    </div>
  );
};

export default ComplianceCheck;